import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarClock,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  MessageSquare,
  Phone,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CustomerLead, FlatCategory, LeadFollowUp, LeadStatus } from '../../types/domain';
import { formatCompactINR, formatDate, formatINR, todayISO } from '../../utils/format';
import { downloadCSV } from '../../utils/csv';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { FunnelChart } from '../ui/FunnelChart';

interface CrmPageProps {
  searchQuery: string;
  openCreateSignal: number;
  onBookFlatForLead: (leadId: string) => void;
}

type CrmTab = 'kanban' | 'list' | 'followups' | 'reports';

const STATUSES: LeadStatus[] = ['Interested', 'Follow-up', 'Booked', 'Closed'];
const SOURCES: CustomerLead['source'][] = ['Walk-in', 'Website', 'Broker', 'Referral', 'Social Media'];
const CATEGORIES: FlatCategory[] = ['1 BHK', '2 BHK', '3 BHK', '4 BHK', 'Penthouse', 'Shop'];

export const CrmPage: React.FC<CrmPageProps> = ({
  searchQuery,
  openCreateSignal,
  onBookFlatForLead,
}) => {
  const {
    state,
    can,
    addLead,
    updateLead,
    deleteLead,
    updateLeadStatus,
    addLeadFollowUp,
    updateLeadFollowUp,
    deleteLeadFollowUp,
  } = useApp();

  const [tab, setTab] = useState<CrmTab>('kanban');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LeadStatus>('ALL');

  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CustomerLead | null>(null);
  const [viewingLeadId, setViewingLeadId] = useState<string | null>(null);

  const [fuModalOpen, setFuModalOpen] = useState(false);
  const [editingFu, setEditingFu] = useState<LeadFollowUp | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'lead' | 'fu';
    leadId: string;
    id: string;
    label: string;
  } | null>(null);

  const [leadForm, setLeadForm] = useState({
    customerName: '',
    phone: '',
    email: '',
    city: '',
    source: 'Walk-in' as CustomerLead['source'],
    budgetMin: 5000000,
    budgetMax: 8000000,
    preferredCategory: '2 BHK' as FlatCategory,
    preferredProjectId: state.projects[0]?.id || '',
    preferredFlatId: '',
    requirements: '',
    status: 'Interested' as LeadStatus,
    assignedToUserId: state.users.find((u) => u.id === 'usr_sales')?.id || state.users[0]?.id || '',
    nextFollowUpDate: todayISO(),
  });

  const [fuForm, setFuForm] = useState({
    date: todayISO(),
    type: 'Call' as LeadFollowUp['type'],
    summary: '',
    outcome: '',
    nextFollowUpDate: todayISO(),
  });

  useEffect(() => {
    if (openCreateSignal > 0 && can('crm', 'create')) {
      openAddLead();
    }
  }, [openCreateSignal]);

  const openAddLead = () => {
    setEditingLead(null);
    setLeadForm({
      customerName: '',
      phone: '',
      email: '',
      city: '',
      source: 'Walk-in',
      budgetMin: 5500000,
      budgetMax: 7500000,
      preferredCategory: '2 BHK',
      preferredProjectId: state.projects[0]?.id || '',
      preferredFlatId: '',
      requirements: '',
      status: 'Interested',
      assignedToUserId: state.users.find((u) => u.id === 'usr_sales')?.id || state.users[0]?.id || '',
      nextFollowUpDate: todayISO(),
    });
    setLeadModalOpen(true);
  };

  const openEditLead = (l: CustomerLead) => {
    setEditingLead(l);
    setLeadForm({
      customerName: l.customerName,
      phone: l.phone,
      email: l.email,
      city: l.city,
      source: l.source,
      budgetMin: l.budgetMin,
      budgetMax: l.budgetMax,
      preferredCategory: l.preferredCategory,
      preferredProjectId: l.preferredProjectId,
      preferredFlatId: l.preferredFlatId || '',
      requirements: l.requirements,
      status: l.status,
      assignedToUserId: l.assignedToUserId,
      nextFollowUpDate: l.nextFollowUpDate || '',
    });
    setLeadModalOpen(true);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...leadForm,
      preferredFlatId: leadForm.preferredFlatId || undefined,
      nextFollowUpDate: leadForm.nextFollowUpDate || undefined,
    };
    if (editingLead) {
      updateLead({ ...editingLead, ...payload });
    } else {
      addLead(payload);
    }
    setLeadModalOpen(false);
  };

  const viewingLead = state.leads.find((l) => l.id === viewingLeadId) || null;

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingLead) return;
    if (editingFu) {
      updateLeadFollowUp(viewingLead.id, { ...editingFu, ...fuForm });
    } else {
      addLeadFollowUp(viewingLead.id, fuForm);
    }
    setFuModalOpen(false);
  };

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.leads.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.customerName.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.requirements.toLowerCase().includes(q)
      );
    });
  }, [state.leads, statusFilter, searchQuery]);

  const crmMetrics = useMemo(() => {
    const total = state.leads.length;
    const interested = state.leads.filter((l) => l.status === 'Interested').length;
    const followUp = state.leads.filter((l) => l.status === 'Follow-up').length;
    const booked = state.leads.filter((l) => l.status === 'Booked').length;
    const closed = state.leads.filter((l) => l.status === 'Closed').length;
    const conversionRate = total > 0 ? Math.round((booked / total) * 100) : 0;
    const pipelineVal = state.leads
      .filter((l) => l.status === 'Interested' || l.status === 'Follow-up')
      .reduce((s, l) => s + l.budgetMax, 0);
    return { total, interested, followUp, booked, closed, conversionRate, pipelineVal };
  }, [state.leads]);

  const upcomingFollowUps = useMemo(() => {
    return state.leads
      .filter((l) => l.status !== 'Closed' && l.status !== 'Booked' && l.nextFollowUpDate)
      .sort((a, b) => (a.nextFollowUpDate || '').localeCompare(b.nextFollowUpDate || ''));
  }, [state.leads]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Customer Leads & CRM</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Capture flat purchase enquiries, track budgets & preferred units, log follow-ups & convert leads to bookings.
          </p>
        </div>

        {can('crm', 'create') && (
          <button
            type="button"
            onClick={openAddLead}
            className="px-4 py-2.5 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Customer Enquiry
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55">Total Enquiries</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{crmMetrics.total}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">
            {crmMetrics.interested} Interested • {crmMetrics.followUp} Follow-up
          </div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55">Converted / Booked</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{crmMetrics.booked}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">{crmMetrics.conversionRate}% conversion rate</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55">Active Pipeline Value</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{formatCompactINR(crmMetrics.pipelineVal)}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">Potential buyer budgets</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55">Scheduled Follow-ups</div>
          <div className="text-2xl font-bold text-[#1E75C4] mt-1">{upcomingFollowUps.length}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">Pending calls & site visits</div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-full bg-white p-1 border border-black/5 shadow-xs gap-1">
          {[
            { id: 'kanban', label: 'Pipeline Board' },
            { id: 'list', label: `Enquiries Table (${filteredLeads.length})` },
            { id: 'followups', label: `Follow-up Queue (${upcomingFollowUps.length})` },
            { id: 'reports', label: 'Conversion Reports' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as CrmTab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/65 hover:text-[#1A120F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'list' && (
          <div className="flex items-center gap-1.5">
            {(['ALL', ...STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  statusFilter === st ? 'bg-[#6DB6F4] text-[#1A120F]' : 'bg-white text-[#1A120F]/65'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KANBAN PIPELINE */}
      {tab === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUSES.map((status) => {
            const cols = filteredLeads.filter((l) => l.status === status);
            return (
              <div key={status} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-lg font-semibold text-[#1A120F]">
                    {status} <span className="text-[#1A120F]/45">({cols.length})</span>
                  </span>
                </div>
                <div className="space-y-3">
                  {cols.map((lead) => {
                    const proj = state.projects.find((p) => p.id === lead.preferredProjectId);
                    const flat = state.flats.find((f) => f.id === lead.preferredFlatId);
                    return (
                      <div
                        key={lead.id}
                        className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card hover:border-[#6DB6F4] transition-all space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="font-bold text-sm text-[#1A120F]">{lead.customerName}</h4>
                            <div className="text-[11px] text-[#1A120F]/55 flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-[#3592E8]" /> {lead.phone}
                            </div>
                          </div>
                          <Badge tone="sky">{lead.preferredCategory}</Badge>
                        </div>

                        <div className="text-xs text-[#1A120F]/70">
                          <div className="font-semibold text-[#1A120F]">
                            {proj?.code || ''} {flat ? `• Unit ${flat.flatNumber}` : ''} • Budget {formatCompactINR(lead.budgetMax)}
                          </div>
                          <p className="text-[11px] text-[#1A120F]/55 line-clamp-2 mt-1">{lead.requirements}</p>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-[#1A120F]/55">
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3" /> {lead.followUps.length} follow-ups
                          </span>
                          {lead.nextFollowUpDate && (
                            <span className="inline-flex items-center gap-1 text-[#1E75C4] font-semibold">
                              <CalendarClock className="w-3 h-3" /> {formatDate(lead.nextFollowUpDate)}
                            </span>
                          )}
                        </div>

                        <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-1">
                          {can('crm', 'edit') ? (
                            <select
                              value={lead.status}
                              onChange={(e) => updateLeadStatus(lead.id, e.target.value as LeadStatus)}
                              className="px-2.5 py-1 rounded-full bg-[#F6F7F9] text-[11px] font-semibold"
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>{s}</option>
                              ))}
                            </select>
                          ) : (
                            <Badge tone="neutral">{lead.status}</Badge>
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingLeadId(lead.id)}
                              className="px-2.5 py-1 rounded-full bg-[#1A120F] text-white text-[11px] font-semibold"
                            >
                              Open 360°
                            </button>
                            {can('crm', 'edit') && (
                              <button
                                type="button"
                                onClick={() => openEditLead(lead)}
                                className="p-1.5 rounded-full hover:bg-black/5"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {can('crm', 'delete') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ type: 'lead', leadId: lead.id, id: lead.id, label: lead.customerName })
                                }
                                className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIST VIEW */}
      {tab === 'list' && (
        <div className="rounded-[24px] bg-white border border-black/5 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                  <th className="py-3.5 px-4">Customer & Contact</th>
                  <th className="py-3.5 px-4">Project & Preferred Unit</th>
                  <th className="py-3.5 px-4">Budget Range</th>
                  <th className="py-3.5 px-4">Source</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Next Follow-up</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filteredLeads.map((l) => {
                  const proj = state.projects.find((p) => p.id === l.preferredProjectId);
                  const flat = state.flats.find((f) => f.id === l.preferredFlatId);
                  return (
                    <tr key={l.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3 px-4 min-w-[180px] max-w-[220px]">
                        <div className="font-bold text-[#1A120F] truncate">{l.customerName}</div>
                        <div className="text-[#1A120F]/55 whitespace-nowrap truncate">{l.phone} • {l.city}</div>
                      </td>
                      <td className="py-3 px-4 min-w-[180px] max-w-[230px]">
                        <div className="font-semibold truncate">{proj?.name}</div>
                        <div className="text-[#1A120F]/55 whitespace-nowrap">
                          {l.preferredCategory} {flat ? `• Unit ${flat.flatNumber}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold whitespace-nowrap">
                        {formatCompactINR(l.budgetMin)} – {formatCompactINR(l.budgetMax)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{l.source}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge tone={l.status === 'Booked' ? 'success' : l.status === 'Follow-up' ? 'sky' : l.status === 'Closed' ? 'neutral' : 'warning'}>
                          {l.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{formatDate(l.nextFollowUpDate)}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingLeadId(l.id)}
                            className="p-1.5 rounded-full hover:bg-black/5"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {can('crm', 'edit') && (
                            <button
                              type="button"
                              onClick={() => openEditLead(l)}
                              className="p-1.5 rounded-full hover:bg-black/5"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {can('crm', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'lead', leadId: l.id, id: l.id, label: l.customerName })}
                              className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FOLLOW-UPS QUEUE */}
      {tab === 'followups' && (
        <div className="rounded-[24px] bg-white p-6 border border-black/5 shadow-card space-y-3">
          <h3 className="text-base font-bold text-[#1A120F]">Scheduled Customer Follow-ups</h3>
          <div className="space-y-2.5">
            {upcomingFollowUps.map((l) => (
              <div key={l.id} className="p-4 rounded-2xl bg-[#F6F7F9] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-[#1A120F]">
                    {l.customerName} <span className="text-xs font-normal text-[#1A120F]/55">({l.phone})</span>
                  </div>
                  <div className="text-xs text-[#1A120F]/65 mt-0.5">
                    {l.preferredCategory} • {l.requirements}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone="sky">Due: {formatDate(l.nextFollowUpDate)}</Badge>
                  <button
                    type="button"
                    onClick={() => setViewingLeadId(l.id)}
                    className="px-4 py-1.5 rounded-full bg-[#1A120F] text-white text-xs font-semibold"
                  >
                    Log Follow-up
                  </button>
                </div>
              </div>
            ))}
            {upcomingFollowUps.length === 0 && (
              <div className="text-sm text-[#1A120F]/45 py-6 text-center">No pending follow-ups!</div>
            )}
          </div>
        </div>
      )}

      {/* CONVERSION REPORTS TAB */}
      {tab === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-[24px] bg-white p-6 border border-black/5 shadow-card">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-[#1A120F]">Total Leads & Converted Leads Funnel</h3>
              <button
                type="button"
                onClick={() =>
                  downloadCSV(
                    `crm-leads-conversion-${todayISO()}.csv`,
                    ['Customer', 'Phone', 'Source', 'Project', 'Category', 'Budget Max', 'Status', 'Follow-ups'],
                    state.leads.map((l) => [
                      l.customerName,
                      l.phone,
                      l.source,
                      state.projects.find((p) => p.id === l.preferredProjectId)?.name || '',
                      l.preferredCategory,
                      l.budgetMax,
                      l.status,
                      l.followUps.length,
                    ])
                  )
                }
                className="px-3.5 py-1.5 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
            <FunnelChart
              stages={[
                { label: 'Total Leads', count: crmMetrics.total, percent: 100 },
                {
                  label: 'Active',
                  count: crmMetrics.interested + crmMetrics.followUp + crmMetrics.booked,
                  percent: crmMetrics.total ? Math.round(((crmMetrics.total - crmMetrics.closed) / crmMetrics.total) * 100) : 0,
                },
                {
                  label: 'Follow-up+',
                  count: crmMetrics.followUp + crmMetrics.booked,
                  percent: crmMetrics.total ? Math.round(((crmMetrics.followUp + crmMetrics.booked) / crmMetrics.total) * 100) : 0,
                },
                { label: 'Booked', count: crmMetrics.booked, percent: crmMetrics.conversionRate },
              ]}
            />
          </div>
          <div className="lg:col-span-5 rounded-[24px] bg-white p-6 border border-black/5 shadow-card space-y-3">
            <h3 className="text-base font-bold text-[#1A120F]">Lead Source Breakdown</h3>
            {SOURCES.map((src) => {
              const count = state.leads.filter((l) => l.source === src).length;
              const converted = state.leads.filter((l) => l.source === src && l.status === 'Booked').length;
              const pct = crmMetrics.total ? Math.round((count / crmMetrics.total) * 100) : 0;
              return (
                <div key={src} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold">{src}</span>
                    <span className="text-[#1A120F]/60">{count} leads ({converted} booked)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#EBECEF] overflow-hidden">
                    <div className="h-full bg-[#6DB6F4] rounded-full" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ADD / EDIT LEAD MODAL */}
      <Modal
        open={leadModalOpen}
        onClose={() => setLeadModalOpen(false)}
        title={editingLead ? 'Edit Customer Enquiry' : 'New Customer Enquiry'}
      >
        <form onSubmit={handleSaveLead} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Customer Name *</label>
              <input
                required
                value={leadForm.customerName}
                onChange={(e) => setLeadForm({ ...leadForm, customerName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone Number *</label>
              <input
                required
                value={leadForm.phone}
                onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                value={leadForm.email}
                onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">City / Location</label>
              <input
                value={leadForm.city}
                onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Lead Source</label>
              <select
                value={leadForm.source}
                onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value as CustomerLead['source'] })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Enquiry Status</label>
              <select
                value={leadForm.status}
                onChange={(e) => setLeadForm({ ...leadForm, status: e.target.value as LeadStatus })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Min Budget (₹)</label>
              <input
                type="number"
                value={leadForm.budgetMin}
                onChange={(e) => setLeadForm({ ...leadForm, budgetMin: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Budget (₹)</label>
              <input
                type="number"
                value={leadForm.budgetMax}
                onChange={(e) => setLeadForm({ ...leadForm, budgetMax: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Project</label>
              <select
                value={leadForm.preferredProjectId}
                onChange={(e) => setLeadForm({ ...leadForm, preferredProjectId: e.target.value, preferredFlatId: '' })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Category</label>
              <select
                value={leadForm.preferredCategory}
                onChange={(e) => setLeadForm({ ...leadForm, preferredCategory: e.target.value as FlatCategory })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Preferred Flat / Unit (Optional)</label>
              <select
                value={leadForm.preferredFlatId}
                onChange={(e) => setLeadForm({ ...leadForm, preferredFlatId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="">Any matching unit</option>
                {state.flats
                  .filter((f) => f.projectId === leadForm.preferredProjectId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.flatNumber} ({f.category} • {f.status} • {formatCompactINR(f.totalPrice)})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Next Follow-up Date</label>
              <input
                type="date"
                value={leadForm.nextFollowUpDate}
                onChange={(e) => setLeadForm({ ...leadForm, nextFollowUpDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Customer Requirements & Notes</label>
              <textarea
                rows={2}
                value={leadForm.requirements}
                onChange={(e) => setLeadForm({ ...leadForm, requirements: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLeadModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              {editingLead ? 'Save Changes' : 'Create Enquiry'}
            </button>
          </div>
        </form>
      </Modal>

      {/* LEAD 360 VIEW + FOLLOW-UPS + HISTORY + 1-CLICK BOOKING */}
      <Modal
        open={Boolean(viewingLead)}
        onClose={() => setViewingLeadId(null)}
        title={viewingLead?.customerName || ''}
        subtitle={viewingLead ? `${viewingLead.phone} • ${viewingLead.email || 'No email'} • ${viewingLead.city}` : ''}
        maxWidth="xl"
      >
        {viewingLead && (() => {
          const proj = state.projects.find((p) => p.id === viewingLead.preferredProjectId);
          const flat = state.flats.find((f) => f.id === viewingLead.preferredFlatId);
          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F6F7F9]">
                <div className="text-xs space-y-1">
                  <div className="font-bold text-sm text-[#1A120F]">
                    {proj?.name} • {viewingLead.preferredCategory} {flat ? `(Unit ${flat.flatNumber})` : ''}
                  </div>
                  <div className="text-[#1A120F]/65">
                    Budget: {formatINR(viewingLead.budgetMin)} – {formatINR(viewingLead.budgetMax)} • Source: {viewingLead.source}
                  </div>
                  <div className="text-[#1A120F]/75">{viewingLead.requirements}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {viewingLead.status !== 'Booked' && can('projects', 'edit') && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = viewingLead.id;
                        setViewingLeadId(null);
                        onBookFlatForLead(id);
                      }}
                      className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Convert & Book Flat
                    </button>
                  )}
                  {can('crm', 'edit') && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFu(null);
                        setFuForm({ date: todayISO(), type: 'Call', summary: '', outcome: '', nextFollowUpDate: todayISO() });
                        setFuModalOpen(true);
                      }}
                      className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold"
                    >
                      + Log Follow-up
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Follow-up Records */}
                <div>
                  <h4 className="text-xs font-bold uppercase text-[#1A120F]/55 mb-2">
                    Customer Follow-up Records ({viewingLead.followUps.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {viewingLead.followUps.map((fu) => (
                      <div key={fu.id} className="p-3 rounded-xl bg-[#F6F7F9] text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#1A120F]">
                            {fu.type} • {formatDate(fu.date)}
                          </span>
                          <div className="flex items-center gap-1">
                            {can('crm', 'edit') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingFu(fu);
                                  setFuForm({
                                    date: fu.date,
                                    type: fu.type,
                                    summary: fu.summary,
                                    outcome: fu.outcome,
                                    nextFollowUpDate: fu.nextFollowUpDate || '',
                                  });
                                  setFuModalOpen(true);
                                }}
                                className="p-1 hover:bg-white rounded"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                            )}
                            {can('crm', 'delete') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({ type: 'fu', leadId: viewingLead.id, id: fu.id, label: fu.summary })
                                }
                                className="p-1 hover:bg-red-50 text-red-600 rounded"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-[#1A120F]/75">{fu.summary}</p>
                        <div className="text-[11px] text-[#1E75C4] font-semibold">Outcome: {fu.outcome}</div>
                      </div>
                    ))}
                    {viewingLead.followUps.length === 0 && (
                      <div className="text-xs text-[#1A120F]/45">No follow-ups logged yet.</div>
                    )}
                  </div>
                </div>

                {/* Enquiry History */}
                <div>
                  <h4 className="text-xs font-bold uppercase text-[#1A120F]/55 mb-2">
                    Customer Enquiry History
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {viewingLead.history.map((h) => (
                      <div key={h.id} className="p-3 rounded-xl bg-[#F6F7F9] text-xs">
                        <div className="font-semibold text-[#1A120F]">{h.text}</div>
                        <div className="text-[11px] text-[#1A120F]/50 mt-0.5">
                          {formatDate(h.date)} • By {h.by}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* ADD / EDIT FOLLOW-UP MODAL */}
      <Modal
        open={fuModalOpen}
        onClose={() => setFuModalOpen(false)}
        title={editingFu ? 'Edit Follow-up Record' : 'Log Customer Follow-up'}
        maxWidth="sm"
      >
        <form onSubmit={handleSaveFollowUp} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Interaction Type</label>
              <select
                value={fuForm.type}
                onChange={(e) => setFuForm({ ...fuForm, type: e.target.value as LeadFollowUp['type'] })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Call">Phone Call</option>
                <option value="Site Visit">Site Visit</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Meeting">In-Person Meeting</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="date"
                required
                value={fuForm.date}
                onChange={(e) => setFuForm({ ...fuForm, date: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Discussion Summary *</label>
            <textarea
              required
              rows={2}
              value={fuForm.summary}
              onChange={(e) => setFuForm({ ...fuForm, summary: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Outcome</label>
            <input
              value={fuForm.outcome}
              onChange={(e) => setFuForm({ ...fuForm, outcome: e.target.value })}
              placeholder="e.g. Interested, requested revised cost sheet"
              className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Next Follow-up Date</label>
            <input
              type="date"
              value={fuForm.nextFollowUpDate}
              onChange={(e) => setFuForm({ ...fuForm, nextFollowUpDate: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFuModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Follow-up
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Deletion"
        message={`Delete "${confirmDelete?.label}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'lead') deleteLead(confirmDelete.id);
          if (confirmDelete.type === 'fu') deleteLeadFollowUp(confirmDelete.leadId, confirmDelete.id);
        }}
      />
    </div>
  );
};
