import React, { useState } from 'react';
import { Complaint, QRAsset } from '../../types/index.ts';
import { Wrench, CheckCircle2, Clock, AlertTriangle, QrCode, Filter, Plus } from 'lucide-react';

interface MaintenanceViewProps {
  complaints: Complaint[];
  assets: QRAsset[];
  onRefreshData: () => void;
}

export const MaintenanceView: React.FC<MaintenanceViewProps> = ({
  complaints,
  assets,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'complaints' | 'assets'>('complaints');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [updatingComplaintId, setUpdatingComplaintId] = useState<string | null>(null);
  const [updateStatus, setUpdateStatus] = useState<Complaint['status']>('resolved');
  const [updateNote, setUpdateNote] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleUpdateStatus = async (complaintId: string) => {
    try {
      const res = await fetch(`/api/v1/complaints/${complaintId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updateStatus,
          note: updateNote || 'Technician completed repair work',
        }),
      });

      if (res.ok) {
        setUpdatingComplaintId(null);
        setUpdateNote('');
        setSuccessMsg(`Work order status updated to ${updateStatus.toUpperCase()}`);
        setTimeout(() => setSuccessMsg(null), 3000);
        onRefreshData();
      }
    } catch (err: any) {
      console.error('Update complaint error:', err);
    }
  };

  const filteredComplaints = complaints.filter(
    c => selectedCategory === 'all' || c.category === selectedCategory
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-emerald-400" />
            Campus Facilities & Maintenance Work Order Desk
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Resolve student maintenance tickets, HVAC split-AC servicing, plumbing cores, and QR asset tracking.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('complaints')}
            className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
              activeTab === 'complaints' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            Complaints Queue ({complaints.length})
          </button>
          <button
            onClick={() => setActiveTab('assets')}
            className={`px-3 py-1.5 font-medium rounded-md transition-colors ${
              activeTab === 'assets' ? 'bg-slate-800 text-emerald-400' : 'text-slate-400 hover:text-white'
            }`}
          >
            QR Asset Inventory ({assets.length})
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1. Complaints Queue */}
      {activeTab === 'complaints' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <h3 className="text-sm font-bold text-white">Active Maintenance Work Orders</h3>
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-slate-950 text-xs text-white border border-slate-700 rounded px-2.5 py-1 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Categories</option>
                <option value="hvac_ac">HVAC / Air Conditioning</option>
                <option value="plumbing">Plumbing & Water</option>
                <option value="electrical">Electrical</option>
                <option value="cleanliness">Deep Cleaning</option>
              </select>
            </div>
          </div>

          <div className="space-y-3">
            {filteredComplaints.map((comp) => (
              <div
                key={comp.id}
                className="p-4 bg-slate-950 border border-slate-800 rounded-lg space-y-3 text-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{comp.title}</span>
                    <span className="text-slate-400 font-mono">Room {comp.roomNumber} ({comp.blockName})</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      comp.priority === 'urgent' ? 'bg-rose-500/20 text-rose-400' :
                      comp.priority === 'high' ? 'bg-amber-500/20 text-amber-400' : 'bg-slate-800 text-slate-300'
                    }`}>
                      {comp.priority} PRIORITY
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      comp.status === 'resolved' ? 'bg-emerald-500/20 text-emerald-400' :
                      comp.status === 'in_progress' ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {comp.status}
                    </span>
                  </div>

                  <button
                    onClick={() => setUpdatingComplaintId(comp.id)}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs font-medium transition-colors shrink-0"
                  >
                    Update Work Order
                  </button>
                </div>

                <p className="text-slate-400">{comp.description}</p>

                {/* Status History Timeline */}
                <div className="border-t border-slate-800/80 pt-2 space-y-1 text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-400 block">Status History:</span>
                  {comp.statusHistory.map((h, hIdx) => (
                    <div key={hIdx} className="flex items-center gap-2">
                      <span className="text-emerald-400 font-mono">[{new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}]</span>
                      <span className="uppercase text-slate-400 font-medium">{h.status}:</span>
                      <span className="text-slate-300">{h.note}</span>
                      <span className="text-slate-500">({h.updatedBy})</span>
                    </div>
                  ))}
                </div>

                {/* Inline Update Form */}
                {updatingComplaintId === comp.id && (
                  <div className="p-3 bg-slate-900 border border-slate-700 rounded-lg space-y-2 mt-2">
                    <span className="font-bold text-white block">Log Technician Action:</span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <select
                        value={updateStatus}
                        onChange={(e) => setUpdateStatus(e.target.value as any)}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                      >
                        <option value="in_progress">Mark In Progress</option>
                        <option value="resolved">Mark Resolved</option>
                        <option value="closed">Mark Closed</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Action notes (e.g. replaced compressor capacitor)"
                        value={updateNote}
                        onChange={(e) => setUpdateNote(e.target.value)}
                        className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white sm:col-span-2"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        onClick={() => setUpdatingComplaintId(null)}
                        className="px-2.5 py-1 text-slate-400 hover:text-white text-xs"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(comp.id)}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold"
                      >
                        Save Action
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Feature 13: QR Asset Tracking Inventory */}
      {activeTab === 'assets' && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-emerald-400" />
                QR Asset Tracking Inventory (Feature 13)
              </h3>
              <p className="text-xs text-slate-400">
                Audit equipment location, warranty contracts, service history, and predictive recurring fault flags.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assets.map((asset) => (
              <div
                key={asset.id}
                className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 text-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-emerald-400 font-bold block">{asset.assetTag}</span>
                    <h4 className="font-bold text-white text-sm">{asset.name}</h4>
                    <span className="text-slate-400 text-[11px]">{asset.location} · {asset.blockName}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    asset.condition === 'good' ? 'bg-emerald-500/20 text-emerald-400' :
                    asset.condition === 'needs_service' ? 'bg-amber-500/20 text-amber-400' : 'bg-rose-500/20 text-rose-400'
                  }`}>
                    {asset.condition.replace('_', ' ')}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] p-2.5 bg-slate-900 rounded border border-slate-800/80">
                  <div>
                    <span className="text-slate-500 block">Warranty Expiry:</span>
                    <span className="text-white font-mono">{asset.warrantyExpiry}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Next Service Due:</span>
                    <span className="text-amber-400 font-mono font-semibold">{asset.nextServiceDueDate}</span>
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 font-semibold block mb-1 text-[11px]">Recent Service History:</span>
                  <div className="space-y-1">
                    {asset.maintenanceHistory.map((m, mIdx) => (
                      <div key={mIdx} className="text-[11px] text-slate-300 flex items-center justify-between">
                        <span>{m.date}: {m.details}</span>
                        <span className="font-mono text-slate-400">₹{m.cost}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
