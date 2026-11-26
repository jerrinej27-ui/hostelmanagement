import React from 'react';
import { Notification } from '../types/index.ts';
import { X, Bell, Check, AlertTriangle, CreditCard, Calendar, Wrench } from 'lucide-react';

interface NotificationCenterProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: Notification[];
  onMarkRead: (id: string) => void;
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkRead,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-slate-950 border-l border-slate-800 shadow-2xl flex flex-col">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Notifications Hub</h3>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono">
            Real-Time SSE
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">
            No notifications in your queue.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-lg border text-xs space-y-1.5 transition-colors ${
                n.isRead
                  ? 'bg-slate-900/60 border-slate-800 text-slate-400'
                  : 'bg-slate-900 border-slate-700 text-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`font-semibold block ${n.isRead ? 'text-slate-300' : 'text-white font-bold'}`}>
                  {n.title}
                </span>
                {!n.isRead && (
                  <button
                    onClick={() => onMarkRead(n.id)}
                    className="text-[10px] text-emerald-400 hover:underline shrink-0"
                  >
                    Mark read
                  </button>
                )}
              </div>
              <p className="text-[11px] leading-relaxed text-slate-300">{n.message}</p>
              <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/60">
                <span className="capitalize">{n.type} Alert</span>
                <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
