import React, { useState } from 'react';
import { Student, CampusConfig, Room, Bed } from '../types/index.ts';
import {
  UserPlus, Search, Filter, Trash2, Edit3, ArrowRightLeft,
  LogOut, ShieldAlert, CheckCircle2, AlertCircle, Building2,
  Mail, Phone, User, Users, Calendar, Sparkles, Upload
} from 'lucide-react';

interface StudentDirectoryProps {
  students: Student[];
  campus: CampusConfig;
  onRefreshData: () => void;
  userRole?: string;
}

export const StudentDirectory: React.FC<StudentDirectoryProps> = ({
  students,
  campus,
  onRefreshData,
  userRole = 'warden',
}) => {
  // Filtering & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [blockFilter, setBlockFilter] = useState('all');
  const [roomTypeFilter, setRoomTypeFilter] = useState<'all' | 'AC' | 'Non-AC'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'checked_out'>('all');

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Notifications / Feedback
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New Student Form State
  const [newStudentForm, setNewStudentForm] = useState({
    name: '',
    regNumber: '',
    email: '',
    phone: '',
    course: 'Computer Science & AI',
    year: 1,
    roomType: 'AC' as 'AC' | 'Non-AC',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    emergencyContact: '',
    autoAllocate: true,
    selectedRoomId: '',
    selectedBedId: '',
  });

  // Transfer Form State
  const [transferRoomId, setTransferRoomId] = useState('');
  const [transferBedId, setTransferBedId] = useState('');

  // Checkout Form State
  const [checkoutReason, setCheckoutReason] = useState('Semester completed / Course graduation');
  const [keysHandedOver, setKeysHandedOver] = useState(true);
  const [damageDeductions, setDamageDeductions] = useState(0);
  const [cautionDeposit, setCautionDeposit] = useState(10000);

  // Bulk Import State
  const [bulkCsvText, setBulkCsvText] = useState(
    'Name,RegNumber,Email,Phone,Course,Year,RoomType,GuardianName,GuardianPhone\n' +
    'Devika Sen,2026CS3101,devika.s@apex.edu,+91 98111 44556,Computer Science,2,AC,Amit Sen,+91 98111 88990\n' +
    'Rohan Nair,2026EE2104,rohan.n@apex.edu,+91 98222 33445,Electrical Engg,1,Non-AC,K. Nair,+91 98222 77889'
  );

  // Available rooms and beds for manual selection
  const availableRooms: Array<{ blockName: string; room: Room; bed: Bed }> = [];
  campus.blocks.forEach(b => {
    b.rooms.forEach(r => {
      r.beds.forEach(bed => {
        if (!bed.isOccupied) {
          availableRooms.push({ blockName: b.name, room: r, bed });
        }
      });
    });
  });

  // Filtered Students
  const filteredStudents = students.filter(s => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.regNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.roomNumber && s.roomNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      s.course.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesBlock = blockFilter === 'all' || s.blockName === blockFilter;
    const matchesRoomType = roomTypeFilter === 'all' || s.roomType === roomTypeFilter;
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;

    return matchesSearch && matchesBlock && matchesRoomType && matchesStatus;
  });

  const showFeedback = (type: 'success' | 'error', text: string) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage(null), 4000);
  };

  // 1. Add Student
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      let allocateBedPayload: { roomId: string; bedId: string } | undefined;

      if (newStudentForm.autoAllocate) {
        // Find best match or auto-suggest
        const candidate = availableRooms.find(ar =>
          newStudentForm.roomType === 'AC' ? ar.room.hasAC : !ar.room.hasAC
        ) || availableRooms[0];

        if (candidate) {
          allocateBedPayload = {
            roomId: candidate.room.id,
            bedId: candidate.bed.id,
          };
        }
      } else if (newStudentForm.selectedRoomId && newStudentForm.selectedBedId) {
        allocateBedPayload = {
          roomId: newStudentForm.selectedRoomId,
          bedId: newStudentForm.selectedBedId,
        };
      }

      const payload = {
        name: newStudentForm.name,
        regNumber: newStudentForm.regNumber,
        email: newStudentForm.email,
        phone: newStudentForm.phone,
        course: newStudentForm.course,
        year: Number(newStudentForm.year),
        roomType: newStudentForm.roomType,
        guardianName: newStudentForm.guardianName,
        guardianPhone: newStudentForm.guardianPhone,
        guardianEmail: newStudentForm.guardianEmail || newStudentForm.email,
        emergencyContact: newStudentForm.emergencyContact || newStudentForm.guardianPhone,
        checkInDate: new Date().toISOString().split('T')[0],
        status: 'active',
        dues: 0,
        allocateBed: allocateBedPayload,
      };

      const res = await fetch('/api/v1/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add student');
      }

      showFeedback('success', `Resident ${payload.name} (${payload.regNumber}) registered successfully.`);
      setIsAddModalOpen(false);
      onRefreshData();
      // Reset form
      setNewStudentForm({
        name: '',
        regNumber: '',
        email: '',
        phone: '',
        course: 'Computer Science & AI',
        year: 1,
        roomType: 'AC',
        guardianName: '',
        guardianPhone: '',
        guardianEmail: '',
        emergencyContact: '',
        autoAllocate: true,
        selectedRoomId: '',
        selectedBedId: '',
      });
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Edit Student
  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/students/${selectedStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedStudent),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update student');

      showFeedback('success', `Student details updated for ${selectedStudent.name}.`);
      setIsEditModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Transfer Room
  const handleTransferStudent = async () => {
    if (!selectedStudent || !transferRoomId || !transferBedId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/students/${selectedStudent.id}/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newRoomId: transferRoomId,
          newBedId: transferBedId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to transfer student');

      showFeedback('success', `Student ${selectedStudent.name} successfully transferred.`);
      setIsTransferModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Two-Step Checkout
  const handleCheckoutStudent = async () => {
    if (!selectedStudent) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/students/${selectedStudent.id}/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: checkoutReason,
          keysHandedOver,
          damageDeductions,
          cautionDepositAmount: cautionDeposit,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to checkout student');

      const refund = Math.max(0, cautionDeposit - damageDeductions);
      showFeedback(
        'success',
        `Resident ${selectedStudent.name} checked out. Bed vacated. Departure clearance refund: ₹${refund.toLocaleString()}.`
      );
      setIsCheckoutModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Delete Student (Permanent Removal)
  const handleDeleteStudent = async () => {
    if (!selectedStudent) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/students/${selectedStudent.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete student');

      showFeedback('success', `Student ${selectedStudent.name} permanently removed.`);
      setIsDeleteModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 6. Bulk Import Students
  const handleBulkImport = async () => {
    setIsSubmitting(true);
    try {
      const lines = bulkCsvText.trim().split('\n');
      if (lines.length < 2) throw new Error('Please provide a valid CSV with headers and at least 1 record');

      const parsedStudents: any[] = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 7) {
          parsedStudents.push({
            name: parts[0],
            regNumber: parts[1],
            email: parts[2],
            phone: parts[3],
            course: parts[4],
            year: parseInt(parts[5], 10) || 1,
            roomType: parts[6] === 'Non-AC' ? 'Non-AC' : 'AC',
            guardianName: parts[7] || 'Parent',
            guardianPhone: parts[8] || parts[3],
            guardianEmail: parts[2],
            emergencyContact: parts[3],
            checkInDate: new Date().toISOString().split('T')[0],
            status: 'active',
            dues: 0,
          });
        }
      }

      if (parsedStudents.length === 0) throw new Error('No valid student rows found in CSV');

      const res = await fetch('/api/v1/students/bulk-import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ students: parsedStudents }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to bulk import students');

      showFeedback('success', `Batch imported ${data.importedCount} students (${data.skippedDuplicates} duplicates skipped).`);
      setIsBulkModalOpen(false);
      onRefreshData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 transition-all ${
            actionMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {actionMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Header and Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">Student Resident Directory</h2>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {students.filter(s => s.status === 'active').length} Active Residents
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-slate-800 text-slate-400 border border-slate-700">
                {students.filter(s => s.status === 'checked_out').length} Checked Out
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Complete student lifecycle management: register new admissions, reallocate rooms, two-step checkout with bed vacating, and permanent removal.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Batch CSV Import
            </button>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-lg shadow-emerald-950/40"
            >
              <UserPlus className="w-4 h-4" />
              Register New Student
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-6 pt-5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by name, reg #, room, or course..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/50"
            />
          </div>

          <div>
            <select
              value={blockFilter}
              onChange={e => setBlockFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
            >
              <option value="all">All Blocks</option>
              {campus.blocks.map(b => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={roomTypeFilter}
              onChange={e => setRoomTypeFilter(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
            >
              <option value="all">All Room Types (AC & Non-AC)</option>
              <option value="AC">AC Rooms Only</option>
              <option value="Non-AC">Non-AC Rooms Only</option>
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500/50"
            >
              <option value="all">All Resident Statuses</option>
              <option value="active">Active Residents</option>
              <option value="checked_out">Checked Out / Alum</option>
            </select>
          </div>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 border-b border-slate-800 text-slate-400 font-mono">
              <tr>
                <th className="py-3 px-4">Resident</th>
                <th className="py-3 px-4">Reg # & Course</th>
                <th className="py-3 px-4">Room & Bed</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Dues Status</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-500">
                    No student records matching your search or filters.
                  </td>
                </tr>
              ) : (
                filteredStudents.map(student => (
                  <tr key={student.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{student.name}</div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Mail className="w-3 h-3 text-slate-500" />
                        <span>{student.email}</span>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-mono text-emerald-400 font-medium">{student.regNumber}</div>
                      <div className="text-[11px] text-slate-400">
                        {student.course} • Year {student.year}
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      {student.roomNumber ? (
                        <div>
                          <span className="text-white font-semibold">Room {student.roomNumber}</span>
                          <span className="text-slate-400 ml-1.5">(Bed {student.bedNumber || 'A'})</span>
                          <div className="text-[11px] text-slate-400 font-sans">{student.blockName}</div>
                        </div>
                      ) : (
                        <span className="text-amber-400/90 italic font-sans text-[11px]">Unallocated</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                          student.roomType === 'AC'
                            ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {student.roomType}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-mono">
                      {student.dues > 0 ? (
                        <span className="text-rose-400 font-medium">₹{student.dues.toLocaleString()} Due</span>
                      ) : (
                        <span className="text-emerald-400">₹0 (Cleared)</span>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                          student.status === 'active'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            student.status === 'active' ? 'bg-emerald-400' : 'bg-slate-500'
                          }`}
                        />
                        {student.status === 'active' ? 'Active' : 'Checked Out'}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* View Profile */}
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsDetailsModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors"
                          title="View Full Profile"
                        >
                          <User className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit Details */}
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded transition-colors"
                          title="Edit Details"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Transfer Bed */}
                        {student.status === 'active' && (
                          <button
                            onClick={() => {
                              setSelectedStudent(student);
                              setIsTransferModalOpen(true);
                            }}
                            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-cyan-400 rounded transition-colors"
                            title="Relocate / Transfer Bed"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Two-step Checkout */}
                        {student.status === 'active' && (
                          <button
                            onClick={() => {
                              setSelectedStudent(student);
                              setIsCheckoutModalOpen(true);
                            }}
                            className="p-1.5 hover:bg-amber-500/10 text-slate-400 hover:text-amber-400 rounded transition-colors"
                            title="Process Checkout & Vacate Bed"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {/* Delete / Permanent Remove */}
                        <button
                          onClick={() => {
                            setSelectedStudent(student);
                            setIsDeleteModalOpen(true);
                          }}
                          className="p-1.5 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded transition-colors"
                          title="Remove Student Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* MODAL 1: REGISTER NEW STUDENT                       */}
      {/* ---------------------------------------------------- */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Register New Student Resident</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Siddharth Varma"
                    value={newStudentForm.name}
                    onChange={e => setNewStudentForm({ ...newStudentForm, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Register Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2026CS4011"
                    value={newStudentForm.regNumber}
                    onChange={e => setNewStudentForm({ ...newStudentForm, regNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="siddharth.v@apex.edu"
                    value={newStudentForm.email}
                    onChange={e => setNewStudentForm({ ...newStudentForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={newStudentForm.phone}
                    onChange={e => setNewStudentForm({ ...newStudentForm, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Academic Course *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Computer Science & AI"
                    value={newStudentForm.course}
                    onChange={e => setNewStudentForm({ ...newStudentForm, course: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Academic Year</label>
                  <select
                    value={newStudentForm.year}
                    onChange={e => setNewStudentForm({ ...newStudentForm, year: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500/50"
                  >
                    <option value={1}>Year 1 (Freshman)</option>
                    <option value={2}>Year 2 (Sophomore)</option>
                    <option value={3}>Year 3 (Junior)</option>
                    <option value={4}>Year 4 (Senior)</option>
                  </select>
                </div>
              </div>

              {/* Guardian Info */}
              <div className="pt-3 border-t border-slate-800">
                <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block mb-2">
                  Guardian & Emergency Contact
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Guardian Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Varma"
                      value={newStudentForm.guardianName}
                      onChange={e => setNewStudentForm({ ...newStudentForm, guardianName: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Guardian Phone</label>
                    <input
                      type="tel"
                      placeholder="+91 98111 22334"
                      value={newStudentForm.guardianPhone}
                      onChange={e => setNewStudentForm({ ...newStudentForm, guardianPhone: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Emergency Contact</label>
                    <input
                      type="tel"
                      placeholder="+91 98111 99887"
                      value={newStudentForm.emergencyContact}
                      onChange={e => setNewStudentForm({ ...newStudentForm, emergencyContact: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500/50"
                    />
                  </div>
                </div>
              </div>

              {/* Room & Bed Allocation */}
              <div className="pt-3 border-t border-slate-800 space-y-3">
                <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider block">
                  Accommodation & Bed Assignment
                </span>

                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="radio"
                      name="roomTypePref"
                      checked={newStudentForm.roomType === 'AC'}
                      onChange={() => setNewStudentForm({ ...newStudentForm, roomType: 'AC' })}
                      className="text-emerald-500"
                    />
                    <span>AC Room (₹75,000 / term)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="radio"
                      name="roomTypePref"
                      checked={newStudentForm.roomType === 'Non-AC'}
                      onChange={() => setNewStudentForm({ ...newStudentForm, roomType: 'Non-AC' })}
                      className="text-emerald-500"
                    />
                    <span>Non-AC Room (₹59,000 / term)</span>
                  </label>
                </div>

                <div className="bg-slate-950 border border-slate-800 p-3 rounded-xl space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={newStudentForm.autoAllocate}
                      onChange={e => setNewStudentForm({ ...newStudentForm, autoAllocate: e.target.checked })}
                      className="rounded text-emerald-500"
                    />
                    <span className="font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      Intelligent Auto-Allocation (Assign optimal vacant bed automatically)
                    </span>
                  </label>

                  {!newStudentForm.autoAllocate && (
                    <div className="mt-2 pt-2 border-t border-slate-800">
                      <label className="block text-slate-400 mb-1">Select Specific Vacant Bed</label>
                      <select
                        value={`${newStudentForm.selectedRoomId}::${newStudentForm.selectedBedId}`}
                        onChange={e => {
                          const [roomId, bedId] = e.target.value.split('::');
                          setNewStudentForm({
                            ...newStudentForm,
                            selectedRoomId: roomId || '',
                            selectedBedId: bedId || '',
                          });
                        }}
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                      >
                        <option value="::">-- Choose from available beds --</option>
                        {availableRooms.map(({ blockName, room, bed }) => (
                          <option key={bed.id} value={`${room.id}::${bed.id}`}>
                            {blockName} • Room {room.roomNumber} (Bed {bed.bedNumber}) - {room.hasAC ? 'AC' : 'Non-AC'}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting ? 'Registering...' : 'Complete Registration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 2: TWO-STEP CHECKOUT (VACATES BED & CLEARS)   */}
      {/* ---------------------------------------------------- */}
      {isCheckoutModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <LogOut className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">Two-Step Checkout & Departure Clearance</h3>
              </div>
              <button
                onClick={() => setIsCheckoutModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-1">
                <div className="text-white font-semibold">{selectedStudent.name} ({selectedStudent.regNumber})</div>
                <div className="text-slate-400">
                  Currently in Room {selectedStudent.roomNumber || 'N/A'} ({selectedStudent.blockName || 'N/A'}), Bed {selectedStudent.bedNumber || 'A'}
                </div>
                <div className="text-slate-400 font-mono mt-1">
                  Outstanding Dues: <span className={selectedStudent.dues > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>₹{selectedStudent.dues.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Reason for Checkout</label>
                <input
                  type="text"
                  value={checkoutReason}
                  onChange={e => setCheckoutReason(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white"
                />
              </div>

              {/* Clearance & Caution Deposit */}
              <div className="space-y-3 pt-2 border-t border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={keysHandedOver}
                    onChange={e => setKeysHandedOver(e.target.checked)}
                    className="rounded text-emerald-500"
                  />
                  <span>Physical room keys handed over and room inspection completed</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">Caution Deposit Paid</label>
                    <input
                      type="number"
                      value={cautionDeposit}
                      onChange={e => setCautionDeposit(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">Damage Deductions (if any)</label>
                    <input
                      type="number"
                      value={damageDeductions}
                      onChange={e => setDamageDeductions(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                  <span className="text-slate-300">Net Refund Payable to Resident:</span>
                  <span className="font-mono text-emerald-400 font-bold text-sm">
                    ₹{Math.max(0, cautionDeposit - damageDeductions).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-300 text-[11px] leading-relaxed">
                Notice: Confirming will vacate Bed {selectedStudent.bedNumber || 'A'} in Room {selectedStudent.roomNumber}, update the 3D Digital Twin occupancy, mark student status as &quot;checked_out&quot;, and file a No-Dues Departure Clearance.
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCheckoutModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCheckoutStudent}
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-semibold flex items-center gap-1.5"
                >
                  {isSubmitting ? 'Processing...' : 'Confirm Checkout & Vacate Bed'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 3: TRANSFER ROOM / RELOCATE BED               */}
      {/* ---------------------------------------------------- */}
      {isTransferModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white">Relocate / Transfer Room</h3>
              </div>
              <button
                onClick={() => setIsTransferModalOpen(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-slate-400">Current Assignment:</span>
                <div className="font-semibold text-white mt-0.5">
                  {selectedStudent.name} • Room {selectedStudent.roomNumber || 'N/A'} ({selectedStudent.blockName || 'N/A'})
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Select Destination Room & Bed</label>
                <select
                  value={`${transferRoomId}::${transferBedId}`}
                  onChange={e => {
                    const [rId, bId] = e.target.value.split('::');
                    setTransferRoomId(rId || '');
                    setTransferBedId(bId || '');
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                >
                  <option value="::">-- Choose target vacant bed --</option>
                  {availableRooms.map(({ blockName, room, bed }) => (
                    <option key={bed.id} value={`${room.id}::${bed.id}`}>
                      {blockName} • Room {room.roomNumber} (Bed {bed.bedNumber}) - {room.hasAC ? 'AC' : 'Non-AC'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsTransferModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleTransferStudent}
                  disabled={isSubmitting || !transferRoomId || !transferBedId}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {isSubmitting ? 'Relocating...' : 'Transfer Bed'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 4: DELETE STUDENT CONFIRMATION                */}
      {/* ---------------------------------------------------- */}
      {isDeleteModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-rose-500/30 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <ShieldAlert className="w-6 h-6" />
              <h3 className="text-base font-bold text-white">Permanently Remove Student?</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete resident <span className="font-semibold text-white">{selectedStudent.name}</span> ({selectedStudent.regNumber})?
              If this resident currently occupies a bed, that bed will be immediately released. This action is irreversible and recorded in the audit logs.
            </p>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3 text-xs">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteStudent}
                disabled={isSubmitting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg font-semibold disabled:opacity-50"
              >
                {isSubmitting ? 'Removing...' : 'Confirm Permanent Deletion'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 5: FULL PROFILE VIEW                          */}
      {/* ---------------------------------------------------- */}
      {isDetailsModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Student Resident Dossier</h3>
              <button onClick={() => setIsDetailsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800">
                <div>
                  <span className="text-slate-400 text-[11px]">Full Name</span>
                  <div className="font-semibold text-white text-sm">{selectedStudent.name}</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Register Number</span>
                  <div className="font-mono text-emerald-400 text-sm">{selectedStudent.regNumber}</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Course & Year</span>
                  <div className="text-slate-200">{selectedStudent.course} (Year {selectedStudent.year})</div>
                </div>
                <div>
                  <span className="text-slate-400 text-[11px]">Resident Status</span>
                  <div className="text-slate-200 capitalize">{selectedStudent.status}</div>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Housing Details</span>
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <div>Block: <span className="text-white font-medium">{selectedStudent.blockName || 'Unallocated'}</span></div>
                  <div>Room #: <span className="text-white font-medium">{selectedStudent.roomNumber || 'N/A'}</span></div>
                  <div>Bed #: <span className="text-white font-medium">{selectedStudent.bedNumber || 'N/A'}</span></div>
                  <div>Room Type: <span className="text-white font-medium">{selectedStudent.roomType}</span></div>
                  <div>Check-In Date: <span className="text-white font-mono">{selectedStudent.checkInDate}</span></div>
                  <div>Gamification Points: <span className="text-amber-400 font-mono font-bold">{selectedStudent.gamificationPoints || 100} pts</span></div>
                </div>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Contact & Guardian</span>
                <div className="grid grid-cols-2 gap-2 text-slate-300">
                  <div>Email: <span className="text-white">{selectedStudent.email}</span></div>
                  <div>Phone: <span className="text-white font-mono">{selectedStudent.phone}</span></div>
                  <div>Guardian: <span className="text-white">{selectedStudent.guardianName || 'N/A'}</span></div>
                  <div>Guardian Tel: <span className="text-white font-mono">{selectedStudent.guardianPhone || 'N/A'}</span></div>
                  <div className="col-span-2">Emergency Tel: <span className="text-rose-400 font-mono">{selectedStudent.emergencyContact || 'N/A'}</span></div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setIsDetailsModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 6: BATCH CSV IMPORT                           */}
      {/* ---------------------------------------------------- */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Batch CSV Resident Import</h3>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <p className="text-slate-400 leading-relaxed">
              Paste CSV records below. Format: <code className="text-emerald-400">Name,RegNumber,Email,Phone,Course,Year,RoomType,GuardianName,GuardianPhone</code>. Duplicate registration numbers are automatically skipped.
            </p>

            <textarea
              rows={8}
              value={bulkCsvText}
              onChange={e => setBulkCsvText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-slate-200 font-mono text-[11px] focus:outline-none focus:border-emerald-500/50"
            />

            <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                disabled={isSubmitting}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold flex items-center gap-2"
              >
                {isSubmitting ? 'Importing...' : 'Execute Batch Import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
