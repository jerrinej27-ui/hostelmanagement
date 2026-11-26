import React from 'react';
import { Room, Block, Student } from '../types/index.ts';
import { X, Wind, Bath, HeartPulse, User, Bed as BedIcon, CheckCircle2, AlertTriangle } from 'lucide-react';

interface RoomModalProps {
  room: Room | null;
  block: Block | null;
  onClose: () => void;
  onAllocateBed: (roomId: string, bedId: string, studentId: string) => void;
  availableStudents: Student[];
  userRole: string;
}

export const RoomModal: React.FC<RoomModalProps> = ({
  room,
  block,
  onClose,
  onAllocateBed,
  availableStudents,
  userRole,
}) => {
  if (!room || !block) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-xl w-full p-6 shadow-2xl space-y-5 text-xs text-slate-300 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">Room {room.roomNumber}</h3>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${room.hasAC ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'}`}>
                {room.hasAC ? 'AC Room' : 'Non-AC'}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                room.status === 'available' ? 'bg-emerald-500/20 text-emerald-400' :
                room.status === 'full' ? 'bg-slate-800 text-slate-400' : 'bg-rose-500/20 text-rose-400'
              }`}>
                {room.status.toUpperCase()}
              </span>
            </div>
            <p className="text-slate-400 text-[11px] mt-0.5">
              {block.name} · Floor {room.floor}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Smart Room Health Score Section (Innovative Feature 3) */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <HeartPulse className="w-4 h-4 text-emerald-400" />
              Smart Room Health Score
            </span>
            <span className={`font-mono font-bold text-sm tabular-nums ${
              room.healthScore >= 80 ? 'text-emerald-400' : room.healthScore >= 60 ? 'text-amber-400' : 'text-rose-400'
            }`}>
              {room.healthScore} / 100
            </span>
          </div>
          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                room.healthScore >= 80 ? 'bg-emerald-500' : room.healthScore >= 60 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${room.healthScore}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400 pt-1">
            <div>
              <span className="block text-slate-500">HVAC/Cooling:</span>
              <span className="text-slate-200">{room.hasAC ? 'Filter Nominal' : 'N/A (Natural Air)'}</span>
            </div>
            <div>
              <span className="block text-slate-500">Plumbing/Taps:</span>
              <span className="text-slate-200">{room.hasAttachedRestroom ? 'Pressure Good' : 'Common Core'}</span>
            </div>
            <div>
              <span className="block text-slate-500">Electrical:</span>
              <span className="text-slate-200">230V Balanced</span>
            </div>
          </div>
        </div>

        {/* Room Specifications */}
        <div className="grid grid-cols-2 gap-3 text-[11px]">
          <div className="p-3 bg-slate-950 rounded border border-slate-800 flex items-center gap-2">
            <Wind className="w-4 h-4 text-cyan-400" />
            <div>
              <span className="text-slate-500 block">Climate Tier</span>
              <span className="text-white font-medium">{room.hasAC ? 'Split Air Conditioned' : 'Natural Ventilation'}</span>
            </div>
          </div>
          <div className="p-3 bg-slate-950 rounded border border-slate-800 flex items-center gap-2">
            <Bath className="w-4 h-4 text-indigo-400" />
            <div>
              <span className="text-slate-500 block">Washroom</span>
              <span className="text-white font-medium">{room.hasAttachedRestroom ? 'Attached Restroom' : 'Common Floor Facility'}</span>
            </div>
          </div>
        </div>

        {/* Beds Roster & Allocation */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <BedIcon className="w-4 h-4 text-emerald-400" />
              Bed Allocations ({room.beds.filter(b => b.isOccupied).length} / {room.capacity} Occupied)
            </span>
          </div>

          <div className="space-y-2">
            {room.beds.map((bed) => (
              <div
                key={bed.id}
                className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded flex items-center justify-center font-bold ${
                    bed.isOccupied ? 'bg-slate-800 text-slate-400' : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {bed.bedNumber}
                  </div>
                  <div>
                    {bed.isOccupied ? (
                      <div>
                        <span className="text-white font-medium block">{bed.studentName || 'Resident Occupied'}</span>
                        <span className="text-[10px] text-slate-500">ID: {bed.studentId || 'Occupied'}</span>
                      </div>
                    ) : (
                      <span className="text-emerald-400 font-medium">Bed Vacant & Available</span>
                    )}
                  </div>
                </div>

                {/* Warden/Admin Allocation Action */}
                {!bed.isOccupied && (userRole === 'warden' || userRole === 'admin') && (
                  <div className="flex items-center gap-2">
                    <select
                      id={`sel-${bed.id}`}
                      className="bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                      defaultValue=""
                    >
                      <option value="" disabled>Assign Student...</option>
                      {availableStudents.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.regNumber})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        const sel = document.getElementById(`sel-${bed.id}`) as HTMLSelectElement;
                        if (sel && sel.value) {
                          onAllocateBed(room.id, bed.id, sel.value);
                        }
                      }}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-medium transition-colors"
                    >
                      Allocate
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium transition-colors"
          >
            Close Inspection
          </button>
        </div>
      </div>
    </div>
  );
};
