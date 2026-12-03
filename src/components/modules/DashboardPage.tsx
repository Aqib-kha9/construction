import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Package,
  ReceiptIndianRupee,
  UsersRound,
  MessageSquare,
  Paperclip,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FunnelChart } from '../ui/FunnelChart';
import { Badge } from '../ui/Badge';
import { formatCompactINR, formatDate, formatNumber } from '../../utils/format';
import { NavTab } from '../layout/AppShell';
import { LeadStatus } from '../../types/domain';

interface DashboardPageProps {
  onNavigate: (tab: NavTab, projectId?: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const { state, can, updateLeadStatus } = useApp();
  const [funnelMode, setFunnelMode] = useState<'leads' | 'flats'>('leads');
  const [highlightedCardId, setHighlightedCardId] = useState<string>(state.leads[2]?.id || state.leads[0]?.id || '');

  const metrics = useMemo(() => {
    const lowStock = state.materials.filter((m) => m.currentStock <= m.minStockLevel);
    const totalStockValue = state.materials.reduce((sum, m) => sum + m.currentStock * m.unitPrice, 0);
    const totalPurchased = state.materials.reduce((sum, m) => sum + m.totalPurchased, 0);
    const totalIssued = state.materials.reduce((sum, m) => sum + m.totalIssued, 0);
    const consumptionRate = totalPurchased > 0 ? Math.round((totalIssued / totalPurchased) * 100) : 0;

    const totalBillAmount = state.bills.reduce((sum, b) => sum + b.totalAmount, 0);
    const totalPaidBills = state.billPayments.reduce((sum, p) => sum + p.amount, 0);
    const pendingVendorPayables = Math.max(0, totalBillAmount - totalPaidBills);

    const pendingBillsCount = state.bills.filter((b) => {
      const paid = state.billPayments.filter((p) => p.billId === b.id).reduce((s, p) => s + p.amount, 0);
      return b.totalAmount - paid > 0;
    }).length;

    const staffNetTotal = state.staffPayments.reduce((s, p) => s + p.netAmount, 0);
    const staffPaidTotal = state.staffPayments.reduce((s, p) => s + p.paidAmount, 0);
    const staffPendingCount = state.staffPayments.filter((p) => p.status !== 'Paid').length;

    const totalFlats = state.flats.length;
    const soldFlats = state.flats.filter((f) => f.status === 'Sold').length;
    const bookedFlats = state.flats.filter((f) => f.status === 'Booked').length;
    const availableFlats = state.flats.filter((f) => f.status === 'Available').length;
    const totalSalesValue = state.flats
      .filter((f) => f.status !== 'Available')
      .reduce((s, f) => s + f.totalPrice, 0);
    const collectedSales = state.flats.reduce((s, f) => s + (f.booking?.totalPaid ?? 0), 0);

    const interestedLeads = state.leads.filter((l) => l.status === 'Interested').length;
    const followUpLeads = state.leads.filter((l) => l.status === 'Follow-up').length;
    const bookedLeads = state.leads.filter((l) => l.status === 'Booked').length;
    const closedLeads = state.leads.filter((l) => l.status === 'Closed').length;

    return {
      lowStock,
      totalStockValue,
      totalPurchased,
      totalIssued,
      consumptionRate,
      totalBillAmount,
      totalPaidBills,
      pendingVendorPayables,
      pendingBillsCount,
      staffNetTotal,
      staffPaidTotal,
      staffPendingCount,
      totalFlats,
      soldFlats,
      bookedFlats,
      availableFlats,
      totalSalesValue,
      collectedSales,
      interestedLeads,
      followUpLeads,
      bookedLeads,
      closedLeads,
    };
  }, [state]);

  const funnelStages = useMemo(() => {
    if (funnelMode === 'flats') {
      const total = Math.max(1, metrics.totalFlats);
      const engaged = metrics.bookedFlats + metrics.soldFlats;
      return [
        { label: 'Total Units', count: metrics.totalFlats, percent: 100 },
        { label: 'Available', count: metrics.availableFlats, percent: Math.round((metrics.availableFlats / total) * 100) },
        { label: 'Booked', count: metrics.bookedFlats, percent: Math.round((metrics.bookedFlats / total) * 100) },
        { label: 'Sold', count: metrics.soldFlats, percent: Math.round((metrics.soldFlats / total) * 100) },
      ];
    }
    const total = Math.max(1, state.leads.length);
    const active = state.leads.filter((l) => l.status !== 'Closed').length;
    const inFollowUp = metrics.followUpLeads + metrics.bookedLeads;
    return [
      { label: 'Enquiries', count: state.leads.length, percent: 100 },
      { label: 'Qualified', count: active, percent: Math.round((active / total) * 100) },
      { label: 'Follow-up', count: inFollowUp, percent: Math.round((inFollowUp / total) * 100) },
      { label: 'Booked', count: metrics.bookedLeads, percent: Math.round((metrics.bookedLeads / total) * 100) },
    ];
  }, [funnelMode, metrics, state.leads]);

  const priorityCount =
    metrics.lowStock.length + metrics.pendingBillsCount + metrics.staffPendingCount + metrics.followUpLeads;

  const pipelineColumns: Array<{ status: LeadStatus; title: string }> = [
    { status: 'Interested', title: 'Interested' },
    { status: 'Follow-up', title: 'Follow-up' },
    { status: 'Booked', title: 'Booked' },
    { status: 'Closed', title: 'Closed' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Hero Row: Funnel Chart + Priority Tasks (exact Elevio layout) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Funnel Card */}
        <div className="xl:col-span-8 rounded-[24px] bg-white p-6 shadow-card border border-black/5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-3">
              <h2 className="text-lg font-bold text-[#1A120F] tracking-tight">
                {funnelMode === 'leads' ? 'Customer enquiries & conversion' : 'Flats inventory & sales'}
              </h2>
              <div className="inline-flex rounded-full bg-[#F5F6F8] p-1 border border-black/5">
                <button
                  type="button"
                  onClick={() => setFunnelMode('leads')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    funnelMode === 'leads' ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/60 hover:text-[#1A120F]'
                  }`}
                >
                  CRM Funnel
                </button>
                <button
                  type="button"
                  onClick={() => setFunnelMode('flats')}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    funnelMode === 'flats' ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/60 hover:text-[#1A120F]'
                  }`}
                >
                  Flat Sales
                </button>
              </div>
            </div>

            <div className="flex items-baseline gap-2.5">
              <span className="text-3xl font-bold text-[#1A120F] tracking-tight">
                {funnelMode === 'leads' ? state.leads.length : metrics.totalFlats}
              </span>
              <span className="text-xs font-semibold text-[#1E75C4]">
                {funnelMode === 'leads'
                  ? `${metrics.bookedLeads} booked • ${metrics.followUpLeads} active`
                  : `${metrics.soldFlats} sold • ${metrics.availableFlats} open`}
              </span>
            </div>
          </div>

          <FunnelChart stages={funnelStages} />
        </div>

        {/* Priority Tasks Card (exact Elevio widget) */}
        <div className="xl:col-span-4 rounded-[24px] bg-white p-6 shadow-card border border-black/5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#1A120F] tracking-tight">Priority actions</h2>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-bold text-[#1A120F]">{priorityCount}</span>
                  <span className="text-xs text-[#1A120F]/55">items needing attention</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                title="Open full reports"
                className="w-10 h-10 rounded-full bg-[#1A120F] hover:bg-[#2d201b] text-white flex items-center justify-center transition-colors shrink-0"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <button
                type="button"
                onClick={() => can('inventory', 'view') && onNavigate('inventory')}
                className="w-full text-left group"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#1A120F] group-hover:text-[#3592E8]">
                    Low stock materials
                  </span>
                  <span className="text-[#1A120F]/55 font-medium">
                    {metrics.lowStock.length} of {state.materials.length} items
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EBECEF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6DB6F4]"
                    style={{
                      width: `${Math.min(100, Math.max(12, (metrics.lowStock.length / Math.max(1, state.materials.length)) * 100))}%`,
                    }}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => can('billing', 'view') && onNavigate('billing')}
                className="w-full text-left group"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#1A120F] group-hover:text-[#3592E8]">
                    Pending vendor/contractor bills
                  </span>
                  <span className="text-[#1A120F]/55 font-medium">
                    {formatCompactINR(metrics.pendingVendorPayables)} due
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EBECEF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6DB6F4]"
                    style={{
                      width: `${Math.min(100, Math.max(15, (metrics.pendingVendorPayables / Math.max(1, metrics.totalBillAmount)) * 100))}%`,
                    }}
                  />
                </div>
              </button>

              <button
                type="button"
                onClick={() => can('billing', 'view') && onNavigate('billing')}
                className="w-full text-left group"
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-[#1A120F] group-hover:text-[#3592E8]">
                    Staff salary pending
                  </span>
                  <span className="text-[#1A120F]/55 font-medium">
                    {metrics.staffPendingCount} staff due
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EBECEF] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6DB6F4]"
                    style={{
                      width: `${Math.min(100, Math.max(10, (metrics.staffPaidTotal / Math.max(1, metrics.staffNetTotal)) * 100))}%`,
                    }}
                  />
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Executive KPI Strip (All SOW Dashboard Modules) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          onClick={() => can('projects', 'view') && onNavigate('projects')}
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-card hover:border-[#6DB6F4]/50 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1A120F]/55">Construction Projects</span>
            <div className="w-8 h-8 rounded-full bg-[#6DB6F4]/15 text-[#1E75C4] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1A120F] mt-2">{state.projects.length} Societies</div>
          <div className="text-xs text-[#1A120F]/60 mt-1 flex items-center gap-2">
            <span>{metrics.totalFlats} Units</span>
            <span>•</span>
            <span className="text-emerald-700 font-semibold">{metrics.soldFlats} Sold</span>
            <span>•</span>
            <span>{metrics.availableFlats} Open</span>
          </div>
        </div>

        <div
          onClick={() => can('inventory', 'view') && onNavigate('inventory')}
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-card hover:border-[#6DB6F4]/50 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1A120F]/55">Inventory & Stock Value</span>
            <div className="w-8 h-8 rounded-full bg-[#6DB6F4]/15 text-[#1E75C4] flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1A120F] mt-2">
            {formatCompactINR(metrics.totalStockValue)}
          </div>
          <div className="text-xs text-[#1A120F]/60 mt-1 flex items-center gap-2">
            <span>{metrics.consumptionRate}% consumed</span>
            <span>•</span>
            <span className={metrics.lowStock.length > 0 ? 'text-amber-700 font-semibold' : 'text-emerald-700'}>
              {metrics.lowStock.length} low stock
            </span>
          </div>
        </div>

        <div
          onClick={() => can('billing', 'view') && onNavigate('billing')}
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-card hover:border-[#6DB6F4]/50 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1A120F]/55">Pending Vendor & Staff</span>
            <div className="w-8 h-8 rounded-full bg-[#1A120F] text-white flex items-center justify-center">
              <ReceiptIndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1A120F] mt-2">
            {formatCompactINR(metrics.pendingVendorPayables)}
          </div>
          <div className="text-xs text-[#1A120F]/60 mt-1">
            {metrics.pendingBillsCount} bills due • Staff paid {formatCompactINR(metrics.staffPaidTotal)}
          </div>
        </div>

        <div
          onClick={() => can('crm', 'view') && onNavigate('crm')}
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-card hover:border-[#6DB6F4]/50 cursor-pointer transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#1A120F]/55">Booking & Sales Summary</span>
            <div className="w-8 h-8 rounded-full bg-[#6DB6F4]/15 text-[#1E75C4] flex items-center justify-center">
              <UsersRound className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-[#1A120F] mt-2">
            {formatCompactINR(metrics.totalSalesValue)}
          </div>
          <div className="text-xs text-[#1A120F]/60 mt-1">
            {formatCompactINR(metrics.collectedSales)} collected • {state.leads.length} leads
          </div>
        </div>
      </div>

      {/* 4-Column Pipeline Board (exact Elevio Kanban aesthetic with signature dark card) */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-bold text-[#1A120F]">Live Customer & Booking Pipeline</h3>
          {can('crm', 'view') && (
            <button
              type="button"
              onClick={() => onNavigate('crm')}
              className="text-xs font-semibold text-[#1E75C4] hover:underline"
            >
              Open full CRM →
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {pipelineColumns.map((col) => {
            const colLeads = state.leads.filter((l) => l.status === col.status);
            return (
              <div key={col.status} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[19px] font-medium text-[#1A120F] tracking-tight">
                    {col.title} <span className="text-[#1A120F]/45">({colLeads.length})</span>
                  </span>
                </div>

                <div className="space-y-3">
                  {colLeads.map((lead) => {
                    const isDark = lead.id === highlightedCardId;
                    const project = state.projects.find((p) => p.id === lead.preferredProjectId);
                    const flat = state.flats.find((f) => f.id === lead.preferredFlatId);
                    const assignee = state.users.find((u) => u.id === lead.assignedToUserId);
                    const progressMap: Record<LeadStatus, number> = {
                      Interested: 25,
                      'Follow-up': 55,
                      Booked: 100,
                      Closed: 0,
                    };
                    const pct = progressMap[lead.status];

                    return (
                      <div
                        key={lead.id}
                        onClick={() => setHighlightedCardId(lead.id)}
                        className={`rounded-[20px] p-4 border transition-all cursor-pointer ${
                          isDark
                            ? 'bg-[#1A120F] text-white border-[#1A120F] shadow-elevated -rotate-[0.6deg]'
                            : 'bg-white text-[#1A120F] border-black/5 shadow-card hover:border-[#6DB6F4]/50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-[15px] leading-snug">{lead.customerName}</h4>
                          <Badge tone={isDark ? 'sky' : lead.status === 'Booked' ? 'success' : 'neutral'}>
                            {lead.preferredCategory}
                          </Badge>
                        </div>

                        <p
                          className={`text-xs mt-1.5 line-clamp-2 leading-relaxed ${
                            isDark ? 'text-white/70' : 'text-[#1A120F]/60'
                          }`}
                        >
                          {project?.name || 'Project'}
                          {flat ? ` • Unit ${flat.flatNumber}` : ''} — {lead.requirements}
                        </p>

                        {/* Progress Bar */}
                        <div className="mt-3.5">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className={isDark ? 'text-white/60' : 'text-[#1A120F]/55'}>
                              Conversion stage
                            </span>
                            <span className="font-semibold">{pct}%</span>
                          </div>
                          <div
                            className={`h-1.5 rounded-full overflow-hidden ${
                              isDark ? 'bg-white/15' : 'bg-[#EBECEF]'
                            }`}
                          >
                            <div
                              className="h-full rounded-full bg-[#6DB6F4]"
                              style={{ width: `${Math.max(8, pct)}%` }}
                            />
                          </div>
                        </div>

                        {/* Footer: Avatar + Counts */}
                        <div className="mt-3.5 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                              style={{ backgroundColor: assignee?.avatarBg || '#6DB6F4' }}
                            >
                              {assignee?.initials || 'SP'}
                            </div>
                            <span className={`text-[11px] font-medium ${isDark ? 'text-white/75' : 'text-[#1A120F]/65'}`}>
                              {formatCompactINR(lead.budgetMax)}
                            </span>
                          </div>

                          <div
                            className={`flex items-center gap-3 text-[11px] ${
                              isDark ? 'text-white/65' : 'text-[#1A120F]/50'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" />
                              {lead.followUps.length}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Paperclip className="w-3.5 h-3.5" />
                              {lead.history.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {colLeads.length === 0 && (
                    <div className="rounded-[20px] border border-dashed border-black/10 p-5 text-center text-xs text-[#1A120F]/45">
                      No leads in {col.title}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Split: Project Flats Snapshot + Recent Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[24px] bg-white p-6 border border-black/5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-[#1A120F]">Society & Flat Availability Overview</h3>
            {can('projects', 'view') && (
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs font-semibold text-[#1E75C4] hover:underline"
              >
                Manage Projects →
              </button>
            )}
          </div>
          <div className="space-y-3">
            {state.projects.map((p) => {
              const pFlats = state.flats.filter((f) => f.projectId === p.id);
              const sold = pFlats.filter((f) => f.status === 'Sold').length;
              const booked = pFlats.filter((f) => f.status === 'Booked').length;
              const avail = pFlats.filter((f) => f.status === 'Available').length;
              return (
                <div
                  key={p.id}
                  onClick={() => can('projects', 'view') && onNavigate('projects', p.id)}
                  className="p-4 rounded-2xl bg-[#F6F7F9] hover:bg-[#6DB6F4]/10 border border-black/5 cursor-pointer transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#1A120F]">{p.name}</div>
                      <div className="text-xs text-[#1A120F]/55">{p.location} • {p.stage}</div>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge tone="neutral">{pFlats.length} Total</Badge>
                      <Badge tone="success">{sold} Sold</Badge>
                      <Badge tone="sky">{booked} Booked</Badge>
                      <Badge tone="dark">{avail} Available</Badge>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-white overflow-hidden">
                      <div className="h-full bg-[#6DB6F4] rounded-full" style={{ width: `${p.progress}%` }} />
                    </div>
                    <span className="text-xs font-semibold text-[#1A120F]/70">{p.progress}% built</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[24px] bg-white p-6 border border-black/5 shadow-card">
          <h3 className="text-base font-bold text-[#1A120F] mb-4">Recent Operations Activity</h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {state.activities.slice(0, 8).map((act) => (
              <div key={act.id} className="flex items-start gap-3 p-3 rounded-2xl bg-[#F6F7F9]">
                <div className="w-7 h-7 rounded-full bg-white border border-black/5 flex items-center justify-center shrink-0 mt-0.5">
                  {act.title.toLowerCase().includes('alert') ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  ) : act.title.toLowerCase().includes('booked') || act.title.toLowerCase().includes('paid') ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#3592E8]" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#1A120F] truncate">{act.title}</span>
                    <span className="text-[10px] text-[#1A120F]/45 shrink-0">{act.timestamp}</span>
                  </div>
                  <p className="text-xs text-[#1A120F]/65 mt-0.5">{act.detail}</p>
                  <span className="text-[10px] text-[#1E75C4] font-semibold">By {act.actor}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
