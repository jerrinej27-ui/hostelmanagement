import React, { useState } from 'react';
import { AlertTriangle, X, ShieldAlert, PhoneCall, MapPin, CheckCircle2 } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBroadcast: (data: {
    type: 'fire' | 'medical' | 'security' | 'natural_disaster';
    title: string;
    blockName: string;
    locationDetails: string;
    severity: 'moderate' | 'high' | 'critical';
    assemblyPoint: string;
  }) => void;
  blockNames: string[];
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
  onBroadcast,
  blockNames,
}) => {
  const [type, setType] = useState<'fire' | 'medical' | 'security' | 'natural_disaster'>('fire');
  const [title, setTitle] = useState('Smoke detected in Floor 2 East Wing');
  const [blockName, setBlockName] = useState(blockNames[0] || 'Aryabhata Hall');
  const [locationDetails, setLocationDetails] = useState('Electrical panel room near staircase B');
  const [severity, setSeverity] = useState<'moderate' | 'high' | 'critical'>('critical');
  const [assemblyPoint, setAssemblyPoint] = useState('Main Sports Ground (Assembly Zone A)');
  const [broadcasted, setBroadcasted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBroadcast({
      type,
      title,
      blockName,
      locationDetails,
      severity,
      assemblyPoint,
    });
    setBroadcasted(true);
    setTimeout(() => {
      setBroadcasted(false);
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-xs text-slate-300">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
            <ShieldAlert className="w-5 h-5 text-rose-500" />
            <span>Emergency Evacuation & SOS Assistant (Feature 10)</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        {broadcasted ? (
          <div className="p-6 bg-rose-500/10 border border-rose-500/40 rounded-xl text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-rose-400 mx-auto" />
            <h4 className="text-sm font-bold text-white">Emergency Broadcast Dispatched!</h4>
            <p className="text-xs text-slate-300">
              High-priority sirens dispatched via SSE to all campus residents, gate security, and emergency responders.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block mb-1">Incident Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
                >
                  <option value="fire">Fire / Smoke Alarm</option>
                  <option value="medical">Medical Emergency</option>
                  <option value="security">Security Breach / Intrusion</option>
                  <option value="natural_disaster">Severe Weather / Quake</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Severity Level</label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-rose-400 font-bold"
                >
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                  <option value="critical">CRITICAL (Immediate Evac)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Affected Building / Block</label>
              <select
                value={blockName}
                onChange={(e) => setBlockName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white font-medium"
              >
                {blockNames.map((name, idx) => (
                  <option key={idx} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Incident Summary & Siren Message</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-white"
                required
              />
            </div>

            <div>
              <label className="text-slate-400 block mb-1">Designated Assembly Zone</label>
              <input
                type="text"
                value={assemblyPoint}
                onChange={(e) => setAssemblyPoint(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-3 py-2 text-emerald-400 font-medium"
                required
              />
            </div>

            {/* Emergency Hotline Numbers */}
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-1 text-[11px] text-slate-400">
              <span className="font-semibold text-white flex items-center gap-1">
                <PhoneCall className="w-3 h-3 text-rose-400" />
                Emergency Speed Dials:
              </span>
              <div className="flex items-center justify-between">
                <span>Campus Clinic Ambulances: 108 / Ext 4444</span>
                <span>Security Control Room: Ext 1000</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg shadow-lg shadow-rose-950/50 transition-all"
              >
                Trigger Campus SOS Alert
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
