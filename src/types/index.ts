/**
 * Core type definitions for the Smart Hostel Management System
 */

export type UserRole = 'admin' | 'warden' | 'student' | 'accounts' | 'maintenance' | 'security';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  studentId?: string;
  assignedBlockId?: string;
  passwordHash?: string;
  avatarUrl?: string;
}

export interface Bed {
  id: string;
  roomId: string;
  bedNumber: string;
  isOccupied: boolean;
  studentId?: string;
  studentName?: string;
  occupantType?: 'student' | 'faculty' | 'guest';
}

export interface Room {
  id: string;
  blockId: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  hasAC: boolean;
  hasAttachedRestroom: boolean;
  roomCategory?: 'student_room' | 'faculty_quarter' | 'guest_suite';
  status: 'available' | 'full' | 'maintenance' | 'reserved';
  healthScore: number; // 0-100
  beds: Bed[];
}

export interface BuildingPalette {
  name?: string;
  primaryColor: string; // Facade exterior walls, columns, structural envelope
  accentColor: string;  // Architectural trims, roof cornices, balcony railings, lintels
}

export interface Block {
  id: string;
  name: string;
  floorsCount: number;
  roomsPerFloor: number;
  restroomsPerFloor: number;
  acPercentage: number;
  blockType?: 'student_hostel' | 'faculty_housing' | 'guest_house';
  rooms: Room[];
  palette?: BuildingPalette;
}

export interface CampusConfig {
  institutionName: string;
  totalBlocks: number;
  blocks: Block[];
  updatedAt: string;
  isCustomized: boolean;
  defaultPalette?: BuildingPalette;
}

export interface Student {
  id: string;
  name: string;
  regNumber: string;
  email: string;
  phone: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  course: string;
  year: number;
  roomNumber?: string;
  blockName?: string;
  bedNumber?: string;
  roomType: 'AC' | 'Non-AC';
  checkInDate: string;
  checkOutDate?: string;
  status: 'active' | 'checked_out' | 'suspended';
  dues: number;
  emergencyContact: string;
  gamificationPoints: number;
  badges: string[];
}

export interface FacultyResident {
  id: string;
  facultyId: string;
  name: string;
  designation: 'Professor' | 'Associate Professor' | 'Assistant Professor' | 'Dean' | 'Visiting Fellow';
  department: string;
  email: string;
  phone: string;
  emergencyPhone: string;
  familyDependentsCount: number;
  vehicleNumber?: string;
  quarterNumber?: string;
  blockName?: string;
  roomType: 'AC' | 'Non-AC';
  allotmentDate: string;
  vacatedDate?: string;
  monthlyHRA: number;
  status: 'active' | 'on_sabbatical' | 'vacated';
}

export interface GuestBooking {
  id: string;
  eventName: string;
  guestName: string;
  institutionOrOrganization: string;
  phone: string;
  email: string;
  checkInDate: string;
  checkOutDate: string;
  roomNumber: string;
  blockName: string;
  guestCount: number;
  totalFee: number;
  status: 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled';
}

export interface DepartureClearance {
  id: string;
  residentId: string;
  residentName: string;
  residentType: 'student' | 'faculty';
  roomNumber: string;
  blockName: string;
  keysHandedOver: boolean;
  roomHealthChecked: boolean;
  damageDeductions: number;
  cautionDepositAmount: number;
  refundAmount: number;
  clearanceDate: string;
  clearedBy: string;
  status: 'pending' | 'cleared' | 'refunded';
}

export interface Allocation {
  id: string;
  studentId: string;
  studentName: string;
  roomId: string;
  roomNumber: string;
  blockId: string;
  blockName: string;
  bedId: string;
  bedNumber: string;
  allocatedAt: string;
  allocatedBy: string;
  status: 'active' | 'transferred' | 'checked_out';
}

export interface FeeRecord {
  id: string;
  studentId: string;
  studentName: string;
  academicTerm: string;
  roomType: 'AC' | 'Non-AC';
  baseRent: number;
  messFee: number;
  utilityFee: number;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  dueDate: string;
  status: 'paid' | 'partial' | 'pending' | 'overdue';
}

export interface PaymentTransaction {
  id: string;
  feeId: string;
  studentId: string;
  studentName: string;
  amount: number;
  currency: string;
  paymentMethod: 'upi' | 'card' | 'netbanking' | 'sandbox';
  provider: 'razorpay' | 'stripe' | 'sandbox_gateway';
  providerTransactionId: string;
  idempotencyKey: string;
  status: 'initiated' | 'pending' | 'completed' | 'failed' | 'refunded';
  receiptNumber: string;
  timestamp: string;
}

export interface LeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  blockName: string;
  leaveType: 'home' | 'medical' | 'official' | 'vacation';
  startDate: string;
  endDate: string;
  destination: string;
  reason: string;
  guardianConsent: boolean;
  status: 'pending' | 'approved' | 'rejected' | 'returned';
  approvedBy?: string;
  approvedAt?: string;
  returnActualDate?: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  blockName: string;
  roomNumber: string;
  status: 'present' | 'absent' | 'on_leave' | 'late';
  timestamp: string;
  verifiedBy: string;
}

export interface Complaint {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  blockName: string;
  category: 'plumbing' | 'electrical' | 'hvac_ac' | 'carpentry' | 'cleanliness' | 'wifi';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  description: string;
  status: 'lodged' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string;
  createdAt: string;
  resolvedAt?: string;
  statusHistory: Array<{
    status: string;
    note: string;
    timestamp: string;
    updatedBy: string;
  }>;
}

export interface QRAsset {
  id: string;
  assetTag: string;
  name: string;
  category: 'ac_unit' | 'water_purifier' | 'laundry_washer' | 'geyser' | 'cctv' | 'gym_gear';
  location: string;
  blockName: string;
  installedDate: string;
  warrantyExpiry: string;
  condition: 'good' | 'needs_service' | 'critical';
  lastServiceDate: string;
  nextServiceDueDate: string;
  maintenanceHistory: Array<{
    date: string;
    technician: string;
    details: string;
    cost: number;
  }>;
}

export interface VisitorPass {
  id: string;
  passNumber: string;
  visitorName: string;
  visitorPhone: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  purpose: string;
  validFrom: string;
  validUntil: string;
  entryTimestamp?: string;
  exitTimestamp?: string;
  status: 'active' | 'used' | 'expired' | 'revoked';
  qrSecret: string;
}

export interface LaundryBooking {
  id: string;
  machineId: string;
  machineName: string;
  slotTime: string;
  studentId: string;
  studentName: string;
  status: 'booked' | 'in_use' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface LostFoundItem {
  id: string;
  type: 'lost' | 'found';
  itemName: string;
  category: 'electronics' | 'id_cards' | 'books' | 'clothing' | 'keys' | 'accessories';
  locationFoundOrLost: string;
  date: string;
  description: string;
  reportedBy: string;
  reporterContact: string;
  matchedItemId?: string;
  status: 'open' | 'claimed' | 'resolved';
}

export interface MessForecast {
  date: string;
  dayOfWeek: string;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  totalRegisteredResidents: number;
  onApprovedLeaveCount: number;
  expectedAttendance: number;
  recommendedCookQuantityKg: number;
  predictedWasteSavingsKg: number;
  methodology: string;
  confidenceScore: number;
}

export interface EmergencyIncident {
  id: string;
  type: 'fire' | 'medical' | 'security' | 'natural_disaster';
  title: string;
  blockName: string;
  locationDetails: string;
  severity: 'moderate' | 'high' | 'critical';
  assemblyPoint: string;
  broadcastTime: string;
  status: 'active' | 'acknowledged' | 'contained' | 'resolved';
  acknowledgedBy: string[];
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  targetEntity: string;
  targetId: string;
  details: string;
  ipAddress?: string;
  status: 'success' | 'failure';
}

export interface Notification {
  id: string;
  recipientUserId: string;
  recipientRole?: UserRole;
  title: string;
  message: string;
  type: 'leave' | 'fee' | 'complaint' | 'emergency' | 'booking' | 'visitor' | 'system' | 'faculty';
  isRead: boolean;
  createdAt: string;
  linkUrl?: string;
}

export interface WaitlistEntry {
  id: string;
  studentName: string;
  regNumber: string;
  roomTypePreference: 'AC' | 'Non-AC';
  distanceFromCampusKm: number;
  gpa: number;
  priorityScore: number;
  hasAccessibilityRequirement: boolean;
  status: 'waiting' | 'offered' | 'allocated' | 'rejected';
  appliedDate: string;
}

export interface SharedExpense {
  id: string;
  groupId: string;
  roomNumber: string;
  title: string;
  amount: number;
  paidByStudentId: string;
  paidByStudentName: string;
  participants: Array<{
    studentId: string;
    studentName: string;
    shareAmount: number;
    isSettled: boolean;
  }>;
  createdAt: string;
}
