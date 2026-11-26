import React, { useState, useEffect } from 'react';
import {
  CampusConfig, UserRole, Student, Allocation, FeeRecord, PaymentTransaction,
  LeaveRequest, AttendanceRecord, Complaint, QRAsset, VisitorPass, LaundryBooking,
  LostFoundItem, AuditLog, Notification, Room, Block, FacultyResident, GuestBooking, DepartureClearance
} from './types/index.ts';

import { Navbar } from './components/Navbar.tsx';
import { DigitalTwin3D } from './components/DigitalTwin3D.tsx';
import { CampusBuilder } from './components/CampusBuilder.tsx';
import { CopilotDrawer } from './components/CopilotDrawer.tsx';
import { RoomModal } from './components/RoomModal.tsx';
import { NotificationCenter } from './components/NotificationCenter.tsx';
import { EmergencyModal } from './components/EmergencyModal.tsx';

import { AdminView } from './components/views/AdminView.tsx';
import { WardenView } from './components/views/WardenView.tsx';
import { StudentView } from './components/views/StudentView.tsx';
import { AccountsView } from './components/views/AccountsView.tsx';
import { MaintenanceView } from './components/views/MaintenanceView.tsx';
import { SecurityView } from './components/views/SecurityView.tsx';
import { AcceptanceTestView } from './components/views/AcceptanceTestView.tsx';

export default function App() {
  const [campus, setCampus] = useState<CampusConfig | null>(null);
  const [currentRole, setCurrentRole] = useState<UserRole>('student');
  const [activeTab, setActiveTab] = useState<string>('3d_twin');

  // Core Data Collections
  const [students, setStudents] = useState<Student[]>([]);
  const [allocations, setAllocations] = useState<Allocation[]>([]);
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [assets, setAssets] = useState<QRAsset[]>([]);
  const [visitorPasses, setVisitorPasses] = useState<VisitorPass[]>([]);
  const [laundryBookings, setLaundryBookings] = useState<LaundryBooking[]>([]);
  const [lostFound, setLostFound] = useState<LostFoundItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [sharedExpenses, setSharedExpenses] = useState<any[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyResident[]>([]);
  const [guestBookings, setGuestBookings] = useState<GuestBooking[]>([]);
  const [clearances, setClearances] = useState<DepartureClearance[]>([]);

  // Modals & Drawers
  const [inspectRoom, setInspectRoom] = useState<{ room: Room; block: Block } | null>(null);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isNotifsOpen, setIsNotifsOpen] = useState(false);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);

  // Load All Data from Server
  const fetchAllData = async () => {
    try {
      const [
        campusRes, studentsRes, allocationsRes, feesRes, paymentsRes,
        leavesRes, attendanceRes, complaintsRes, assetsRes, passesRes,
        laundryRes, lostRes, auditRes, notifsRes, waitlistRes, expensesRes,
        facultyRes, guestsRes, clearancesRes,
      ] = await Promise.all([
        fetch('/api/v1/campus/structure'),
        fetch('/api/v1/students'),
        fetch('/api/v1/allocations'),
        fetch('/api/v1/fees'),
        fetch('/api/v1/payments'),
        fetch('/api/v1/leaves'),
        fetch('/api/v1/attendance'),
        fetch('/api/v1/complaints'),
        fetch('/api/v1/assets'),
        fetch('/api/v1/passes'),
        fetch('/api/v1/laundry/slots'),
        fetch('/api/v1/lost-found'),
        fetch('/api/v1/system/audit-logs'),
        fetch('/api/v1/notifications'),
        fetch('/api/v1/waitlist'),
        fetch('/api/v1/expenses'),
        fetch('/api/v1/faculty'),
        fetch('/api/v1/guests'),
        fetch('/api/v1/clearances'),
      ]);

      if (campusRes.ok) setCampus(await campusRes.json());
      if (studentsRes.ok) setStudents(await studentsRes.json());
      if (allocationsRes.ok) setAllocations(await allocationsRes.json());
      if (feesRes.ok) setFees(await feesRes.json());
      if (paymentsRes.ok) setPayments(await paymentsRes.json());
      if (leavesRes.ok) setLeaves(await leavesRes.json());
      if (attendanceRes.ok) setAttendance(await attendanceRes.json());
      if (complaintsRes.ok) setComplaints(await complaintsRes.json());
      if (assetsRes.ok) setAssets(await assetsRes.json());
      if (passesRes.ok) setVisitorPasses(await passesRes.json());
      if (laundryRes.ok) setLaundryBookings(await laundryRes.json());
      if (lostRes.ok) setLostFound(await lostRes.json());
      if (auditRes.ok) setAuditLogs(await auditRes.json());
      if (notifsRes.ok) setNotifications(await notifsRes.json());
      if (waitlistRes.ok) setWaitlist(await waitlistRes.json());
      if (expensesRes.ok) setSharedExpenses(await expensesRes.json());
      if (facultyRes.ok) setFacultyList(await facultyRes.json());
      if (guestsRes.ok) setGuestBookings(await guestsRes.json());
      if (clearancesRes.ok) setClearances(await clearancesRes.json());
    } catch (err) {
      console.error('Error fetching campus data:', err);
    }
  };

  useEffect(() => {
    fetchAllData();

    // Connect to Server-Sent Events (SSE) for Real-Time Notifications
    const eventSource = new EventSource('/api/v1/notifications/stream');
    eventSource.onmessage = (event) => {
      try {
        const notif = JSON.parse(event.data);
        if (notif.title) {
          setNotifications((prev) => [notif, ...prev]);
        }
      } catch (err) {
        // Connected heartbeat
      }
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const handleSwitchRole = async (newRole: UserRole) => {
    setCurrentRole(newRole);
    try {
      await fetch('/api/v1/auth/switch-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      fetchAllData();
    } catch (err) {
      console.error('Error switching role:', err);
    }
  };

  const handleAllocateBed = async (roomId: string, bedId: string, studentId: string) => {
    try {
      const res = await fetch('/api/v1/allocations/allocate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, roomId, bedId }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Failed to allocate bed');
        return;
      }
      setInspectRoom(null);
      fetchAllData();
    } catch (err: any) {
      alert(`Allocation failed: ${err.message}`);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      await fetch(`/api/v1/notifications/${id}/read`, { method: 'POST' });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleBroadcastEmergency = async (data: any) => {
    try {
      await fetch('/api/v1/emergency/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      fetchAllData();
    } catch (err) {
      console.error('Failed to broadcast SOS:', err);
    }
  };

  if (!campus) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-300">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
          <span className="text-sm font-medium">Booting Apex Smart Hostel Engine & Relational Store...</span>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const currentStudent = students.find(s => s.id === 'stu-101') || students[0];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-300">
      {/* Universal Top Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentRole={currentRole}
        onSwitchRole={handleSwitchRole}
        unreadNotifsCount={unreadCount}
        onOpenNotifications={() => setIsNotifsOpen(true)}
        onOpenCopilot={() => setIsCopilotOpen(true)}
        onOpenEmergency={() => setIsEmergencyOpen(true)}
        institutionName={campus.institutionName}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Tab 1: 3D Digital Twin View */}
        {activeTab === '3d_twin' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-white tracking-tight">
                  3D Hostel Digital Twin View
                </h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Interactive procedural Three.js spatial view of {campus.blocks.map(b => b.name).join(', ')}. Click any room to inspect occupancy, health score, and resident beds.
                </p>
              </div>
            </div>

            <DigitalTwin3D
              campus={campus}
              onSelectRoom={(room, block) => setInspectRoom({ room, block })}
              onUpdateCampus={(updated) => setCampus(updated)}
            />
          </div>
        )}

        {/* Tab 2: Campus Builder & VLM Blueprint Ingestion */}
        {activeTab === 'campus_builder' && (
          <CampusBuilder
            campus={campus}
            onUpdateCampus={(newConfig) => {
              setCampus(newConfig);
              fetchAllData();
            }}
          />
        )}

        {/* Tab 3: Dedicated Role Operations Dashboard */}
        {activeTab === 'role_dashboard' && (
          <>
            {currentRole === 'admin' && (
              <AdminView
                campus={campus}
                students={students}
                fees={fees}
                complaints={complaints}
                auditLogs={auditLogs}
                onRefreshData={fetchAllData}
                facultyList={facultyList}
                guestBookings={guestBookings}
                clearances={clearances}
              />
            )}

            {currentRole === 'warden' && (
              <WardenView
                campus={campus}
                students={students}
                leaves={leaves}
                attendance={attendance}
                waitlist={waitlist}
                allocations={allocations}
                onRefreshData={fetchAllData}
                onOpenEmergency={() => setIsEmergencyOpen(true)}
                facultyList={facultyList}
                guestBookings={guestBookings}
                clearances={clearances}
              />
            )}

            {currentRole === 'student' && currentStudent && (
              <StudentView
                currentStudent={currentStudent}
                fees={fees}
                laundryBookings={laundryBookings}
                sharedExpenses={sharedExpenses}
                leaves={leaves}
                complaints={complaints}
                onRefreshData={fetchAllData}
              />
            )}

            {currentRole === 'accounts' && (
              <AccountsView
                fees={fees}
                payments={payments}
              />
            )}

            {currentRole === 'maintenance' && (
              <MaintenanceView
                complaints={complaints}
                assets={assets}
                onRefreshData={fetchAllData}
              />
            )}

            {currentRole === 'security' && (
              <SecurityView
                visitorPasses={visitorPasses}
                attendance={attendance}
                onRefreshData={fetchAllData}
              />
            )}
          </>
        )}

        {/* Tab 4: Final Acceptance Tests & AI Data Provenance */}
        {activeTab === 'acceptance_tests' && (
          <AcceptanceTestView />
        )}
      </main>

      {/* Floating Room Inspection Modal */}
      {inspectRoom && (
        <RoomModal
          room={inspectRoom.room}
          block={inspectRoom.block}
          onClose={() => setInspectRoom(null)}
          onAllocateBed={handleAllocateBed}
          availableStudents={students.filter(s => !s.roomNumber || s.status !== 'active')}
          userRole={currentRole}
        />
      )}

      {/* Persistent AI Copilot Drawer */}
      <CopilotDrawer
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        userRole={currentRole}
      />

      {/* Real-Time Notifications Hub */}
      <NotificationCenter
        isOpen={isNotifsOpen}
        onClose={() => setIsNotifsOpen(false)}
        notifications={notifications}
        onMarkRead={handleMarkNotificationRead}
      />

      {/* Emergency Evacuation & SOS Modal */}
      <EmergencyModal
        isOpen={isEmergencyOpen}
        onClose={() => setIsEmergencyOpen(false)}
        onBroadcast={handleBroadcastEmergency}
        blockNames={campus.blocks.map(b => b.name)}
      />

      {/* Universal Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 py-4 px-6 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto w-full">
        <div>
          Apex Smart Hostel Management System · Production-Grade Campus ERP
        </div>
        <div className="flex items-center gap-3">
          <span>Relational File DB: Persistent</span>
          <span>·</span>
          <span>Gemini 3.8 Flash Vision VLM: Active</span>
          <span>·</span>
          <span>Port 3000</span>
        </div>
      </footer>
    </div>
  );
}
