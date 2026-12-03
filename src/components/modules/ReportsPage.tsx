import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { downloadCSV } from '../../utils/csv';
import { formatDate, formatINR, formatNumber, todayISO } from '../../utils/format';
import { Badge } from '../ui/Badge';

type ReportTab = 'inventory' | 'billing' | 'staff' | 'flats' | 'crm';

export const ReportsPage: React.FC = () => {
  const { state } = useApp();
  const [tab, setTab] = useState<ReportTab>('inventory');
  const [projectFilter, setProjectFilter] = useState<string>('all');

  const exportCurrentCSV = () => {
    if (tab === 'inventory') {
      downloadCSV(
        `inventory-report-${todayISO()}.csv`,
        ['Material', 'Size', 'Color', 'Purchased', 'Used', 'Available', 'Rate', 'Stock Value'],
        state.materials.map((m) => [
          m.name,
          m.size,
          m.color,
          m.totalPurchased,
          m.totalIssued,
          m.currentStock,
          m.unitPrice,
          m.currentStock * m.unitPrice,
        ])
      );
    } else if (tab === 'billing') {
      downloadCSV(
        `billing-payables-report-${todayISO()}.csv`,
        ['Bill No', 'Month', 'Party', 'Project', 'Total Bill', 'Paid', 'Pending Balance'],
        state.bills
          .filter((b) => projectFilter === 'all' || b.projectId === projectFilter)
          .map((b) => {
            const party = state.vendors.find((v) => v.id === b.partyId)?.name || '';
            const proj = state.projects.find((p) => p.id === b.projectId)?.name || '';
            const paid = state.billPayments.filter((p) => p.billId === b.id).reduce((s, p) => s + p.amount, 0);
            return [b.billNumber, b.billingMonth, party, proj, b.totalAmount, paid, Math.max(0, b.totalAmount - paid)];
          })
      );
    } else if (tab === 'staff') {
      downloadCSV(
        `staff-payments-report-${todayISO()}.csv`,
        ['Staff Name', 'Designation', 'Month', 'Base', 'Bonus', 'Deduction', 'Net Payable', 'Paid', 'Status'],
        state.staffPayments.map((sp) => {
          const st = state.staff.find((x) => x.id === sp.staffId);
          return [
            st?.name || '',
            st?.designation || '',
            sp.month,
            sp.baseAmount,
            sp.bonusOrOvertime,
            sp.deductionOrAdvance,
            sp.netAmount,
            sp.paidAmount,
            sp.status,
          ];
        })
      );
    } else if (tab === 'flats') {
      downloadCSV(
        `flats-sales-report-${todayISO()}.csv`,
        ['Project', 'Unit', 'Category', 'Area SqFt', 'Total Price', 'Status', 'Customer', 'Paid Amount'],
        state.flats
          .filter((f) => projectFilter === 'all' || f.projectId === projectFilter)
          .map((f) => [
            state.projects.find((p) => p.id === f.projectId)?.name || '',
            f.flatNumber,
            f.category,
            f.areaSqFt,
            f.totalPrice,
            f.status,
            f.booking?.customerName || '',
            f.booking?.totalPaid || 0,
          ])
      );
    } else {
      downloadCSV(
        `crm-leads-report-${todayISO()}.csv`,
        ['Customer', 'Phone', 'Source', 'Project', 'Category', 'Max Budget', 'Status', 'Follow-ups'],
        state.leads
          .filter((l) => projectFilter === 'all' || l.preferredProjectId === projectFilter)
          .map((l) => [
            l.customerName,
            l.phone,
            l.source,
            state.projects.find((p) => p.id === l.preferredProjectId)?.name || '',
            l.preferredCategory,
            l.budgetMax,
            l.status,
            l.followUps.length,
          ])
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Reports & Analytics</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Consolidated construction material, billing, staff payroll, flat sales & CRM conversion reports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-white border border-black/10 text-xs font-semibold"
          >
            <option value="all">All Projects</option>
            {state.projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-full bg-white border border-black/10 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            type="button"
            onClick={exportCurrentCSV}
            className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      <div className="inline-flex flex-wrap rounded-full bg-white p-1 border border-black/5 shadow-xs gap-1 no-print">
        {[
          { id: 'inventory', label: 'Inventory & Stock' },
          { id: 'billing', label: 'Vendor & Contractor Bills' },
          { id: 'staff', label: 'Staff Payments' },
          { id: 'flats', label: 'Project & Flat Sales' },
          { id: 'crm', label: 'Customer Leads & CRM' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as ReportTab)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold ${
              tab === t.id ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/65'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-[24px] bg-white p-6 border border-black/5 shadow-card overflow-x-auto">
        {tab === 'inventory' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/5 bg-[#F6F7F9] font-bold uppercase text-[#1A120F]/55">
                <th className="py-3 px-3">Material</th>
                <th className="py-3 px-3">Specs / Size / Color</th>
                <th className="py-3 px-3 text-right">Purchased</th>
                <th className="py-3 px-3 text-right">Consumed</th>
                <th className="py-3 px-3 text-right">Available</th>
                <th className="py-3 px-3 text-right">Stock Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {state.materials.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-3 font-bold min-w-[200px] max-w-[250px] truncate" title={m.name}>{m.name}</td>
                  <td className="py-3 px-3 text-[#1A120F]/65 whitespace-nowrap">{m.size} • {m.color}</td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">{formatNumber(m.totalPurchased)} {m.unit}</td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">{formatNumber(m.totalIssued)} {m.unit}</td>
                  <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatNumber(m.currentStock)} {m.unit}</td>
                  <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(m.currentStock * m.unitPrice)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'billing' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/5 bg-[#F6F7F9] font-bold uppercase text-[#1A120F]/55">
                <th className="py-3 px-3">Bill No</th>
                <th className="py-3 px-3">Party</th>
                <th className="py-3 px-3">Project</th>
                <th className="py-3 px-3 text-right">Total Bill</th>
                <th className="py-3 px-3 text-right">Paid</th>
                <th className="py-3 px-3 text-right">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {state.bills
                .filter((b) => projectFilter === 'all' || b.projectId === projectFilter)
                .map((b) => {
                  const paid = state.billPayments.filter((p) => p.billId === b.id).reduce((s, p) => s + p.amount, 0);
                  return (
                    <tr key={b.id}>
                      <td className="py-3 px-3 font-bold whitespace-nowrap">{b.billNumber} ({b.billingMonth})</td>
                      <td className="py-3 px-3 min-w-[170px] max-w-[220px] truncate">{state.vendors.find((v) => v.id === b.partyId)?.name}</td>
                      <td className="py-3 px-3 whitespace-nowrap">{state.projects.find((p) => p.id === b.projectId)?.name}</td>
                      <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(b.totalAmount)}</td>
                      <td className="py-3 px-3 text-right text-emerald-700 font-semibold whitespace-nowrap">{formatINR(paid)}</td>
                      <td className="py-3 px-3 text-right text-red-600 font-bold whitespace-nowrap">{formatINR(Math.max(0, b.totalAmount - paid))}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}

        {tab === 'staff' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/5 bg-[#F6F7F9] font-bold uppercase text-[#1A120F]/55">
                <th className="py-3 px-3">Staff</th>
                <th className="py-3 px-3">Month</th>
                <th className="py-3 px-3 text-right">Net Salary</th>
                <th className="py-3 px-3 text-right">Paid</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Payment Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {state.staffPayments.map((sp) => {
                const st = state.staff.find((x) => x.id === sp.staffId);
                return (
                  <tr key={sp.id}>
                    <td className="py-3 px-3 font-bold min-w-[180px] max-w-[240px] truncate">{st?.name} ({st?.designation})</td>
                    <td className="py-3 px-3 whitespace-nowrap">{sp.month}</td>
                    <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(sp.netAmount)}</td>
                    <td className="py-3 px-3 text-right text-emerald-700 font-semibold whitespace-nowrap">{formatINR(sp.paidAmount)}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <Badge tone={sp.status === 'Paid' ? 'success' : sp.status === 'Partial' ? 'sky' : 'warning'}>
                        {sp.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">{formatDate(sp.paymentDate)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {tab === 'flats' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/5 bg-[#F6F7F9] font-bold uppercase text-[#1A120F]/55">
                <th className="py-3 px-3">Project</th>
                <th className="py-3 px-3">Unit</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Total Price</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Buyer</th>
                <th className="py-3 px-3 text-right">Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {state.flats
                .filter((f) => projectFilter === 'all' || f.projectId === projectFilter)
                .map((f) => (
                  <tr key={f.id}>
                    <td className="py-3 px-3 whitespace-nowrap">{state.projects.find((p) => p.id === f.projectId)?.name}</td>
                    <td className="py-3 px-3 font-bold whitespace-nowrap">{f.flatNumber}</td>
                    <td className="py-3 px-3 whitespace-nowrap">{f.category} ({f.areaSqFt} sq.ft)</td>
                    <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(f.totalPrice)}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <Badge tone={f.status === 'Sold' ? 'success' : f.status === 'Booked' ? 'sky' : 'neutral'}>
                        {f.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 min-w-[150px] max-w-[200px] truncate">{f.booking?.customerName || '—'}</td>
                    <td className="py-3 px-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                      {f.booking ? formatINR(f.booking.totalPaid) : '—'}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}

        {tab === 'crm' && (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-black/5 bg-[#F6F7F9] font-bold uppercase text-[#1A120F]/55">
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Project & Unit Type</th>
                <th className="py-3 px-3">Source</th>
                <th className="py-3 px-3 text-right">Max Budget</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Follow-ups</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {state.leads
                .filter((l) => projectFilter === 'all' || l.preferredProjectId === projectFilter)
                .map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 px-3 font-bold min-w-[180px] max-w-[240px] truncate">{l.customerName} ({l.phone})</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {state.projects.find((p) => p.id === l.preferredProjectId)?.name} • {l.preferredCategory}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">{l.source}</td>
                    <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(l.budgetMax)}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <Badge tone={l.status === 'Booked' ? 'success' : l.status === 'Follow-up' ? 'sky' : 'neutral'}>
                        {l.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">{l.followUps.length}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};
