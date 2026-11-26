import React, { useState } from 'react';
import { FeeRecord, PaymentTransaction } from '../../types/index.ts';
import { CreditCard, Download, CheckCircle2, ShieldCheck, FileSpreadsheet, Search } from 'lucide-react';

interface AccountsViewProps {
  fees: FeeRecord[];
  payments: PaymentTransaction[];
}

export const AccountsView: React.FC<AccountsViewProps> = ({ fees, payments }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const totalBilled = fees.reduce((acc, f) => acc + f.totalAmount, 0);
  const totalCollected = fees.reduce((acc, f) => acc + f.paidAmount, 0);
  const totalDues = fees.reduce((acc, f) => acc + f.dueAmount, 0);
  const totalACSurcharge = fees.reduce((acc, f) => acc + f.utilityFee, 0);

  const filteredPayments = payments.filter(
    p => p.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
         p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
         p.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleExportCSV = () => {
    const headers = 'Receipt,Student,Amount,Method,Provider,Timestamp,Status\n';
    const rows = payments.map(p =>
      `"${p.receiptNumber}","${p.studentName}",${p.amount},"${p.paymentMethod}","${p.provider}","${p.timestamp}","${p.status}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Apex_Fee_Collection_Report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-emerald-400" />
            Accounts & Bursar Financial Reconciliation Desk
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit hostel semester fee billings, AC utility tariffs, online collections, and reconciled payment gateways.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors border border-slate-700"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          Export Financial Audit CSV
        </button>
      </div>

      {/* Aggregate Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Total Invoiced Billing</span>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            ₹{totalBilled.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500">{fees.length} Active Accounts</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Total Settled Collections</span>
          <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums">
            ₹{totalCollected.toLocaleString()}
          </div>
          <span className="text-[11px] text-emerald-400 font-mono">
            {Math.round((totalCollected / (totalBilled || 1)) * 100)}% Collection Rate
          </span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">Outstanding Dues</span>
          <div className="text-xl font-bold text-rose-400 font-mono tabular-nums">
            ₹{totalDues.toLocaleString()}
          </div>
          <span className="text-[11px] text-amber-400">Overdue Reminders Dispatched</span>
        </div>

        <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl space-y-1">
          <span className="text-xs text-slate-400">AC Utility Surcharges</span>
          <div className="text-xl font-bold text-cyan-400 font-mono tabular-nums">
            ₹{totalACSurcharge.toLocaleString()}
          </div>
          <span className="text-[11px] text-slate-500">Dedicated Power Metering</span>
        </div>
      </div>

      {/* Payment Gateway Status Badge */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div>
            <span className="text-white font-bold block">Payment Gateway Webhook Verification Active</span>
            <span className="text-slate-400">Endpoint: /api/v1/payments/webhook · Cryptographic HMAC-SHA256 signature enforcement</span>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[11px]">
          IDEMPOTENCY LOCK: ARMED
        </span>
      </div>

      {/* Payment Transaction Ledger */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white">Settled Payment Transaction Ledger</h3>
          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search student or receipt..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Receipt Number</th>
                <th className="py-2.5 px-3">Student Resident</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Payment Method</th>
                <th className="py-2.5 px-3">Provider TX ID</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {filteredPayments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/40">
                  <td className="py-2.5 px-3 text-emerald-400 font-bold">{p.receiptNumber}</td>
                  <td className="py-2.5 px-3 text-white font-sans font-medium">{p.studentName}</td>
                  <td className="py-2.5 px-3 font-bold text-white">₹{p.amount.toLocaleString()}</td>
                  <td className="py-2.5 px-3 uppercase text-slate-400">{p.paymentMethod}</td>
                  <td className="py-2.5 px-3 text-slate-400 truncate max-w-xs">{p.providerTransactionId}</td>
                  <td className="py-2.5 px-3 text-slate-500">{new Date(p.timestamp).toLocaleString()}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold uppercase text-[10px]">
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
