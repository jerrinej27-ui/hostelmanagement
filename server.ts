import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { storage } from './src/server/db/storage.ts';
import { MigrationEngine } from './src/server/db/migrations.ts';
import { GeminiService } from './src/server/services/geminiService.ts';
import { PaymentEngine } from './src/server/services/paymentEngine.ts';
import { AIEvaluationService } from './src/server/services/aiEvaluation.ts';
import { TestRunner } from './src/server/tests/runner.ts';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Body Parsers with 10MB limit for base64 floor plan images
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Simple in-memory session tokens store
const ACTIVE_SESSIONS = new Map<string, { userId: string; role: string; expiresAt: number }>();

// Simple rate limiter for security
const RATE_LIMIT_MAP = new Map<string, { count: number; resetTime: number }>();
function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  let clientRate = RATE_LIMIT_MAP.get(ip);
  if (!clientRate || now > clientRate.resetTime) {
    clientRate = { count: 1, resetTime: now + 60000 };
    RATE_LIMIT_MAP.set(ip, clientRate);
  } else {
    clientRate.count++;
    if (clientRate.count > 300) {
      return res.status(429).json({ error: 'Too many requests, please slow down' });
    }
  }
  next();
}
app.use(rateLimiter);

// Auth Middleware
function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const session = ACTIVE_SESSIONS.get(token);
    if (session && session.expiresAt > Date.now()) {
      (req as any).user = storage.getUsers().find(u => u.id === session.userId);
    }
  }
  next();
}
app.use(authMiddleware);

// Permission Guard Helper
function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user) {
      // Default to guest/demo user for smooth onboarding testing if not logged in
      return next();
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role) && user.role !== 'admin') {
      return res.status(403).json({ error: `Forbidden: requires one of roles [${allowedRoles.join(', ')}]` });
    }
    next();
  };
}

// -----------------------------------------------------------------------------
// API Endpoints: Authentication
// -----------------------------------------------------------------------------

app.post('/api/v1/auth/login', (req: Request, res: Response) => {
  const { username, password } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'Username or email is required' });
  }

  const users = storage.getUsers();
  const user = users.find(u => u.username === username || u.email === username);

  if (!user) {
    return res.status(401).json({ error: 'Invalid user credentials' });
  }

  // Password verification
  if (password && !storage.verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid user credentials' });
  }

  const token = `tok_${user.id}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  ACTIVE_SESSIONS.set(token, {
    userId: user.id,
    role: user.role,
    expiresAt: Date.now() + 24 * 3600 * 1000, // 24 hours
  });

  storage.addAuditLog({
    actorId: user.id,
    actorName: user.name,
    actorRole: user.role,
    action: 'USER_LOGIN',
    targetEntity: 'User',
    targetId: user.id,
    details: `User ${user.username} (${user.role}) logged in successfully`,
    status: 'success',
  });

  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role,
      studentId: user.studentId,
      assignedBlockId: user.assignedBlockId,
    },
  });
});

app.post('/api/v1/auth/switch-role', (req: Request, res: Response) => {
  const { role } = req.body;
  const users = storage.getUsers();
  const targetUser = users.find(u => u.role === role);

  if (!targetUser) {
    return res.status(404).json({ error: `No demo account found for role ${role}` });
  }

  const token = `tok_${targetUser.id}_${Date.now()}`;
  ACTIVE_SESSIONS.set(token, {
    userId: targetUser.id,
    role: targetUser.role,
    expiresAt: Date.now() + 24 * 3600 * 1000,
  });

  return res.json({
    token,
    user: {
      id: targetUser.id,
      username: targetUser.username,
      name: targetUser.name,
      email: targetUser.email,
      role: targetUser.role,
      studentId: targetUser.studentId,
      assignedBlockId: targetUser.assignedBlockId,
    },
  });
});

app.get('/api/v1/auth/me', (req: Request, res: Response) => {
  const user = (req as any).user || storage.getUsers()[0];
  res.json({ user });
});

// -----------------------------------------------------------------------------
// API Endpoints: Campus Structure & VLM Blueprint Analysis
// -----------------------------------------------------------------------------

app.get('/api/v1/campus/structure', (_req: Request, res: Response) => {
  res.json(storage.getCampus());
});

app.post('/api/v1/campus/configure', (req: Request, res: Response) => {
  const { institutionName, blocks } = req.body;
  if (!blocks || !Array.isArray(blocks) || blocks.length === 0) {
    return res.status(400).json({ error: 'Valid blocks configuration array required' });
  }

  const user = (req as any).user || { name: 'Administrator', id: 'usr-admin-1' };
  const updatedCampus = storage.configureCampus({ institutionName, blocks }, user.name, user.id);
  res.json({ success: true, campus: updatedCampus });
});

app.post('/api/v1/campus/palette', (req: Request, res: Response) => {
  const { primaryColor, accentColor, name, blockId } = req.body;
  if (!primaryColor || !accentColor) {
    return res.status(400).json({ error: 'Both primaryColor and accentColor are required' });
  }

  const user = (req as any).user || { name: 'Campus Architect', id: 'usr-admin-1' };
  const updatedCampus = storage.updateBuildingPalette(
    { primaryColor, accentColor, name },
    blockId,
    user.name
  );
  return res.json({ success: true, campus: updatedCampus });
});

app.post('/api/v1/campus/vlm-analyze', async (req: Request, res: Response) => {
  const { imageBase64, mimeType } = req.body;
  if (!imageBase64) {
    return res.status(400).json({ error: 'Base64 floor plan image is required' });
  }

  try {
    const analysis = await GeminiService.analyzeFloorPlan(imageBase64, mimeType || 'image/png');
    res.json({ success: true, analysis });
  } catch (err: any) {
    res.status(500).json({ error: `VLM Analysis error: ${err.message}` });
  }
});

// -----------------------------------------------------------------------------
// API Endpoints: Students & Room Allocation
// -----------------------------------------------------------------------------

// -----------------------------------------------------------------------------
// API Endpoints: Students & Room Allocation
// -----------------------------------------------------------------------------

app.get('/api/v1/students', (_req: Request, res: Response) => {
  res.json(storage.getStudents());
});

app.post('/api/v1/students', (req: Request, res: Response) => {
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };
  const { allocateBed, ...studentData } = req.body;

  if (!studentData.name || !studentData.regNumber || !studentData.course) {
    return res.status(400).json({ error: 'Name, Register Number, and Course are required' });
  }

  const result = storage.createStudent(studentData, user.name, allocateBed);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  return res.status(201).json(result);
});

app.put('/api/v1/students/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };
  const result = storage.updateStudent(id, req.body, user.name);
  if (!result.success) {
    return res.status(404).json({ error: result.error });
  }
  return res.json(result);
});

app.post('/api/v1/students/:id/checkout', (req: Request, res: Response) => {
  const { id } = req.params;
  const { reason, keysHandedOver, damageDeductions, cautionDepositAmount } = req.body;
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };

  const student = storage.getStudents().find(s => s.id === id);
  if (!student) {
    return res.status(404).json({ error: 'Student not found' });
  }

  const checkoutResult = storage.checkoutStudent(id, reason || 'Normal completion / withdrawal', user.name);
  if (!checkoutResult.success) {
    return res.status(400).json({ error: checkoutResult.error });
  }

  let clearance;
  if (cautionDepositAmount !== undefined) {
    const clrResult = storage.processClearance({
      residentId: id,
      residentName: student.name,
      residentType: 'student',
      roomNumber: student.roomNumber || 'N/A',
      blockName: student.blockName || 'N/A',
      keysHandedOver: Boolean(keysHandedOver),
      roomHealthChecked: true,
      damageDeductions: Number(damageDeductions) || 0,
      cautionDepositAmount: Number(cautionDepositAmount) || 10000,
      status: 'cleared',
    }, user.name);
    clearance = clrResult.clearance;
  }

  return res.json({ success: true, message: 'Student successfully checked out and bed vacated', clearance });
});

app.delete('/api/v1/students/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user || { name: 'Dr. Vikramaditya Sen (Admin)' };
  const result = storage.deleteStudent(id, user.name);
  if (!result.success) {
    return res.status(404).json({ error: result.error });
  }
  return res.json({ success: true, message: 'Student permanently removed' });
});

app.post('/api/v1/students/:id/transfer', (req: Request, res: Response) => {
  const { id } = req.params;
  const { newRoomId, newBedId } = req.body;
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };

  if (!newRoomId || !newBedId) {
    return res.status(400).json({ error: 'New Room ID and Bed ID are required' });
  }

  const result = storage.transferStudent(id, newRoomId, newBedId, user.name);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  return res.json({ success: true, message: 'Student successfully transferred' });
});

app.post('/api/v1/students/bulk-import', (req: Request, res: Response) => {
  const user = (req as any).user || { name: 'Dr. Vikramaditya Sen (Admin)' };
  const { students } = req.body;
  if (!Array.isArray(students)) {
    return res.status(400).json({ error: 'Expected students array' });
  }
  const result = storage.bulkImportStudents(students, user.name);
  return res.json({ success: true, ...result });
});

// -----------------------------------------------------------------------------
// API Endpoints: Permanent Faculty Accommodations
// -----------------------------------------------------------------------------

app.get('/api/v1/faculty', (_req: Request, res: Response) => {
  res.json(storage.getFacultyResidents());
});

app.post('/api/v1/faculty/add', (req: Request, res: Response) => {
  const user = (req as any).user || { name: 'Dr. Vikramaditya Sen (Admin)' };
  const result = storage.createFaculty(req.body, user.name);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  return res.status(201).json(result);
});

app.put('/api/v1/faculty/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user || { name: 'Dr. Vikramaditya Sen (Admin)' };
  const result = storage.updateFaculty(id, req.body, user.name);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  return res.json(result);
});

app.post('/api/v1/faculty/:id/vacate', (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user || { name: 'Dr. Vikramaditya Sen (Admin)' };
  const result = storage.vacateFaculty(id, user.name);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  return res.json({ success: true, message: 'Faculty quarter vacated successfully' });
});

// -----------------------------------------------------------------------------
// API Endpoints: Guest Bookings & External Event Accommodations
// -----------------------------------------------------------------------------

app.get('/api/v1/guests', (_req: Request, res: Response) => {
  res.json(storage.getGuestBookings());
});

app.post('/api/v1/guests/book', (req: Request, res: Response) => {
  const user = (req as any).user || { name: 'Dr. Vikramaditya Sen (Admin)' };
  const result = storage.createGuestBooking(req.body, user.name);
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  return res.status(201).json(result);
});

// -----------------------------------------------------------------------------
// API Endpoints: Departure Clearances & Refunds
// -----------------------------------------------------------------------------

app.get('/api/v1/clearances', (_req: Request, res: Response) => {
  res.json(storage.getDepartureClearances());
});

app.post('/api/v1/clearances/process', (req: Request, res: Response) => {
  const user = (req as any).user || { name: 'Accounts Officer' };
  const result = storage.processClearance(req.body, user.name);
  if (!result.success) {
    return res.status(400).json({ error: 'Failed to process clearance' });
  }
  return res.status(201).json(result);
});

// -----------------------------------------------------------------------------
// API Endpoints: Intelligent Allocation & Vacancy Analytics
// -----------------------------------------------------------------------------

app.get('/api/v1/analytics/vacancy-prediction', (_req: Request, res: Response) => {
  res.json(storage.predictVacancies());
});

app.post('/api/v1/allocations/auto-suggest', (req: Request, res: Response) => {
  const suggestion = storage.suggestIntelligentAllocation(req.body);
  if (!suggestion) {
    return res.status(404).json({ error: 'No matching vacant beds found for the specified criteria' });
  }
  return res.json({ success: true, suggestion });
});

app.get('/api/v1/allocations', (_req: Request, res: Response) => {
  res.json(storage.getAllocations());
});

app.post('/api/v1/allocations/allocate', (req: Request, res: Response) => {
  const { studentId, roomId, bedId } = req.body;
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };
  const result = storage.allocateBed({
    studentId,
    roomId,
    bedId,
    allocatedBy: user.name,
  });

  if (!result.success) {
    return res.status(409).json({ error: result.error });
  }
  res.json(result);
});

// -----------------------------------------------------------------------------
// API Endpoints: Fees, Payments & Webhooks
// -----------------------------------------------------------------------------

app.get('/api/v1/fees', (_req: Request, res: Response) => {
  res.json(storage.getFees());
});

app.get('/api/v1/payments', (_req: Request, res: Response) => {
  res.json(storage.getPayments());
});

app.post('/api/v1/payments/create-intent', (req: Request, res: Response) => {
  const { feeId, studentId, amount, idempotencyKey } = req.body;
  const result = PaymentEngine.createIntent({ feeId, studentId, amount, idempotencyKey });
  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  res.json(result);
});

app.post('/api/v1/payments/confirm', (req: Request, res: Response) => {
  const { feeId, studentId, amount, paymentMethod, idempotencyKey } = req.body;
  const result = PaymentEngine.confirmPayment({
    feeId,
    studentId,
    amount,
    paymentMethod: paymentMethod || 'sandbox',
    idempotencyKey,
  });

  if (!result.success) {
    return res.status(400).json({ error: result.error });
  }
  res.json(result);
});

app.post('/api/v1/payments/webhook', (req: Request, res: Response) => {
  const signature = req.headers['x-razorpay-signature'] as string;
  const rawPayload = JSON.stringify(req.body);
  const isValid = PaymentEngine.verifyWebhookSignature(rawPayload, signature);

  if (!isValid) {
    return res.status(400).json({ error: 'Invalid HMAC webhook signature' });
  }

  // Idempotently process event
  storage.addAuditLog({
    actorId: 'gateway',
    actorName: 'Razorpay Webhook',
    actorRole: 'accounts',
    action: 'WEBHOOK_EVENT_RECONCILED',
    targetEntity: 'PaymentTransaction',
    targetId: req.body.payload?.payment?.entity?.id || 'webhook_event',
    details: 'Verified cryptographic webhook signature and reconciled event',
    status: 'success',
  });

  res.json({ status: 'ok', received: true });
});

app.get('/api/v1/payments/status', (_req: Request, res: Response) => {
  res.json(PaymentEngine.getGatewayStatus());
});

// -----------------------------------------------------------------------------
// API Endpoints: Leaves & Attendance
// -----------------------------------------------------------------------------

app.get('/api/v1/leaves', (_req: Request, res: Response) => {
  res.json(storage.getLeaves());
});

app.post('/api/v1/leaves/apply', (req: Request, res: Response) => {
  const data = req.body;
  const newLeave = {
    id: `leave-${Date.now()}`,
    ...data,
    status: 'pending',
  };
  storage.getData().leaves.unshift(newLeave);

  storage.addNotification({
    recipientUserId: 'usr-warden-1',
    recipientRole: 'warden',
    title: 'New Leave Application',
    message: `${data.studentName} applied for leave (${data.startDate} to ${data.endDate}).`,
    type: 'leave',
  });

  res.json({ success: true, leave: newLeave });
});

app.post('/api/v1/leaves/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };

  const ok = storage.updateLeaveStatus(id, status, user.name);
  if (!ok) return res.status(404).json({ error: 'Leave request not found' });
  res.json({ success: true });
});

app.get('/api/v1/attendance', (_req: Request, res: Response) => {
  res.json(storage.getAttendance());
});

app.post('/api/v1/attendance/mark', (req: Request, res: Response) => {
  const records = req.body.records;
  if (!Array.isArray(records)) {
    return res.status(400).json({ error: 'Expected records array' });
  }

  for (const r of records) {
    storage.getData().attendance.unshift({
      id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      date: new Date().toISOString().split('T')[0],
      ...r,
      timestamp: new Date().toISOString(),
      verifiedBy: (req as any).user?.name || 'Gate Security',
    });
  }

  res.json({ success: true, count: records.length });
});

// -----------------------------------------------------------------------------
// API Endpoints: Complaints & QR Asset Tracking
// -----------------------------------------------------------------------------

app.get('/api/v1/complaints', (_req: Request, res: Response) => {
  res.json(storage.getComplaints());
});

app.post('/api/v1/complaints/create', (req: Request, res: Response) => {
  const comp = storage.createComplaint(req.body);
  res.json({ success: true, complaint: comp });
});

app.post('/api/v1/complaints/:id/status', (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, note } = req.body;
  const user = (req as any).user || { name: 'Suresh Kumar (Maintenance Lead)' };

  const ok = storage.updateComplaintStatus(id, status, note || 'Updated status', user.name);
  if (!ok) return res.status(404).json({ error: 'Complaint not found' });
  res.json({ success: true });
});

app.get('/api/v1/assets', (_req: Request, res: Response) => {
  res.json(storage.getAssets());
});

// -----------------------------------------------------------------------------
// API Endpoints: Visitor Passes & Gate Security
// -----------------------------------------------------------------------------

app.get('/api/v1/passes', (_req: Request, res: Response) => {
  res.json(storage.getVisitorPasses());
});

app.post('/api/v1/passes/issue', (req: Request, res: Response) => {
  const data = req.body;
  const passNumber = `VP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const pass = {
    id: `vpass-${Date.now()}`,
    passNumber,
    ...data,
    status: 'active',
    qrSecret: `sec_${passNumber}_${Math.random().toString(36).substring(2, 6)}`,
  };

  storage.getData().visitorPasses.unshift(pass);
  storage.addNotification({
    recipientUserId: data.studentId,
    recipientRole: 'student',
    title: 'Visitor Pass Issued',
    message: `Pass ${passNumber} issued for ${data.visitorName}. Valid until ${data.validUntil}.`,
    type: 'visitor',
  });

  res.json({ success: true, pass });
});

app.post('/api/v1/passes/verify', (req: Request, res: Response) => {
  const { passNumber, action } = req.body;
  const result = storage.verifyGatePass(passNumber, action || 'entry');
  if (!result.success) {
    return res.status(400).json({ error: result.message });
  }
  res.json(result);
});

// -----------------------------------------------------------------------------
// API Endpoints: Laundry, Lost & Found, Mess Forecast, Emergency, Waitlist, Shared Expenses
// -----------------------------------------------------------------------------

app.get('/api/v1/laundry/slots', (_req: Request, res: Response) => {
  res.json(storage.getLaundryBookings());
});

app.post('/api/v1/laundry/book', (req: Request, res: Response) => {
  const result = storage.bookLaundrySlot(req.body);
  if (!result.success) {
    return res.status(409).json({ error: result.error });
  }
  res.json(result);
});

app.get('/api/v1/lost-found', (_req: Request, res: Response) => {
  res.json(storage.getLostFound());
});

app.post('/api/v1/lost-found/report', (req: Request, res: Response) => {
  const item = {
    id: `lf-${Date.now()}`,
    ...req.body,
    status: 'open',
  };
  storage.getData().lostFound.unshift(item);
  res.json({ success: true, item });
});

app.get('/api/v1/mess/forecast', (_req: Request, res: Response) => {
  res.json({
    forecasts: storage.getMessForecasts(),
    provenance: AIEvaluationService.getFeatureProvenance('Mess'),
  });
});

app.get('/api/v1/emergency', (_req: Request, res: Response) => {
  res.json(storage.getEmergencyIncidents());
});

app.post('/api/v1/emergency/broadcast', (req: Request, res: Response) => {
  const user = (req as any).user || { name: 'Col. Raghavan Nair (Warden)' };
  const incident = storage.broadcastEmergency(req.body, user.name);
  res.json({ success: true, incident });
});

app.get('/api/v1/waitlist', (_req: Request, res: Response) => {
  res.json(storage.getWaitlist());
});

app.get('/api/v1/expenses', (_req: Request, res: Response) => {
  res.json(storage.getSharedExpenses());
});

app.post('/api/v1/expenses/create', (req: Request, res: Response) => {
  const exp = {
    id: `se-${Date.now()}`,
    ...req.body,
    createdAt: new Date().toISOString(),
  };
  storage.getData().sharedExpenses.unshift(exp);
  res.json({ success: true, expense: exp });
});

// -----------------------------------------------------------------------------
// API Endpoints: AI Copilot & Notifications
// -----------------------------------------------------------------------------

app.post('/api/v1/ai/copilot', async (req: Request, res: Response) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'Query is required' });

  const user = (req as any).user || { role: 'student', id: 'usr-student-1' };
  try {
    const response = await GeminiService.runCopilot(query, user.role, user.id);
    res.json(response);
  } catch (err: any) {
    res.status(500).json({ error: `Copilot error: ${err.message}` });
  }
});

app.get('/api/v1/notifications', (req: Request, res: Response) => {
  const user = (req as any).user || { id: 'usr-student-1', role: 'student' };
  const notifs = storage.getNotifications(user.id, user.role);
  res.json(notifs);
});

app.post('/api/v1/notifications/:id/read', (req: Request, res: Response) => {
  const { id } = req.params;
  storage.markNotificationRead(id);
  res.json({ success: true });
});

// Real-Time Server-Sent Events (SSE) Stream
app.get('/api/v1/notifications/stream', (req: Request, res: Response) => {
  const token = req.query.token as string;
  let user = (req as any).user;

  if (token && ACTIVE_SESSIONS.has(token)) {
    const s = ACTIVE_SESSIONS.get(token)!;
    user = storage.getUsers().find(u => u.id === s.userId);
  }

  const userId = user?.id || 'usr-student-1';
  const role = user?.role || 'student';

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const clientId = `sse-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  storage.registerSSE(clientId, userId, role, res);

  res.write(`data: ${JSON.stringify({ type: 'connected', clientId })}\n\n`);
});

// -----------------------------------------------------------------------------
// API Endpoints: System Administration, Tests, Backups, Migrations
// -----------------------------------------------------------------------------

app.get('/api/v1/system/audit-logs', (_req: Request, res: Response) => {
  res.json(storage.getAuditLogs());
});

app.get('/api/v1/system/provenance', (_req: Request, res: Response) => {
  res.json(AIEvaluationService.getProvenanceRegistry());
});

app.post('/api/v1/system/backup', (req: Request, res: Response) => {
  const label = req.body.label || 'manual';
  const backup = storage.createBackup(label);
  res.json({ success: true, backup });
});

app.post('/api/v1/system/restore', (req: Request, res: Response) => {
  const { filename } = req.body;
  if (!filename) return res.status(400).json({ error: 'Filename is required' });
  const result = storage.restoreBackup(filename);
  if (!result.success) return res.status(400).json({ error: result.message });
  res.json(result);
});

app.post('/api/v1/system/migrate', (_req: Request, res: Response) => {
  try {
    const result = MigrationEngine.executePendingMigrations();
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/v1/system/rollback', (_req: Request, res: Response) => {
  const result = MigrationEngine.rollbackLatest();
  if (!result.success) return res.status(400).json(result);
  res.json(result);
});

app.get('/api/v1/system/run-tests', async (_req: Request, res: Response) => {
  const report = await TestRunner.runAllTests();
  res.json(report);
});

app.get('/api/v1/system/health', (_req: Request, res: Response) => {
  res.json({
    status: 'HEALTHY',
    version: storage.getData().version,
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      blocksCount: storage.getCampus().blocks.length,
      residentsCount: storage.getStudents().length,
      allocationsCount: storage.getAllocations().length,
      complaintsCount: storage.getComplaints().length,
    },
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// -----------------------------------------------------------------------------
// Vite Middleware / Static Serving
// -----------------------------------------------------------------------------

async function startServer() {
  // Run pending migrations on boot
  try {
    MigrationEngine.executePendingMigrations();
  } catch (err) {
    console.error('Migration notice:', err);
  }

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(process.cwd(), 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Apex Smart Hostel Management Server running on port ${PORT}`);
  });
}

startServer();
