import React, { useState } from 'react';
import { Student, FeeRecord, LaundryBooking, SharedExpense, LeaveRequest, Complaint } from '../../types/index.ts';
import { QrCode, CreditCard, Calendar, Clock, Split, Award, Wrench, Download, CheckCircle2, AlertCircle, Plus } from 'lucide-react';

interface StudentViewProps {
  currentStudent: Student;
  fees: FeeRecord[];
  laundryBookings: LaundryBooking[];
  sharedExpenses: SharedExpense[];
  leaves: LeaveRequest[];
  complaints: Complaint[];
  onRefreshData: () => void;
}

export const StudentView: React.FC<StudentViewProps> = ({
  currentStudent,
  fees,
  laundryBookings,
  sharedExpenses,
  leaves,
  complaints,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'id_card' | 'fees' | 'laundry' | 'leave' | 'expenses' | 'complaints' | 'badges'>('id_card');

  // Payment State
  const [payingFeeId, setPayingFeeId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState<number>(10000);
  const [payMethod, setPayMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [paymentSuccessReceipt, setPaymentSuccessReceipt] = useState<any | null>(null);

  // Laundry Booking State
  const [selectedMachine, setSelectedMachine] = useState('WASH-01');
  const [selectedSlotTime, setSelectedSlotTime] = useState('2026-10-11 10:00 - 11:00');

  // Leave Form State
  const [leaveType, setLeaveType] = useState<'home' | 'medical' | 'official'>('home');
  const [leaveStart, setLeaveStart] = useState('2026-10-20');
  const [leaveEnd, setLeaveEnd] = useState('2026-10-24');
  const [leaveDest, setLeaveDest] = useState('New Delhi');
  const [leaveReason, setLeaveReason] = useState('Family function ceremony');

  // Complaint Form State
  const [complaintCategory, setComplaintCategory] = useState<'hvac_ac' | 'plumbing' | 'electrical' | 'cleanliness'>('hvac_ac');
  const [complaintTitle, setComplaintTitle] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');

  // Shared Expense State
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<number>(800);

  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const studentFee = fees.find(f => f.studentId === currentStudent.id) || fees[0];

  // Process Online Payment
  const handleExecutePayment = async () => {
    if (!studentFee) return;
    setErrorMsg(null);
    const idempKey = `idemp_${currentStudent.id}_${Date.now()}`;

    try {
      const res = await fetch('/api/v1/payments/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          feeId: studentFee.id,
          studentId: currentStudent.id,
          amount: payAmount,
          paymentMethod: payMethod,
          idempotencyKey: idempKey,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment failed');

      setPaymentSuccessReceipt(data.transaction);
      setPayingFeeId(null);
      setNotificationMsg(`Payment of ₹${payAmount} processed. Receipt: ${data.transaction.receiptNumber}`);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Book Laundry Slot (Feature 6)
  const handleBookLaundry = async () => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/laundry/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          machineId: selectedMachine,
          machineName: selectedMachine === 'WASH-01' ? 'Front Load Washer #1' : 'Front Load Washer #2',
          slotTime: selectedSlotTime,
          studentId: currentStudent.id,
          studentName: currentStudent.name,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Booking failed');

      setNotificationMsg(`Laundry machine slot reserved: ${selectedSlotTime}`);
      setTimeout(() => setNotificationMsg(null), 3000);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Submit Leave Request
  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/leaves/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: currentStudent.id,
          studentName: currentStudent.name,
          roomNumber: currentStudent.roomNumber || '1101',
          blockName: currentStudent.blockName || 'Aryabhata Hall',
          leaveType,
          startDate: leaveStart,
          endDate: leaveEnd,
          destination: leaveDest,
          reason: leaveReason,
          guardianConsent: true,
        }),
      });

      if (!res.ok) throw new Error('Failed to submit leave');
      setNotificationMsg('Leave application submitted to Warden for review');
      setTimeout(() => setNotificationMsg(null), 3000);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Submit Complaint
  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintTitle.trim()) return;
    setErrorMsg(null);
    try {
      const res = await fetch('/api/v1/complaints/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId: currentStudent.id,
          studentName: currentStudent.name,
          roomNumber: currentStudent.roomNumber || '1101',
          blockName: currentStudent.blockName || 'Aryabhata Hall',
          category: complaintCategory,
          priority: 'medium',
          title: complaintTitle,
          description: complaintDesc,
          status: 'lodged',
        }),
      });

      if (!res.ok) throw new Error('Failed to submit complaint');
      setComplaintTitle('');
      setComplaintDesc('');
      setNotificationMsg('Maintenance request lodged in maintenance queue');
      setTimeout(() => setNotificationMsg(null), 3000);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // Add Shared Flatmate Expense (Feature 8)
  const handleAddSharedExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseTitle.trim()) return;
    setErrorMsg(null);
    try {
      const half = expenseAmount / 2;
      const res = await fetch('/api/v1/expenses/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          groupId: `room-${currentStudent.roomNumber || '1101'}-expenses`,
          roomNumber: currentStudent.roomNumber || '1101',
          title: expenseTitle,
          amount: expenseAmount,
          paidByStudentId: currentStudent.id,
          paidByStudentName: currentStudent.name,
          participants: [
            { studentId: currentStudent.id, studentName: currentStudent.name, shareAmount: half, isSettled: true },
            { studentId: 'stu-102', studentName: 'Roommate (Priya/Flatmate)', shareAmount: half, isSettled: false },
          ],
        }),
      });

      if (!res.ok) throw new Error('Failed to create shared expense');
      setExpenseTitle('');
      setNotificationMsg('Shared expense logged in room split ledger');
      setTimeout(() => setNotificationMsg(null), 3000);
      onRefreshData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Student Profile Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold text-white">{currentStudent.name}</h2>
            <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-xs">
              {currentStudent.regNumber}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            {currentStudent.course} · Year {currentStudent.year} · Allocated: <span className="text-white font-medium">{currentStudent.blockName} - Room {currentStudent.roomNumber} (Bed {currentStudent.bedNumber})</span>
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="text-right">
            <span className="text-slate-500 block text-[11px]">Karma / Eco Points:</span>
            <span className="text-emerald-400 font-bold text-sm">★ {currentStudent.gamificationPoints} pts</span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block text-[11px]">Fee Balance:</span>
            <span className={`font-bold text-sm ${currentStudent.dues > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              ₹{currentStudent.dues.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {notificationMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notificationMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Tabs bar */}
      <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2 overflow-x-auto text-xs">
        <button
          onClick={() => setActiveTab('id_card')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'id_card' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          Digital Hostel ID
        </button>
        <button
          onClick={() => setActiveTab('fees')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'fees' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          Fees & Payment
        </button>
        <button
          onClick={() => setActiveTab('laundry')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'laundry' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Laundry Booking
        </button>
        <button
          onClick={() => setActiveTab('leave')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'leave' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          Leave Application
        </button>
        <button
          onClick={() => setActiveTab('expenses')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'expenses' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Split className="w-3.5 h-3.5" />
          Shared Flatmate Expenses
        </button>
        <button
          onClick={() => setActiveTab('complaints')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'complaints' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          Maintenance Request
        </button>
        <button
          onClick={() => setActiveTab('badges')}
          className={`px-3 py-1.5 font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
            activeTab === 'badges' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Gamification Badges
        </button>
      </div>

      {/* 1. Feature 7: Digital Hostel ID Card */}
      {activeTab === 'id_card' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col items-center">
          <div className="max-w-sm w-full bg-gradient-to-br from-slate-900 to-slate-950 border border-emerald-500/30 rounded-2xl p-6 shadow-2xl relative overflow-hidden space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Apex University</span>
                <span className="text-xs font-semibold text-white">Digital Resident Gate Pass</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono">
                ACTIVE
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-400 text-xl font-bold">
                {currentStudent.name.charAt(0)}
              </div>
              <div className="text-xs space-y-0.5">
                <div className="font-bold text-white text-sm">{currentStudent.name}</div>
                <div className="font-mono text-emerald-400 text-[11px]">{currentStudent.regNumber}</div>
                <div className="text-slate-400 text-[11px]">{currentStudent.blockName}</div>
                <div className="text-slate-300 font-semibold text-[11px]">Room {currentStudent.roomNumber} (Bed {currentStudent.bedNumber})</div>
              </div>
            </div>

            {/* Dynamic Simulated QR SVG */}
            <div className="p-4 bg-white rounded-xl flex flex-col items-center justify-center space-y-1">
              <svg width="140" height="140" viewBox="0 0 100 100" className="w-36 h-36">
                <rect width="100" height="100" fill="#ffffff" />
                <rect x="10" y="10" width="25" height="25" fill="#0f172a" />
                <rect x="15" y="15" width="15" height="15" fill="#ffffff" />
                <rect x="18" y="18" width="9" height="9" fill="#0f172a" />

                <rect x="65" y="10" width="25" height="25" fill="#0f172a" />
                <rect x="70" y="15" width="15" height="15" fill="#ffffff" />
                <rect x="73" y="18" width="9" height="9" fill="#0f172a" />

                <rect x="10" y="65" width="25" height="25" fill="#0f172a" />
                <rect x="15" y="70" width="15" height="15" fill="#ffffff" />
                <rect x="18" y="73" width="9" height="9" fill="#0f172a" />

                {/* Data dots */}
                <rect x="45" y="20" width="6" height="6" fill="#0f172a" />
                <rect x="55" y="25" width="6" height="6" fill="#0f172a" />
                <rect x="42" y="42" width="16" height="16" fill="#059669" />
                <rect x="65" y="55" width="8" height="8" fill="#0f172a" />
                <rect x="45" y="70" width="6" height="6" fill="#0f172a" />
                <rect x="75" y="75" width="12" height="12" fill="#0f172a" />
              </svg>
              <span className="text-[9px] font-mono text-slate-600 tracking-widest uppercase">
                SEC-QR: {currentStudent.regNumber}-PASS
              </span>
            </div>

            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800">
              <span>Valid Thru: June 2027</span>
              <span>Gate Terminal Verified</span>
            </div>
          </div>
        </div>
      )}

      {/* 2. Fees & Payment Portal */}
      {activeTab === 'fees' && studentFee && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">{studentFee.academicTerm}</h3>
              <p className="text-xs text-slate-400">Due Date: <span className="font-mono text-white">{studentFee.dueDate}</span></p>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Status:</span>
              <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                studentFee.status === 'paid' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
              }`}>
                {studentFee.status}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-950 rounded-lg text-xs">
            <div>
              <span className="text-slate-500 block">Room Base Rent:</span>
              <span className="text-white font-mono font-semibold">₹{studentFee.baseRent.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Mess Charges:</span>
              <span className="text-white font-mono font-semibold">₹{studentFee.messFee.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-500 block">AC Utility Surcharge:</span>
              <span className="text-cyan-400 font-mono font-semibold">₹{studentFee.utilityFee.toLocaleString()}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Total Semester Fee:</span>
              <span className="text-emerald-400 font-mono font-bold text-sm">₹{studentFee.totalAmount.toLocaleString()}</span>
            </div>
          </div>

          {studentFee.dueAmount > 0 && (
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-4">
              <span className="text-xs font-bold text-white block">Make Online Payment</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Amount to Pay (INR):</label>
                  <input
                    type="number"
                    value={payAmount}
                    onChange={(e) => setPayAmount(parseInt(e.target.value, 10) || 0)}
                    max={studentFee.dueAmount}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Payment Method:</label>
                  <select
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-white"
                  >
                    <option value="upi">UPI (Instant QR / VPA)</option>
                    <option value="card">Credit / Debit Card</option>
                    <option value="netbanking">Net Banking</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={handleExecutePayment}
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs transition-colors"
                  >
                    Pay ₹{payAmount.toLocaleString()} Securely
                  </button>
                </div>
              </div>
            </div>
          )}

          {paymentSuccessReceipt && (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-2 text-xs">
              <div className="flex items-center justify-between text-emerald-400 font-bold">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Official Settlement Receipt Generated
                </span>
                <span className="font-mono">{paymentSuccessReceipt.receiptNumber}</span>
              </div>
              <p className="text-slate-300">
                Settled amount: <span className="font-mono font-bold text-white">₹{paymentSuccessReceipt.amount}</span> via {paymentSuccessReceipt.paymentMethod.toUpperCase()} (TX: {paymentSuccessReceipt.id}).
              </p>
              <button
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-medium flex items-center gap-1.5 transition-colors mt-2"
              >
                <Download className="w-3.5 h-3.5" />
                Print / Download PDF Receipt
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. Feature 6: Laundry & Facility Booking */}
      {activeTab === 'laundry' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-400" />
              Laundry & Common Machine Booking (Feature 6)
            </h3>
            <p className="text-xs text-slate-400">
              Reserve automated washing machine slots with concurrency double-booking locks.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Select Machine:</label>
              <select
                value={selectedMachine}
                onChange={(e) => setSelectedMachine(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
              >
                <option value="WASH-01">Front Load Washer #1 (Aryabhata B1)</option>
                <option value="WASH-02">Front Load Washer #2 (Aryabhata B1)</option>
                <option value="DRY-01">Heavy Duty Dryer #1</option>
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Select Available Time Slot:</label>
              <select
                value={selectedSlotTime}
                onChange={(e) => setSelectedSlotTime(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white font-mono"
              >
                <option value="2026-10-11 10:00 - 11:00">Tomorrow 10:00 - 11:00</option>
                <option value="2026-10-11 11:00 - 12:00">Tomorrow 11:00 - 12:00</option>
                <option value="2026-10-11 14:00 - 15:00">Tomorrow 14:00 - 15:00</option>
                <option value="2026-10-11 16:00 - 17:00">Tomorrow 16:00 - 17:00</option>
                <option value="2026-10-11 19:00 - 20:00">Tomorrow 19:00 - 20:00</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleBookLaundry}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs transition-colors"
              >
                Reserve Slot Now
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-800">
            <span className="text-xs font-semibold text-slate-300 block">Existing Active Reservations:</span>
            {laundryBookings.map((b) => (
              <div
                key={b.id}
                className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-semibold text-white block">{b.machineName}</span>
                  <span className="font-mono text-slate-400">{b.slotTime}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-300 block">{b.studentName}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-mono">
                    {b.status.toUpperCase()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Leave Application */}
      {activeTab === 'leave' && (
        <form onSubmit={handleSubmitLeave} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white">Apply for Outstation / Vacation Leave</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">Leave Type</label>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
              >
                <option value="home">Home Visit</option>
                <option value="medical">Medical Emergency</option>
                <option value="official">Academic / Conference</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Destination City & Address</label>
              <input
                type="text"
                value={leaveDest}
                onChange={(e) => setLeaveDest(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Departure Date</label>
              <input
                type="date"
                value={leaveStart}
                onChange={(e) => setLeaveStart(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white font-mono"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Expected Return Date</label>
              <input
                type="date"
                value={leaveEnd}
                onChange={(e) => setLeaveEnd(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white font-mono"
                required
              />
            </div>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Detailed Reason</label>
            <textarea
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              rows={2}
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
              required
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg transition-colors"
          >
            Submit Leave Request
          </button>
        </form>
      )}

      {/* 5. Feature 8: Shared Flatmate Expenses */}
      {activeTab === 'expenses' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Split className="w-4 h-4 text-emerald-400" />
              Shared Room Expense Manager (Feature 8)
            </h3>
            <p className="text-xs text-slate-400">
              Split group utilities, groceries, and room maintenance separately from official hostel dues.
            </p>
          </div>

          <form onSubmit={handleAddSharedExpense} className="p-4 bg-slate-950 border border-slate-800 rounded-lg grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-slate-400 block mb-1">Expense Title:</label>
              <input
                type="text"
                placeholder="e.g. WiFi router / Cleaning supplies"
                value={expenseTitle}
                onChange={(e) => setExpenseTitle(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-white"
                required
              />
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Total Bill Amount (INR):</label>
              <input
                type="number"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(parseInt(e.target.value, 10) || 0)}
                className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-white font-mono"
                required
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded text-xs transition-colors"
              >
                Split 50/50 With Flatmate
              </button>
            </div>
          </form>

          <div className="space-y-3 pt-2">
            <span className="text-xs font-semibold text-slate-300 block">Room Expense Ledger:</span>
            {sharedExpenses.map((exp) => (
              <div
                key={exp.id}
                className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-semibold text-white block">{exp.title}</span>
                  <span className="text-slate-400 text-[11px]">Paid by: {exp.paidByStudentName}</span>
                </div>
                <div className="text-right">
                  <span className="font-mono text-emerald-400 font-bold text-sm block">₹{exp.amount}</span>
                  <span className="text-[10px] text-slate-500">Split among {exp.participants.length} residents</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Maintenance Complaint */}
      {activeTab === 'complaints' && (
        <form onSubmit={handleSubmitComplaint} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4 text-xs">
          <h3 className="text-sm font-bold text-white">Lodge Room Maintenance Complaint</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 block mb-1">Category</label>
              <select
                value={complaintCategory}
                onChange={(e) => setComplaintCategory(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
              >
                <option value="hvac_ac">Air Conditioning / HVAC</option>
                <option value="plumbing">Plumbing & Water Supply</option>
                <option value="electrical">Electrical & Lighting</option>
                <option value="cleanliness">Room Deep Cleaning</option>
              </select>
            </div>
            <div>
              <label className="text-slate-400 block mb-1">Issue Summary</label>
              <input
                type="text"
                placeholder="e.g. AC cooling coils not activating"
                value={complaintTitle}
                onChange={(e) => setComplaintTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
                required
              />
            </div>
          </div>
          <div>
            <label className="text-slate-400 block mb-1">Detailed Description</label>
            <textarea
              placeholder="Describe what happened and when you are in the room..."
              value={complaintDesc}
              onChange={(e) => setComplaintDesc(e.target.value)}
              rows={2}
              className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg transition-colors"
          >
            Lodge Maintenance Ticket
          </button>
        </form>
      )}

      {/* 7. Feature 4: Hostel Gamification Badges */}
      {activeTab === 'badges' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" />
              Hostel Gamification & Resident Achievements (Feature 4)
            </h3>
            <span className="font-mono text-emerald-400 font-bold text-xs">
              Score: {currentStudent.gamificationPoints} Points
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
              <span className="text-xl block">🌱</span>
              <span className="font-bold text-white block">Eco AC Champion</span>
              <p className="text-slate-400 text-[11px]">Kept AC thermostat above 24°C and turned off lights during daylight hours.</p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
              <span className="text-xl block">⭐</span>
              <span className="font-bold text-white block">Cleanliness Star</span>
              <p className="text-slate-400 text-[11px]">Room inspected 3 times with health score exceeding 85/100.</p>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
              <span className="text-xl block">⚡</span>
              <span className="font-bold text-white block">Prompt Payer</span>
              <p className="text-slate-400 text-[11px]">Cleared semester fee dues ahead of deadline.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
