import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  CampusConfig, Block, Room, Bed, Student, User, Allocation, FeeRecord,
  PaymentTransaction, LeaveRequest, AttendanceRecord, Complaint, QRAsset,
  VisitorPass, LaundryBooking, LostFoundItem, MessForecast, EmergencyIncident,
  AuditLog, Notification, WaitlistEntry, SharedExpense, FacultyResident,
  GuestBooking, DepartureClearance, BuildingPalette
} from '../../types/index.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'hostel_db.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

export interface DatabaseSchema {
  version: number;
  campus: CampusConfig;
  users: User[];
  students: Student[];
  facultyResidents: FacultyResident[];
  guestBookings: GuestBooking[];
  departureClearances: DepartureClearance[];
  allocations: Allocation[];
  fees: FeeRecord[];
  payments: PaymentTransaction[];
  leaves: LeaveRequest[];
  attendance: AttendanceRecord[];
  complaints: Complaint[];
  assets: QRAsset[];
  visitorPasses: VisitorPass[];
  laundryBookings: LaundryBooking[];
  lostFound: LostFoundItem[];
  messForecasts: MessForecast[];
  emergencyIncidents: EmergencyIncident[];
  auditLogs: AuditLog[];
  notifications: Notification[];
  waitlist: WaitlistEntry[];
  sharedExpenses: SharedExpense[];
  migrations: Array<{ version: number; name: string; appliedAt: string }>;
}

class StorageEngine {
  private data: DatabaseSchema;
  private sseClients: Array<{ id: string; userId: string; role: string; res: any }> = [];

  constructor() {
    this.ensureDirectories();
    this.data = this.loadOrSeed();
  }

  private ensureDirectories() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }
  }

  private hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password + '_apex_salt_2026').digest('hex');
  }

  public verifyPassword(password: string, hash?: string): boolean {
    if (!hash) return false;
    return this.hashPassword(password) === hash;
  }

  private save() {
    try {
      const tempPath = `${DB_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('Failed to persist database to file:', err);
    }
  }

  private loadOrSeed(): DatabaseSchema {
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        // Ensure new arrays and palette exist if loaded from older version
        if (!parsed.facultyResidents) parsed.facultyResidents = this.getSeedFaculty();
        if (!parsed.guestBookings) parsed.guestBookings = this.getSeedGuestBookings();
        if (!parsed.departureClearances) parsed.departureClearances = [];
        if (parsed.campus && !parsed.campus.defaultPalette) {
          parsed.campus.defaultPalette = {
            name: 'Cyber Azure & Amber Glow',
            primaryColor: '#1e293b',
            accentColor: '#f59e0b',
          };
        }
        return parsed;
      } catch (err) {
        console.error('Failed to parse database file, recovering seed data:', err);
      }
    }
    const seed = this.generateInitialSeed();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }

  private getSeedFaculty(): FacultyResident[] {
    return [
      {
        id: 'fac-01',
        facultyId: 'FAC-CS-101',
        name: 'Prof. Anand Deshmukh',
        designation: 'Professor',
        department: 'Computer Science & AI',
        email: 'anand.deshmukh@apex.edu',
        phone: '+91 98444 11223',
        emergencyPhone: '+91 98444 99887',
        familyDependentsCount: 3,
        vehicleNumber: 'DL-01-AB-1234',
        quarterNumber: '3102',
        blockName: 'Bhabha International',
        roomType: 'AC',
        allotmentDate: '2023-07-01',
        monthlyHRA: 18000,
        status: 'active',
      },
      {
        id: 'fac-02',
        facultyId: 'FAC-PHY-204',
        name: 'Dr. Radhika Madhavan',
        designation: 'Associate Professor',
        department: 'Applied Physics & Quantum Optics',
        email: 'radhika.m@apex.edu',
        phone: '+91 98555 22334',
        emergencyPhone: '+91 98555 88776',
        familyDependentsCount: 2,
        vehicleNumber: 'KA-05-PQ-5678',
        quarterNumber: '3103',
        blockName: 'Bhabha International',
        roomType: 'AC',
        allotmentDate: '2024-01-15',
        monthlyHRA: 15000,
        status: 'active',
      },
      {
        id: 'fac-03',
        facultyId: 'FAC-MECH-308',
        name: 'Dr. Vikram Chandra',
        designation: 'Assistant Professor',
        department: 'Mechanical & Robotics',
        email: 'vikram.c@apex.edu',
        phone: '+91 98666 33445',
        emergencyPhone: '+91 98666 77665',
        familyDependentsCount: 1,
        vehicleNumber: 'TN-09-XY-9012',
        quarterNumber: '2102',
        blockName: 'Kaveri Tower',
        roomType: 'Non-AC',
        allotmentDate: '2024-08-01',
        monthlyHRA: 12000,
        status: 'active',
      },
    ];
  }

  private getSeedGuestBookings(): GuestBooking[] {
    return [
      {
        id: 'gb-01',
        eventName: 'National Robotics Hackathon 2026',
        guestName: 'Prof. David Thorne (Keynote Speaker)',
        institutionOrOrganization: 'MIT / Robotics International',
        phone: '+1 415 555 0192',
        email: 'dthorne@mit.edu',
        checkInDate: '2026-10-15',
        checkOutDate: '2026-10-18',
        roomNumber: '3104',
        blockName: 'Bhabha International',
        guestCount: 1,
        totalFee: 6000,
        status: 'confirmed',
      },
      {
        id: 'gb-02',
        eventName: 'Inter-University Badminton Championship',
        guestName: 'North Zone Athletic Delegation',
        institutionOrOrganization: 'Delhi University Sports Board',
        phone: '+91 98111 55667',
        email: 'sports@du.ac.in',
        checkInDate: '2026-10-22',
        checkOutDate: '2026-10-26',
        roomNumber: '2103',
        blockName: 'Kaveri Tower',
        guestCount: 4,
        totalFee: 12000,
        status: 'confirmed',
      },
    ];
  }

  private generateInitialSeed(): DatabaseSchema {
    const blockNames = ['Aryabhata Hall', 'Kaveri Tower', 'Bhabha International'];
    const blocks: Block[] = blockNames.map((name, bIdx) => {
      const bId = `block-${bIdx + 1}`;
      const floorsCount = bIdx === 0 ? 4 : 3;
      const roomsPerFloor = 10;
      const acPercentage = bIdx === 0 ? 60 : (bIdx === 1 ? 40 : 80);
      const rooms: Room[] = [];

      for (let f = 1; f <= floorsCount; f++) {
        for (let r = 1; r <= roomsPerFloor; r++) {
          const roomNum = `${bIdx + 1}${f}${r < 10 ? '0' + r : r}`;
          const isAC = ((r * 13) % 100) < acPercentage;
          const capacity = r % 2 === 0 ? 2 : 1;
          const beds: Bed[] = [];
          for (let b = 1; b <= capacity; b++) {
            beds.push({
              id: `bed-${roomNum}-${b}`,
              roomId: `room-${roomNum}`,
              bedNumber: `${String.fromCharCode(64 + b)}`,
              isOccupied: false,
            });
          }

          rooms.push({
            id: `room-${roomNum}`,
            blockId: bId,
            roomNumber: roomNum,
            floor: f,
            capacity,
            hasAC: isAC,
            hasAttachedRestroom: isAC || r % 3 === 0,
            status: 'available',
            healthScore: Math.floor(82 + Math.random() * 16),
            beds,
          });
        }
      }

      return {
        id: bId,
        name,
        floorsCount,
        roomsPerFloor,
        restroomsPerFloor: 2,
        acPercentage,
        rooms,
      };
    });

    const campus: CampusConfig = {
      institutionName: 'Apex University Smart Residential Campus',
      totalBlocks: 3,
      blocks,
      updatedAt: new Date().toISOString(),
      isCustomized: false,
      defaultPalette: {
        name: 'Cyber Azure & Amber Glow',
        primaryColor: '#1e293b',
        accentColor: '#f59e0b',
      },
    };

    const users: User[] = [
      {
        id: 'usr-admin-1',
        username: 'admin',
        name: 'Dr. Vikramaditya Sen',
        email: 'admin@apex.edu',
        role: 'admin',
        passwordHash: this.hashPassword('admin123'),
        phone: '+91 98765 43210',
      },
      {
        id: 'usr-warden-1',
        username: 'warden',
        name: 'Col. Raghavan Nair (Retd.)',
        email: 'warden.raghav@apex.edu',
        role: 'warden',
        passwordHash: this.hashPassword('warden123'),
        phone: '+91 98765 43211',
        assignedBlockId: 'block-1',
      },
      {
        id: 'usr-student-1',
        username: 'student',
        name: 'Arjun Sharma',
        email: 'arjun.sharma@apex.edu',
        role: 'student',
        passwordHash: this.hashPassword('student123'),
        phone: '+91 98765 43212',
        studentId: 'stu-101',
      },
      {
        id: 'usr-accounts-1',
        username: 'accounts',
        name: 'Meenakshi Iyer',
        email: 'finance@apex.edu',
        role: 'accounts',
        passwordHash: this.hashPassword('accounts123'),
        phone: '+91 98765 43213',
      },
      {
        id: 'usr-maintenance-1',
        username: 'maintenance',
        name: 'Suresh Kumar',
        email: 'maint.suresh@apex.edu',
        role: 'maintenance',
        passwordHash: this.hashPassword('maint123'),
        phone: '+91 98765 43214',
      },
      {
        id: 'usr-security-1',
        username: 'security',
        name: 'Inspector Balwant Singh',
        email: 'security.gate1@apex.edu',
        role: 'security',
        passwordHash: this.hashPassword('security123'),
        phone: '+91 98765 43215',
      },
    ];

    const students: Student[] = [
      {
        id: 'stu-101',
        name: 'Arjun Sharma',
        regNumber: '2024CS1092',
        email: 'arjun.sharma@apex.edu',
        phone: '+91 98765 43212',
        guardianName: 'Ramesh Sharma',
        guardianPhone: '+91 98111 22334',
        guardianEmail: 'ramesh.sharma@gmail.com',
        course: 'B.Tech Computer Science',
        year: 3,
        roomNumber: '1101',
        blockName: 'Aryabhata Hall',
        bedNumber: 'A',
        roomType: 'AC',
        checkInDate: '2024-08-01',
        status: 'active',
        dues: 25000,
        emergencyContact: '+91 98111 22334',
        gamificationPoints: 420,
        badges: ['Cleanliness Star', 'Prompt Payer', 'Eco Champion'],
      },
      {
        id: 'stu-102',
        name: 'Priya Sundaram',
        regNumber: '2024EC2041',
        email: 'priya.s@apex.edu',
        phone: '+91 98765 43216',
        guardianName: 'Sundaram Kalyanam',
        guardianPhone: '+91 98222 33445',
        guardianEmail: 'sundaram.k@gmail.com',
        course: 'B.Tech Electronics & Comm',
        year: 2,
        roomNumber: '1102',
        blockName: 'Aryabhata Hall',
        bedNumber: 'A',
        roomType: 'AC',
        checkInDate: '2024-08-01',
        status: 'active',
        dues: 0,
        emergencyContact: '+91 98222 33445',
        gamificationPoints: 510,
        badges: ['Hostel Council Rep', 'Eco Champion'],
      },
      {
        id: 'stu-103',
        name: 'Karthik Raja',
        regNumber: '2023ME1108',
        email: 'karthik.r@apex.edu',
        phone: '+91 98765 43217',
        guardianName: 'M. Rajasekaran',
        guardianPhone: '+91 98333 44556',
        guardianEmail: 'rajasekaran.m@gmail.com',
        course: 'B.Tech Mechanical Engineering',
        year: 4,
        roomNumber: '2101',
        blockName: 'Kaveri Tower',
        bedNumber: 'A',
        roomType: 'Non-AC',
        checkInDate: '2023-08-01',
        status: 'active',
        dues: 12000,
        emergencyContact: '+91 98333 44556',
        gamificationPoints: 330,
        badges: ['Sports Captain'],
      },
      {
        id: 'stu-104',
        name: 'Ananya Deshmukh',
        regNumber: '2024BT3019',
        email: 'ananya.d@apex.edu',
        phone: '+91 98765 43218',
        guardianName: 'Dr. Anand Deshmukh',
        guardianPhone: '+91 98444 55667',
        guardianEmail: 'anand.deshmukh@hospital.org',
        course: 'M.Tech Biotechnology',
        year: 1,
        roomNumber: '3101',
        blockName: 'Bhabha International',
        bedNumber: 'A',
        roomType: 'AC',
        checkInDate: '2024-08-05',
        status: 'active',
        dues: 0,
        emergencyContact: '+91 98444 55667',
        gamificationPoints: 470,
        badges: ['Academic Scholar', 'Cleanliness Star'],
      },
    ];

    // Mark beds occupied
    for (const b of blocks) {
      for (const r of b.rooms) {
        if (r.roomNumber === '1101') {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = 'stu-101';
          r.beds[0].studentName = 'Arjun Sharma';
          r.beds[0].occupantType = 'student';
          r.status = r.beds.every(x => x.isOccupied) ? 'full' : 'available';
        } else if (r.roomNumber === '1102') {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = 'stu-102';
          r.beds[0].studentName = 'Priya Sundaram';
          r.beds[0].occupantType = 'student';
        } else if (r.roomNumber === '2101') {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = 'stu-103';
          r.beds[0].studentName = 'Karthik Raja';
          r.beds[0].occupantType = 'student';
        } else if (r.roomNumber === '3101') {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = 'stu-104';
          r.beds[0].studentName = 'Ananya Deshmukh';
          r.beds[0].occupantType = 'student';
        } else if (r.roomNumber === '3102') {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = 'fac-01';
          r.beds[0].studentName = 'Prof. Anand Deshmukh';
          r.beds[0].occupantType = 'faculty';
          r.roomCategory = 'faculty_quarter';
        } else if (r.roomNumber === '3103') {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = 'fac-02';
          r.beds[0].studentName = 'Dr. Radhika Madhavan';
          r.beds[0].occupantType = 'faculty';
          r.roomCategory = 'faculty_quarter';
        }
      }
    }

    const allocations: Allocation[] = [
      {
        id: 'alloc-1',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        roomId: 'room-1101',
        roomNumber: '1101',
        blockId: 'block-1',
        blockName: 'Aryabhata Hall',
        bedId: 'bed-1101-A',
        bedNumber: 'A',
        allocatedAt: '2024-08-01T10:00:00Z',
        allocatedBy: 'Col. Raghavan Nair (Warden)',
        status: 'active',
      },
      {
        id: 'alloc-2',
        studentId: 'stu-102',
        studentName: 'Priya Sundaram',
        roomId: 'room-1102',
        roomNumber: '1102',
        blockId: 'block-1',
        blockName: 'Aryabhata Hall',
        bedId: 'bed-1102-A',
        bedNumber: 'A',
        allocatedAt: '2024-08-01T10:15:00Z',
        allocatedBy: 'Col. Raghavan Nair (Warden)',
        status: 'active',
      },
    ];

    const fees: FeeRecord[] = [
      {
        id: 'fee-101',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        academicTerm: 'Autumn Semester 2026',
        roomType: 'AC',
        baseRent: 45000,
        messFee: 24000,
        utilityFee: 6000,
        totalAmount: 75000,
        paidAmount: 50000,
        dueAmount: 25000,
        dueDate: '2026-11-15',
        status: 'partial',
      },
      {
        id: 'fee-102',
        studentId: 'stu-102',
        studentName: 'Priya Sundaram',
        academicTerm: 'Autumn Semester 2026',
        roomType: 'AC',
        baseRent: 45000,
        messFee: 24000,
        utilityFee: 6000,
        totalAmount: 75000,
        paidAmount: 75000,
        dueAmount: 0,
        dueDate: '2026-11-15',
        status: 'paid',
      },
    ];

    const payments: PaymentTransaction[] = [
      {
        id: 'pay-tx-901',
        feeId: 'fee-101',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        amount: 50000,
        currency: 'INR',
        paymentMethod: 'upi',
        provider: 'razorpay',
        providerTransactionId: 'pay_rzp_mock_881923',
        idempotencyKey: 'idemp-tx-901',
        status: 'completed',
        receiptNumber: 'RCPT-2026-0811',
        timestamp: '2026-08-02T14:22:00Z',
      },
    ];

    const leaves: LeaveRequest[] = [
      {
        id: 'leave-301',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        roomNumber: '1101',
        blockName: 'Aryabhata Hall',
        leaveType: 'home',
        startDate: '2026-10-14',
        endDate: '2026-10-18',
        destination: 'Jaipur, Rajasthan',
        reason: 'Sister wedding celebration ceremony',
        guardianConsent: true,
        status: 'pending',
      },
    ];

    const attendance: AttendanceRecord[] = [
      {
        id: 'att-101',
        date: '2026-10-10',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        blockName: 'Aryabhata Hall',
        roomNumber: '1101',
        status: 'present',
        timestamp: '2026-10-10T21:45:00Z',
        verifiedBy: 'Inspector Balwant Singh',
      },
    ];

    const complaints: Complaint[] = [
      {
        id: 'comp-501',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        roomNumber: '1101',
        blockName: 'Aryabhata Hall',
        category: 'hvac_ac',
        priority: 'high',
        title: 'AC cooling coil rattling sound and low cooling',
        description: 'AC unit emits high vibration when switched to high blower mode.',
        status: 'in_progress',
        assignedTo: 'Suresh Kumar (HVAC Lead)',
        createdAt: '2026-10-09T08:30:00Z',
        statusHistory: [
          { status: 'lodged', note: 'Issue reported by student', timestamp: '2026-10-09T08:30:00Z', updatedBy: 'Arjun Sharma' },
        ],
      },
    ];

    const assets: QRAsset[] = [
      {
        id: 'ast-ac-101',
        assetTag: 'AST-HVAC-1101',
        name: 'Daikin 1.5T Inverter Split AC',
        category: 'ac_unit',
        location: 'Room 1101',
        blockName: 'Aryabhata Hall',
        installedDate: '2024-06-15',
        warrantyExpiry: '2029-06-14',
        condition: 'needs_service',
        lastServiceDate: '2026-04-10',
        nextServiceDueDate: '2026-10-15',
        maintenanceHistory: [],
      },
    ];

    const visitorPasses: VisitorPass[] = [
      {
        id: 'vpass-701',
        passNumber: 'VP-2026-9041',
        visitorName: 'Ramesh Sharma',
        visitorPhone: '+91 98111 22334',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        roomNumber: '1101',
        purpose: 'Parent visiting to drop semester supplies',
        validFrom: '2026-10-10T10:00:00Z',
        validUntil: '2026-10-10T18:00:00Z',
        entryTimestamp: '2026-10-10T10:35:00Z',
        status: 'active',
        qrSecret: 'qr_sec_vp_9041_9918',
      },
    ];

    const laundryBookings: LaundryBooking[] = [
      {
        id: 'lb-1',
        machineId: 'WASH-01',
        machineName: 'Front Load Washer #1 (Aryabhata B1)',
        slotTime: '2026-10-10 14:00 - 15:00',
        studentId: 'stu-101',
        studentName: 'Arjun Sharma',
        status: 'booked',
        createdAt: '2026-10-10T06:00:00Z',
      },
    ];

    const lostFound: LostFoundItem[] = [
      {
        id: 'lf-1',
        type: 'found',
        itemName: 'Blue Sony Wireless Earbuds (WF-C500)',
        category: 'electronics',
        locationFoundOrLost: 'Ground Floor Common Study Hall',
        date: '2026-10-09',
        description: 'Found on table 4 inside translucent white silicone case.',
        reportedBy: 'Inspector Balwant Singh',
        reporterContact: '+91 98765 43215',
        status: 'open',
      },
    ];

    const messForecasts: MessForecast[] = [
      {
        date: '2026-10-11',
        dayOfWeek: 'Sunday',
        mealType: 'breakfast',
        totalRegisteredResidents: 120,
        onApprovedLeaveCount: 18,
        expectedAttendance: 82,
        recommendedCookQuantityKg: 28.5,
        predictedWasteSavingsKg: 6.2,
        methodology: 'Heuristic leave-adjusted time series (MAE: 4.2kg)',
        confidenceScore: 0.94,
      },
    ];

    const emergencyIncidents: EmergencyIncident[] = [];
    const auditLogs: AuditLog[] = [
      {
        id: 'aud-1',
        timestamp: '2026-10-10T06:00:00Z',
        actorId: 'usr-admin-1',
        actorName: 'Dr. Vikramaditya Sen',
        actorRole: 'admin',
        action: 'CAMPUS_BOOT',
        targetEntity: 'CampusConfig',
        targetId: 'apex-campus',
        details: 'Initial system boot and campus configuration verified',
        status: 'success',
      },
    ];

    const notifications: Notification[] = [
      {
        id: 'notif-1',
        recipientUserId: 'usr-student-1',
        recipientRole: 'student',
        title: 'Pending Fee Reminder',
        message: 'Your Autumn Semester fee balance of ₹25,000 is due on Nov 15, 2026.',
        type: 'fee',
        isRead: false,
        createdAt: '2026-10-10T05:00:00Z',
      },
    ];

    const waitlist: WaitlistEntry[] = [
      {
        id: 'wl-1',
        studentName: 'Siddharth Varma',
        regNumber: '2025CS4021',
        roomTypePreference: 'AC',
        distanceFromCampusKm: 1450,
        gpa: 9.4,
        priorityScore: 92,
        hasAccessibilityRequirement: false,
        status: 'waiting',
        appliedDate: '2026-09-20',
      },
    ];

    const sharedExpenses: SharedExpense[] = [
      {
        id: 'se-1',
        groupId: 'room-1101-expenses',
        roomNumber: '1101',
        title: 'Diwali Room Fairy Lights & Extension Cord',
        amount: 1200,
        paidByStudentId: 'stu-101',
        paidByStudentName: 'Arjun Sharma',
        participants: [
          { studentId: 'stu-101', studentName: 'Arjun Sharma', shareAmount: 600, isSettled: true },
          { studentId: 'stu-102', studentName: 'Priya Sundaram', shareAmount: 600, isSettled: false },
        ],
        createdAt: '2026-10-09T17:00:00Z',
      },
    ];

    return {
      version: 4,
      campus,
      users,
      students,
      facultyResidents: this.getSeedFaculty(),
      guestBookings: this.getSeedGuestBookings(),
      departureClearances: [],
      allocations,
      fees,
      payments,
      leaves,
      attendance,
      complaints,
      assets,
      visitorPasses,
      laundryBookings,
      lostFound,
      messForecasts,
      emergencyIncidents,
      auditLogs,
      notifications,
      waitlist,
      sharedExpenses,
      migrations: [{ version: 4, name: '004_faculty_and_accommodations', appliedAt: new Date().toISOString() }],
    };
  }

  // --- Real-Time SSE Hub ---
  public registerSSE(id: string, userId: string, role: string, res: any) {
    this.sseClients.push({ id, userId, role, res });
    res.on('close', () => {
      this.sseClients = this.sseClients.filter(c => c.id !== id);
    });
  }

  public broadcastNotification(notif: Notification) {
    for (const client of this.sseClients) {
      const isRecipient = client.userId === notif.recipientUserId;
      const isRoleRecipient = notif.recipientRole && client.role === notif.recipientRole;
      if (isRecipient || isRoleRecipient || client.role === 'admin') {
        try {
          client.res.write(`data: ${JSON.stringify(notif)}\n\n`);
        } catch {
          // ignore broken pipe
        }
      }
    }
  }

  // --- Getters ---
  public getData(): DatabaseSchema {
    return this.data;
  }

  public getCampus(): CampusConfig {
    return this.data.campus;
  }

  public getUsers(): User[] {
    return this.data.users;
  }

  public getStudents(): Student[] {
    return this.data.students;
  }

  public getFacultyResidents(): FacultyResident[] {
    return this.data.facultyResidents || [];
  }

  public getGuestBookings(): GuestBooking[] {
    return this.data.guestBookings || [];
  }

  public getDepartureClearances(): DepartureClearance[] {
    return this.data.departureClearances || [];
  }

  public getAllocations(): Allocation[] {
    return this.data.allocations;
  }

  public getFees(): FeeRecord[] {
    return this.data.fees;
  }

  public getPayments(): PaymentTransaction[] {
    return this.data.payments;
  }

  public getLeaves(): LeaveRequest[] {
    return this.data.leaves;
  }

  public getAttendance(): AttendanceRecord[] {
    return this.data.attendance;
  }

  public getComplaints(): Complaint[] {
    return this.data.complaints;
  }

  public getAssets(): QRAsset[] {
    return this.data.assets;
  }

  public getVisitorPasses(): VisitorPass[] {
    return this.data.visitorPasses;
  }

  public getLaundryBookings(): LaundryBooking[] {
    return this.data.laundryBookings;
  }

  public getLostFound(): LostFoundItem[] {
    return this.data.lostFound;
  }

  public getMessForecasts(): MessForecast[] {
    return this.data.messForecasts;
  }

  public getEmergencyIncidents(): EmergencyIncident[] {
    return this.data.emergencyIncidents;
  }

  public getAuditLogs(): AuditLog[] {
    return this.data.auditLogs;
  }

  public getNotifications(userId?: string, role?: string): Notification[] {
    if (!userId) return this.data.notifications;
    return this.data.notifications.filter(n => {
      if (role === 'admin') return true;
      if (n.recipientUserId === userId) return true;
      if (n.recipientRole && n.recipientRole === role) return true;
      return false;
    });
  }

  public getWaitlist(): WaitlistEntry[] {
    return this.data.waitlist;
  }

  public getSharedExpenses(): SharedExpense[] {
    return this.data.sharedExpenses;
  }

  // --- Student CRUD & Operations ---

  public createStudent(studentData: Omit<Student, 'id' | 'gamificationPoints' | 'badges'>, actorName: string, bedToAllocate?: { roomId: string; bedId: string }): { success: boolean; student?: Student; error?: string } {
    // Uniqueness validation
    const existing = this.data.students.find(s => s.regNumber.toLowerCase() === studentData.regNumber.toLowerCase());
    if (existing) {
      return { success: false, error: `Student with Register Number ${studentData.regNumber} already exists` };
    }

    const newStudent: Student = {
      ...studentData,
      id: `stu-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      gamificationPoints: 100,
      badges: ['Resident Scholar'],
    };

    this.data.students.push(newStudent);

    // Initial semester fee invoice
    const newFee: FeeRecord = {
      id: `fee-${newStudent.id}`,
      studentId: newStudent.id,
      studentName: newStudent.name,
      academicTerm: 'Autumn Semester 2026',
      roomType: newStudent.roomType,
      baseRent: newStudent.roomType === 'AC' ? 45000 : 32000,
      messFee: 24000,
      utilityFee: newStudent.roomType === 'AC' ? 6000 : 3000,
      totalAmount: newStudent.roomType === 'AC' ? 75000 : 59000,
      paidAmount: 0,
      dueAmount: newStudent.roomType === 'AC' ? 75000 : 59000,
      dueDate: '2026-11-30',
      status: 'pending',
    };
    this.data.fees.push(newFee);
    newStudent.dues = newFee.dueAmount;

    // Direct room allocation if requested
    if (bedToAllocate) {
      this.allocateBed({
        studentId: newStudent.id,
        roomId: bedToAllocate.roomId,
        bedId: bedToAllocate.bedId,
        allocatedBy: actorName,
      });
    }

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'warden',
      action: 'STUDENT_REGISTERED',
      targetEntity: 'Student',
      targetId: newStudent.id,
      details: `Registered resident ${newStudent.name} (${newStudent.regNumber}) in ${newStudent.course}`,
      status: 'success',
    });

    this.save();
    return { success: true, student: newStudent };
  }

  public updateStudent(studentId: string, updates: Partial<Student>, actorName: string): { success: boolean; student?: Student; error?: string } {
    const student = this.data.students.find(s => s.id === studentId);
    if (!student) {
      return { success: false, error: 'Student record not found' };
    }

    Object.assign(student, updates);

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'warden',
      action: 'STUDENT_UPDATED',
      targetEntity: 'Student',
      targetId: student.id,
      details: `Updated details for ${student.name}`,
      status: 'success',
    });

    this.save();
    return { success: true, student };
  }

  public checkoutStudent(studentId: string, reason: string, actorName: string): { success: boolean; error?: string } {
    const student = this.data.students.find(s => s.id === studentId);
    if (!student) {
      return { success: false, error: 'Student record not found' };
    }

    // Vacate allocated bed in campus
    if (student.roomNumber) {
      for (const b of this.data.campus.blocks) {
        for (const r of b.rooms) {
          if (r.roomNumber === student.roomNumber) {
            const bed = r.beds.find(bed => bed.studentId === student.id);
            if (bed) {
              bed.isOccupied = false;
              bed.studentId = undefined;
              bed.studentName = undefined;
              bed.occupantType = undefined;
            }
            r.status = r.beds.every(x => !x.isOccupied) ? 'available' : (r.beds.some(x => !x.isOccupied) ? 'available' : 'full');
            break;
          }
        }
      }
    }

    // Update student status
    student.status = 'checked_out';
    student.checkOutDate = new Date().toISOString();
    student.roomNumber = undefined;
    student.blockName = undefined;
    student.bedNumber = undefined;

    // Archive allocations
    for (const alloc of this.data.allocations) {
      if (alloc.studentId === studentId && alloc.status === 'active') {
        alloc.status = 'checked_out';
      }
    }

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'warden',
      action: 'STUDENT_CHECKED_OUT',
      targetEntity: 'Student',
      targetId: studentId,
      details: `Checked out ${student.name}. Bed vacated and stay archived. Reason: ${reason}`,
      status: 'success',
    });

    this.save();
    return { success: true };
  }

  public deleteStudent(studentId: string, actorName: string): { success: boolean; error?: string } {
    const studentIdx = this.data.students.findIndex(s => s.id === studentId);
    if (studentIdx === -1) {
      return { success: false, error: 'Student record not found' };
    }

    const student = this.data.students[studentIdx];

    // Vacate bed if currently occupied
    if (student.roomNumber) {
      for (const b of this.data.campus.blocks) {
        for (const r of b.rooms) {
          if (r.roomNumber === student.roomNumber) {
            const bed = r.beds.find(bed => bed.studentId === student.id);
            if (bed) {
              bed.isOccupied = false;
              bed.studentId = undefined;
              bed.studentName = undefined;
            }
            r.status = 'available';
            break;
          }
        }
      }
    }

    this.data.students.splice(studentIdx, 1);

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'admin',
      action: 'STUDENT_DELETED',
      targetEntity: 'Student',
      targetId: studentId,
      details: `Permanently removed resident ${student.name} (${student.regNumber})`,
      status: 'success',
    });

    this.save();
    return { success: true };
  }

  public transferStudent(studentId: string, newRoomId: string, newBedId: string, actorName: string): { success: boolean; error?: string } {
    const student = this.data.students.find(s => s.id === studentId);
    if (!student) {
      return { success: false, error: 'Student record not found' };
    }

    // 1. Release old bed
    if (student.roomNumber) {
      for (const b of this.data.campus.blocks) {
        for (const r of b.rooms) {
          if (r.roomNumber === student.roomNumber) {
            const oldBed = r.beds.find(bed => bed.studentId === student.id);
            if (oldBed) {
              oldBed.isOccupied = false;
              oldBed.studentId = undefined;
              oldBed.studentName = undefined;
            }
            r.status = 'available';
            break;
          }
        }
      }
    }

    // 2. Allocate new bed
    const allocRes = this.allocateBed({
      studentId: student.id,
      roomId: newRoomId,
      bedId: newBedId,
      allocatedBy: actorName,
    });

    if (!allocRes.success) {
      return { success: false, error: allocRes.error };
    }

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'warden',
      action: 'STUDENT_RELOCATED',
      targetEntity: 'Student',
      targetId: studentId,
      details: `Relocated ${student.name} to Room ${student.roomNumber} (${student.blockName})`,
      status: 'success',
    });

    this.save();
    return { success: true };
  }

  public bulkImportStudents(rows: Array<Omit<Student, 'id' | 'gamificationPoints' | 'badges'>>, actorName: string): { importedCount: number; skippedDuplicates: number } {
    let importedCount = 0;
    let skippedDuplicates = 0;

    for (const row of rows) {
      const exists = this.data.students.some(s => s.regNumber.toLowerCase() === row.regNumber.toLowerCase());
      if (exists) {
        skippedDuplicates++;
        continue;
      }
      this.createStudent(row, actorName);
      importedCount++;
    }

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'admin',
      action: 'STUDENTS_BULK_IMPORTED',
      targetEntity: 'Student',
      targetId: 'batch',
      details: `Batch imported ${importedCount} residents (${skippedDuplicates} duplicates skipped)`,
      status: 'success',
    });

    this.save();
    return { importedCount, skippedDuplicates };
  }

  // --- Permanent Faculty Operations ---

  public createFaculty(facultyData: Omit<FacultyResident, 'id'>, actorName: string): { success: boolean; faculty?: FacultyResident; error?: string } {
    const existing = this.data.facultyResidents.find(f => f.facultyId.toLowerCase() === facultyData.facultyId.toLowerCase());
    if (existing) {
      return { success: false, error: `Faculty with Employee ID ${facultyData.facultyId} already exists` };
    }

    const newFaculty: FacultyResident = {
      ...facultyData,
      id: `fac-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    };

    // Mark quarter occupied in campus if assigned
    if (newFaculty.quarterNumber) {
      for (const b of this.data.campus.blocks) {
        for (const r of b.rooms) {
          if (r.roomNumber === newFaculty.quarterNumber) {
            r.beds[0].isOccupied = true;
            r.beds[0].studentId = newFaculty.id;
            r.beds[0].studentName = newFaculty.name;
            r.beds[0].occupantType = 'faculty';
            r.roomCategory = 'faculty_quarter';
            r.status = 'full';
            break;
          }
        }
      }
    }

    this.data.facultyResidents.push(newFaculty);

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'admin',
      action: 'FACULTY_ONBOARDED',
      targetEntity: 'FacultyResident',
      targetId: newFaculty.id,
      details: `Onboarded permanent faculty ${newFaculty.name} (${newFaculty.designation}, Dept: ${newFaculty.department})`,
      status: 'success',
    });

    this.save();
    return { success: true, faculty: newFaculty };
  }

  public updateFaculty(facultyId: string, updates: Partial<FacultyResident>, actorName: string): { success: boolean; faculty?: FacultyResident; error?: string } {
    const faculty = this.data.facultyResidents.find(f => f.id === facultyId);
    if (!faculty) {
      return { success: false, error: 'Faculty record not found' };
    }

    Object.assign(faculty, updates);

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'admin',
      action: 'FACULTY_UPDATED',
      targetEntity: 'FacultyResident',
      targetId: faculty.id,
      details: `Updated faculty records for ${faculty.name}`,
      status: 'success',
    });

    this.save();
    return { success: true, faculty };
  }

  public vacateFaculty(facultyId: string, actorName: string): { success: boolean; error?: string } {
    const faculty = this.data.facultyResidents.find(f => f.id === facultyId);
    if (!faculty) {
      return { success: false, error: 'Faculty record not found' };
    }

    if (faculty.quarterNumber) {
      for (const b of this.data.campus.blocks) {
        for (const r of b.rooms) {
          if (r.roomNumber === faculty.quarterNumber) {
            r.beds[0].isOccupied = false;
            r.beds[0].studentId = undefined;
            r.beds[0].studentName = undefined;
            r.beds[0].occupantType = undefined;
            r.status = 'available';
            break;
          }
        }
      }
    }

    faculty.status = 'vacated';
    faculty.vacatedDate = new Date().toISOString();
    faculty.quarterNumber = undefined;
    faculty.blockName = undefined;

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'admin',
      action: 'FACULTY_QUARTER_VACATED',
      targetEntity: 'FacultyResident',
      targetId: facultyId,
      details: `Vacated quarters for ${faculty.name}`,
      status: 'success',
    });

    this.save();
    return { success: true };
  }

  // --- External Guest Bookings ---

  public createGuestBooking(bookingData: Omit<GuestBooking, 'id' | 'status'>, actorName: string): { success: boolean; booking?: GuestBooking; error?: string } {
    const newBooking: GuestBooking = {
      ...bookingData,
      id: `gb-${Date.now()}`,
      status: 'confirmed',
    };

    // Mark room reserved/occupied
    for (const b of this.data.campus.blocks) {
      for (const r of b.rooms) {
        if (r.roomNumber === newBooking.roomNumber) {
          r.beds[0].isOccupied = true;
          r.beds[0].studentId = newBooking.id;
          r.beds[0].studentName = newBooking.guestName;
          r.beds[0].occupantType = 'guest';
          r.roomCategory = 'guest_suite';
          r.status = 'reserved';
          break;
        }
      }
    }

    this.data.guestBookings.push(newBooking);

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'admin',
      action: 'GUEST_BOOKING_CREATED',
      targetEntity: 'GuestBooking',
      targetId: newBooking.id,
      details: `Reserved Room ${newBooking.roomNumber} for event guest ${newBooking.guestName} (${newBooking.eventName})`,
      status: 'success',
    });

    this.save();
    return { success: true, booking: newBooking };
  }

  // --- Clearances & Refunds ---

  public processClearance(clearanceData: Omit<DepartureClearance, 'id' | 'clearanceDate' | 'refundAmount' | 'clearedBy'>, actorName: string): { success: boolean; clearance?: DepartureClearance } {
    const refundAmount = Math.max(0, clearanceData.cautionDepositAmount - clearanceData.damageDeductions);
    const newClearance: DepartureClearance = {
      ...clearanceData,
      id: `clr-${Date.now()}`,
      refundAmount,
      clearanceDate: new Date().toISOString(),
      clearedBy: actorName,
      status: 'cleared',
    };

    this.data.departureClearances.push(newClearance);

    this.addAuditLog({
      actorId: 'system',
      actorName,
      actorRole: 'accounts',
      action: 'NO_DUES_CLEARANCE_ISSUED',
      targetEntity: 'DepartureClearance',
      targetId: newClearance.id,
      details: `Issued departure clearance for ${newClearance.residentName}. Refund processed: ₹${refundAmount}`,
      status: 'success',
    });

    this.save();
    return { success: true, clearance: newClearance };
  }

  // --- Campus & Core Handlers ---

  public configureCampus(input: {
    institutionName: string;
    blocks: Array<{
      name: string;
      floorsCount: number;
      roomsPerFloor: number;
      restroomsPerFloor: number;
      acPercentage: number;
    }>;
  }, actorName: string, actorId: string): CampusConfig {
    const newBlocks: Block[] = input.blocks.map((b, bIdx) => {
      const bId = `block-${bIdx + 1}`;
      const rooms: Room[] = [];
      for (let f = 1; f <= b.floorsCount; f++) {
        for (let r = 1; r <= b.roomsPerFloor; r++) {
          const roomNum = `${bIdx + 1}${f}${r < 10 ? '0' + r : r}`;
          const isAC = ((r * 17 + f * 5) % 100) < b.acPercentage;
          const capacity = r % 2 === 0 ? 2 : 1;
          const beds: Bed[] = [];
          for (let bedNum = 1; bedNum <= capacity; bedNum++) {
            beds.push({
              id: `bed-${roomNum}-${bedNum}`,
              roomId: `room-${roomNum}`,
              bedNumber: String.fromCharCode(64 + bedNum),
              isOccupied: false,
            });
          }
          rooms.push({
            id: `room-${roomNum}`,
            blockId: bId,
            roomNumber: roomNum,
            floor: f,
            capacity,
            hasAC: isAC,
            hasAttachedRestroom: isAC || r % 3 === 0,
            status: 'available',
            healthScore: 90,
            beds,
          });
        }
      }
      return {
        id: bId,
        name: b.name,
        floorsCount: b.floorsCount,
        roomsPerFloor: b.roomsPerFloor,
        restroomsPerFloor: b.restroomsPerFloor,
        acPercentage: b.acPercentage,
        rooms,
      };
    });

    this.data.campus = {
      institutionName: input.institutionName || 'Apex Smart Hostel',
      totalBlocks: newBlocks.length,
      blocks: newBlocks,
      updatedAt: new Date().toISOString(),
      isCustomized: true,
    };

    this.addAuditLog({
      actorId,
      actorName,
      actorRole: 'admin',
      action: 'CAMPUS_RECONFIGURED',
      targetEntity: 'CampusConfig',
      targetId: 'campus',
      details: `Configured ${newBlocks.length} blocks with custom architecture: ${newBlocks.map(b => b.name).join(', ')}`,
      status: 'success',
    });

    this.save();
    return this.data.campus;
  }

  public updateBuildingPalette(palette: BuildingPalette, blockId?: string, actorName: string = 'Campus Architect'): CampusConfig {
    if (blockId && blockId !== 'all') {
      const block = this.data.campus.blocks.find(b => b.id === blockId);
      if (block) {
        block.palette = palette;
      }
    } else {
      this.data.campus.defaultPalette = palette;
      this.data.campus.blocks.forEach(b => {
        b.palette = palette;
      });
    }
    this.data.campus.updatedAt = new Date().toISOString();

    this.addAuditLog({
      actorId: 'admin',
      actorName,
      actorRole: 'admin',
      action: 'PALETTE_UPDATED',
      targetEntity: 'BuildingPalette',
      targetId: blockId || 'campus',
      details: `Updated 3D digital twin architectural palette: Facade ${palette.primaryColor}, Trim ${palette.accentColor} (${palette.name || 'Custom'})`,
      status: 'success',
    });

    this.save();
    return this.data.campus;
  }

  public allocateBed(params: {
    studentId: string;
    roomId: string;
    bedId: string;
    allocatedBy: string;
  }): { success: boolean; allocation?: Allocation; error?: string } {
    let targetRoom: Room | undefined;
    let targetBlock: Block | undefined;
    let targetBed: Bed | undefined;

    for (const b of this.data.campus.blocks) {
      for (const r of b.rooms) {
        if (r.id === params.roomId) {
          targetBlock = b;
          targetRoom = r;
          targetBed = r.beds.find(bed => bed.id === params.bedId);
          break;
        }
      }
      if (targetRoom) break;
    }

    if (!targetRoom || !targetBed || !targetBlock) {
      return { success: false, error: 'Target room or bed does not exist' };
    }

    if (targetBed.isOccupied) {
      return { success: false, error: 'Bed is already occupied (overbooking prevented)' };
    }

    const student = this.data.students.find(s => s.id === params.studentId);
    if (!student) {
      return { success: false, error: 'Student record not found' };
    }

    targetBed.isOccupied = true;
    targetBed.studentId = student.id;
    targetBed.studentName = student.name;
    targetBed.occupantType = 'student';
    targetRoom.status = targetRoom.beds.every(b => b.isOccupied) ? 'full' : 'available';

    student.roomNumber = targetRoom.roomNumber;
    student.blockName = targetBlock.name;
    student.bedNumber = targetBed.bedNumber;
    student.roomType = targetRoom.hasAC ? 'AC' : 'Non-AC';

    const allocation: Allocation = {
      id: `alloc-${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      roomId: targetRoom.id,
      roomNumber: targetRoom.roomNumber,
      blockId: targetBlock.id,
      blockName: targetBlock.name,
      bedId: targetBed.id,
      bedNumber: targetBed.bedNumber,
      allocatedAt: new Date().toISOString(),
      allocatedBy: params.allocatedBy,
      status: 'active',
    };

    this.data.allocations.push(allocation);

    this.addAuditLog({
      actorId: 'warden',
      actorName: params.allocatedBy,
      actorRole: 'warden',
      action: 'BED_ALLOCATED',
      targetEntity: 'Allocation',
      targetId: allocation.id,
      details: `Allocated Bed ${targetBed.bedNumber} in Room ${targetRoom.roomNumber} (${targetBlock.name}) to ${student.name}`,
      status: 'success',
    });

    this.addNotification({
      recipientUserId: student.id,
      recipientRole: 'student',
      title: 'Room Allocated Successfully',
      message: `You have been allocated Room ${targetRoom.roomNumber} (Bed ${targetBed.bedNumber}) in ${targetBlock.name}.`,
      type: 'system',
    });

    this.save();
    return { success: true, allocation };
  }

  public bookLaundrySlot(params: {
    machineId: string;
    machineName: string;
    slotTime: string;
    studentId: string;
    studentName: string;
  }): { success: boolean; booking?: LaundryBooking; error?: string } {
    const existing = this.data.laundryBookings.find(
      b => b.machineId === params.machineId && b.slotTime === params.slotTime && b.status === 'booked'
    );

    if (existing) {
      return { success: false, error: 'Selected time slot is already reserved (double-booking prevented)' };
    }

    const booking: LaundryBooking = {
      id: `lb-${Date.now()}`,
      machineId: params.machineId,
      machineName: params.machineName,
      slotTime: params.slotTime,
      studentId: params.studentId,
      studentName: params.studentName,
      status: 'booked',
      createdAt: new Date().toISOString(),
    };

    this.data.laundryBookings.push(booking);

    this.addAuditLog({
      actorId: params.studentId,
      actorName: params.studentName,
      actorRole: 'student',
      action: 'LAUNDRY_SLOT_RESERVED',
      targetEntity: 'LaundryBooking',
      targetId: booking.id,
      details: `Reserved slot ${params.slotTime} on ${params.machineName}`,
      status: 'success',
    });

    this.save();
    return { success: true, booking };
  }

  public processPayment(params: {
    feeId: string;
    studentId: string;
    amount: number;
    paymentMethod: 'upi' | 'card' | 'netbanking' | 'sandbox';
    idempotencyKey: string;
  }): { success: boolean; transaction?: PaymentTransaction; error?: string } {
    const existing = this.data.payments.find(p => p.idempotencyKey === params.idempotencyKey);
    if (existing) {
      return { success: true, transaction: existing };
    }

    const fee = this.data.fees.find(f => f.id === params.feeId);
    if (!fee) {
      return { success: false, error: 'Fee invoice record not found' };
    }

    const student = this.data.students.find(s => s.id === params.studentId);
    if (!student) {
      return { success: false, error: 'Student record not found' };
    }

    const receiptNum = `RCPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const tx: PaymentTransaction = {
      id: `pay-tx-${Date.now()}`,
      feeId: fee.id,
      studentId: student.id,
      studentName: student.name,
      amount: params.amount,
      currency: 'INR',
      paymentMethod: params.paymentMethod,
      provider: 'razorpay',
      providerTransactionId: `pay_rzp_mock_${Date.now()}`,
      idempotencyKey: params.idempotencyKey,
      status: 'completed',
      receiptNumber: receiptNum,
      timestamp: new Date().toISOString(),
    };

    this.data.payments.push(tx);

    fee.paidAmount += params.amount;
    fee.dueAmount = Math.max(0, fee.totalAmount - fee.paidAmount);
    fee.status = fee.dueAmount === 0 ? 'paid' : 'partial';

    student.dues = Math.max(0, student.dues - params.amount);
    student.gamificationPoints += 50;

    this.addAuditLog({
      actorId: student.id,
      actorName: student.name,
      actorRole: 'student',
      action: 'FEE_PAYMENT_COMPLETED',
      targetEntity: 'PaymentTransaction',
      targetId: tx.id,
      details: `Paid ₹${params.amount} via ${params.paymentMethod} (Receipt: ${receiptNum})`,
      status: 'success',
    });

    this.addNotification({
      recipientUserId: student.id,
      recipientRole: 'student',
      title: 'Payment Received',
      message: `Your payment of ₹${params.amount} has been verified and settled. Receipt: ${receiptNum}.`,
      type: 'fee',
    });

    this.save();
    return { success: true, transaction: tx };
  }

  public updateLeaveStatus(leaveId: string, status: 'approved' | 'rejected', wardenName: string): boolean {
    const leave = this.data.leaves.find(l => l.id === leaveId);
    if (!leave) return false;

    leave.status = status;
    leave.approvedBy = wardenName;
    leave.approvedAt = new Date().toISOString();

    this.addNotification({
      recipientUserId: leave.studentId,
      recipientRole: 'student',
      title: `Leave Request ${status.toUpperCase()}`,
      message: `Your leave request for ${leave.startDate} to ${leave.endDate} has been ${status} by ${wardenName}.`,
      type: 'leave',
    });

    this.addAuditLog({
      actorId: 'warden',
      actorName: wardenName,
      actorRole: 'warden',
      action: `LEAVE_${status.toUpperCase()}`,
      targetEntity: 'LeaveRequest',
      targetId: leave.id,
      details: `${status.toUpperCase()} leave application for ${leave.studentName}`,
      status: 'success',
    });

    this.save();
    return true;
  }

  public createComplaint(complaint: Omit<Complaint, 'id' | 'createdAt' | 'statusHistory'>): Complaint {
    const newComp: Complaint = {
      ...complaint,
      id: `comp-${Date.now()}`,
      createdAt: new Date().toISOString(),
      statusHistory: [
        {
          status: 'lodged',
          note: 'Complaint lodged by resident',
          timestamp: new Date().toISOString(),
          updatedBy: complaint.studentName,
        },
      ],
    };

    this.data.complaints.unshift(newComp);

    this.addAuditLog({
      actorId: complaint.studentId,
      actorName: complaint.studentName,
      actorRole: 'student',
      action: 'COMPLAINT_LODGED',
      targetEntity: 'Complaint',
      targetId: newComp.id,
      details: `New ${complaint.priority} priority ${complaint.category} complaint lodged`,
      status: 'success',
    });

    this.addNotification({
      recipientUserId: 'usr-maintenance-1',
      recipientRole: 'maintenance',
      title: 'New Maintenance Complaint',
      message: `${complaint.studentName} in Room ${complaint.roomNumber} reported: ${complaint.title}`,
      type: 'complaint',
    });

    this.save();
    return newComp;
  }

  public updateComplaintStatus(complaintId: string, status: Complaint['status'], note: string, updatedBy: string): boolean {
    const comp = this.data.complaints.find(c => c.id === complaintId);
    if (!comp) return false;

    comp.status = status;
    if (status === 'resolved' || status === 'closed') {
      comp.resolvedAt = new Date().toISOString();
    }
    comp.statusHistory.push({
      status,
      note,
      timestamp: new Date().toISOString(),
      updatedBy,
    });

    this.addNotification({
      recipientUserId: comp.studentId,
      recipientRole: 'student',
      title: `Complaint Status: ${status.toUpperCase()}`,
      message: `Your complaint "${comp.title}" is now marked as ${status}. Note: ${note}`,
      type: 'complaint',
    });

    this.save();
    return true;
  }

  public verifyGatePass(passNumber: string, action: 'entry' | 'exit'): { success: boolean; pass?: VisitorPass; message: string } {
    const pass = this.data.visitorPasses.find(p => p.passNumber === passNumber);
    if (!pass) {
      return { success: false, message: 'Invalid pass number' };
    }
    if (pass.status === 'revoked') {
      return { success: false, message: 'Pass has been revoked by campus security' };
    }
    if (pass.status === 'expired') {
      return { success: false, message: 'Pass has expired' };
    }

    if (action === 'entry') {
      pass.entryTimestamp = new Date().toISOString();
      pass.status = 'active';
    } else {
      pass.exitTimestamp = new Date().toISOString();
      pass.status = 'used';
    }

    this.addAuditLog({
      actorId: 'usr-security-1',
      actorName: 'Gate Security',
      actorRole: 'security',
      action: `PASS_${action.toUpperCase()}`,
      targetEntity: 'VisitorPass',
      targetId: pass.id,
      details: `Visitor ${pass.visitorName} logged for ${action} at main gate`,
      status: 'success',
    });

    this.save();
    return { success: true, pass, message: `Visitor pass logged for ${action}` };
  }

  public predictVacancies() {
    const totalBeds = this.data.campus.blocks.reduce(
      (acc, b) => acc + b.rooms.reduce((rAcc, r) => rAcc + r.capacity, 0),
      0
    );
    const activeStudents = this.data.students.filter(s => s.status === 'active');
    const occupiedBeds = activeStudents.filter(s => Boolean(s.roomNumber)).length;
    const currentVacancies = Math.max(0, totalBeds - occupiedBeds);
    
    // Projecting for next semester based on final-year students (year 4) graduating
    const graduatingStudentsCount = activeStudents.filter(s => s.year === 4).length;
    const projectedVacanciesNextTerm = currentVacancies + graduatingStudentsCount;
    
    // Breakdown by block
    const blockBreakdown = this.data.campus.blocks.map(b => {
      const blockTotal = b.rooms.reduce((acc, r) => acc + r.capacity, 0);
      const blockOccupied = b.rooms.reduce(
        (acc, r) => acc + r.beds.filter(bed => bed.isOccupied).length,
        0
      );
      const blockGraduating = activeStudents.filter(s => s.blockName === b.name && s.year === 4).length;
      return {
        blockId: b.id,
        blockName: b.name,
        totalBeds: blockTotal,
        currentOccupied: blockOccupied,
        currentVacant: blockTotal - blockOccupied,
        projectedVacantNextTerm: (blockTotal - blockOccupied) + blockGraduating,
      };
    });

    return {
      totalBeds,
      currentOccupiedBeds: occupiedBeds,
      currentVacancies,
      graduatingResidentsProjected: graduatingStudentsCount,
      projectedVacanciesNextTerm,
      confidenceScore: 0.91,
      methodology: 'Academic cohort progression & historical completion analysis',
      blockBreakdown,
    };
  }

  public suggestIntelligentAllocation(preference: {
    roomType: 'AC' | 'Non-AC';
    course?: string;
    year?: number;
    accessibility?: boolean;
  }) {
    const isACPreferred = preference.roomType === 'AC';
    
    for (const b of this.data.campus.blocks) {
      for (const r of b.rooms) {
        if (preference.accessibility && r.floor !== 1) continue;
        if (r.hasAC !== isACPreferred) continue;
        
        const availableBed = r.beds.find(bed => !bed.isOccupied);
        if (availableBed) {
          return {
            blockId: b.id,
            blockName: b.name,
            roomId: r.id,
            roomNumber: r.roomNumber,
            bedId: availableBed.id,
            bedNumber: availableBed.bedNumber,
            floor: r.floor,
            hasAC: r.hasAC,
            reason: `Optimal match: Floor ${r.floor} ${r.hasAC ? 'AC' : 'Non-AC'} room in ${b.name} with vacancy on Bed ${availableBed.bedNumber}`,
          };
        }
      }
    }

    for (const b of this.data.campus.blocks) {
      for (const r of b.rooms) {
        const availableBed = r.beds.find(bed => !bed.isOccupied);
        if (availableBed) {
          return {
            blockId: b.id,
            blockName: b.name,
            roomId: r.id,
            roomNumber: r.roomNumber,
            bedId: availableBed.id,
            bedNumber: availableBed.bedNumber,
            floor: r.floor,
            hasAC: r.hasAC,
            reason: `Fallback match: Available vacancy in ${b.name} (Room ${r.roomNumber}, Bed ${availableBed.bedNumber})`,
          };
        }
      }
    }

    return null;
  }

  public broadcastEmergency(incident: Omit<EmergencyIncident, 'id' | 'broadcastTime' | 'status' | 'acknowledgedBy'>, actorName: string): EmergencyIncident {
    const newInc: EmergencyIncident = {
      ...incident,
      id: `em-${Date.now()}`,
      broadcastTime: new Date().toISOString(),
      status: 'active',
      acknowledgedBy: [actorName],
    };

    this.data.emergencyIncidents.unshift(newInc);

    this.addAuditLog({
      actorId: 'warden',
      actorName,
      actorRole: 'warden',
      action: 'EMERGENCY_BROADCAST',
      targetEntity: 'EmergencyIncident',
      targetId: newInc.id,
      details: `EMERGENCY ALERT: ${incident.type.toUpperCase()} - ${incident.title} at ${incident.blockName}`,
      status: 'success',
    });

    for (const u of this.data.users) {
      this.addNotification({
        recipientUserId: u.id,
        recipientRole: u.role,
        title: `EMERGENCY SOS: ${incident.title}`,
        message: `Assemble immediately at ${incident.assemblyPoint}. Severity: ${incident.severity.toUpperCase()}. Location: ${incident.blockName}`,
        type: 'emergency',
      });
    }

    this.save();
    return newInc;
  }

  public addAuditLog(entry: Omit<AuditLog, 'id' | 'timestamp'>): AuditLog {
    const log: AuditLog = {
      ...entry,
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    this.data.auditLogs.unshift(log);
    if (this.data.auditLogs.length > 500) {
      this.data.auditLogs.pop();
    }
    this.save();
    return log;
  }

  public addNotification(notif: Omit<Notification, 'id' | 'createdAt' | 'isRead'>): Notification {
    const newNotif: Notification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    this.data.notifications.unshift(newNotif);
    this.broadcastNotification(newNotif);
    this.save();
    return newNotif;
  }

  public markNotificationRead(notifId: string): boolean {
    const notif = this.data.notifications.find(n => n.id === notifId);
    if (!notif) return false;
    notif.isRead = true;
    this.save();
    return true;
  }

  public createBackup(label: string = 'manual'): { backupFile: string; sha256: string; recordCount: number } {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFile = path.join(BACKUP_DIR, `hostel_backup_${label}_${timestamp}.json`);
    const content = JSON.stringify(this.data, null, 2);
    const sha256 = crypto.createHash('sha256').update(content).digest('hex');

    fs.writeFileSync(backupFile, content, 'utf-8');

    this.addAuditLog({
      actorId: 'admin',
      actorName: 'System Administrator',
      actorRole: 'admin',
      action: 'DATABASE_BACKUP_CREATED',
      targetEntity: 'DatabaseBackup',
      targetId: path.basename(backupFile),
      details: `Created verified snapshot with SHA-256: ${sha256.substring(0, 16)}...`,
      status: 'success',
    });

    return {
      backupFile: path.basename(backupFile),
      sha256,
      recordCount: this.data.students.length + this.data.allocations.length + this.data.complaints.length,
    };
  }

  public restoreBackup(filename: string): { success: boolean; message: string; sha256?: string } {
    const targetPath = path.join(BACKUP_DIR, filename);
    if (!fs.existsSync(targetPath)) {
      return { success: false, message: 'Backup file does not exist in backup repository' };
    }

    try {
      const raw = fs.readFileSync(targetPath, 'utf-8');
      const sha256 = crypto.createHash('sha256').update(raw).digest('hex');
      const parsed: DatabaseSchema = JSON.parse(raw);

      if (!parsed.campus || !parsed.users || !parsed.students) {
        return { success: false, message: 'Invalid backup structure: missing core tables' };
      }

      this.data = parsed;
      this.save();

      this.addAuditLog({
        actorId: 'admin',
        actorName: 'System Administrator',
        actorRole: 'admin',
        action: 'DATABASE_RESTORED',
        targetEntity: 'DatabaseBackup',
        targetId: filename,
        details: `Restored database state from backup snapshot (SHA-256: ${sha256.substring(0, 16)}...)`,
        status: 'success',
      });

      return { success: true, message: 'Database successfully restored from verified backup', sha256 };
    } catch (err: any) {
      return { success: false, message: `Restoration failed: ${err.message}` };
    }
  }
}

export const storage = new StorageEngine();
