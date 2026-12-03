import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  HardHat,
  PackageCheck,
  Phone,
  Plus,
  ShoppingCart,
  Trash2,
  Wrench,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ContractorWorkRecord, PartyType, VendorContractor } from '../../types/domain';
import { formatCompactINR, formatDate, formatINR, todayISO } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface VendorsPageProps {
  searchQuery: string;
  openCreateSignal: number;
}

type VendorTab = 'directory' | 'work_records' | 'material_check';

const TRADES = [
  'RCC Contractor',
  'RMC & Masonry Supplier',
  'Electrician & Wire Supplier',
  'Plumber & Pipe Supplier',
  'Steel & Cement Supplier',
  'Tiles & Sanitary',
  'Painting & Waterproofing',
  'General Material Vendor',
];

export const VendorsPage: React.FC<VendorsPageProps> = ({ searchQuery, openCreateSignal }) => {
  const {
    state,
    can,
    addVendor,
    updateVendor,
    deleteVendor,
    addWorkRecord,
    updateWorkRecord,
    deleteWorkRecord,
    addStockTransaction,
  } = useApp();

  const [tab, setTab] = useState<VendorTab>('directory');
  const [typeFilter, setTypeFilter] = useState<'ALL' | PartyType>('ALL');
  const [reqOverrides, setReqOverrides] = useState<Record<string, number>>({});

  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<VendorContractor | null>(null);
  const [profileVendor, setProfileVendor] = useState<VendorContractor | null>(null);

  const [workModalOpen, setWorkModalOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<ContractorWorkRecord | null>(null);

  const [quickOrderModal, setQuickOrderModal] = useState<{
    materialId: string;
    vendorId: string;
    suggestedQty: number;
    unitPrice: number;
  } | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'vendor' | 'work';
    id: string;
    label: string;
  } | null>(null);

  const emptyVendorForm = {
    name: '',
    partyType: 'Vendor' as PartyType,
    trade: TRADES[0],
    contactPerson: '',
    phone: '',
    email: '',
    gstNumber: '',
    address: '',
    paymentTerms: 'Net 15 Days',
    status: 'Active' as 'Active' | 'Inactive',
    suppliedMaterialIds: [] as string[],
    notes: '',
  };
  const [vForm, setVForm] = useState(emptyVendorForm);

  const emptyWorkForm = {
    contractorId: state.vendors.find((v) => v.partyType !== 'Vendor')?.id || state.vendors[0]?.id || '',
    projectId: state.projects[0]?.id || '',
    workTitle: '',
    description: '',
    workArea: '',
    startDate: todayISO(),
    expectedEndDate: todayISO(),
    contractValue: 0,
    progress: 0,
    status: 'Ongoing' as ContractorWorkRecord['status'],
    notes: '',
  };
  const [wForm, setWForm] = useState(emptyWorkForm);

  useEffect(() => {
    if (openCreateSignal > 0 && can('vendors', 'create')) {
      openAddVendor();
    }
  }, [openCreateSignal]);

  const openAddVendor = () => {
    setEditingVendor(null);
    setVForm(emptyVendorForm);
    setVendorModalOpen(true);
  };

  const openEditVendor = (v: VendorContractor) => {
    setEditingVendor(v);
    setVForm({
      name: v.name,
      partyType: v.partyType,
      trade: v.trade,
      contactPerson: v.contactPerson,
      phone: v.phone,
      email: v.email,
      gstNumber: v.gstNumber,
      address: v.address,
      paymentTerms: v.paymentTerms,
      status: v.status,
      suppliedMaterialIds: v.suppliedMaterialIds,
      notes: v.notes,
    });
    setVendorModalOpen(true);
  };

  const handleSaveVendor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vForm.name.trim()) return;
    if (editingVendor) {
      updateVendor({ ...editingVendor, ...vForm });
    } else {
      addVendor(vForm);
    }
    setVendorModalOpen(false);
  };

  const handleSaveWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wForm.workTitle.trim()) return;
    if (editingWork) {
      updateWorkRecord({ ...editingWork, ...wForm });
    } else {
      addWorkRecord(wForm);
    }
    setWorkModalOpen(false);
  };

  const toggleMaterialForVendor = (matId: string) => {
    setVForm((prev) => ({
      ...prev,
      suppliedMaterialIds: prev.suppliedMaterialIds.includes(matId)
        ? prev.suppliedMaterialIds.filter((id) => id !== matId)
        : [...prev.suppliedMaterialIds, matId],
    }));
  };

  const vendorFinancials = (vendorId: string) => {
    const vBills = state.bills.filter((b) => b.partyId === vendorId);
    const totalBilled = vBills.reduce((s, b) => s + b.totalAmount, 0);
    const totalPaid = state.billPayments
      .filter((p) => p.partyId === vendorId)
      .reduce((s, p) => s + p.amount, 0);
    return { totalBilled, totalPaid, pending: Math.max(0, totalBilled - totalPaid), billsCount: vBills.length };
  };

  const filteredVendors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.vendors.filter((v) => {
      const matchType = typeFilter === 'ALL' || v.partyType === typeFilter || v.partyType === 'Both';
      const matchQ =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.trade.toLowerCase().includes(q) ||
        v.contactPerson.toLowerCase().includes(q);
      return matchType && matchQ;
    });
  }, [state.vendors, typeFilter, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Vendors & Contractors</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Manage suppliers, electricians, plumbers, RCC contractors, work logs, material availability & payment history.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {can('vendors', 'create') && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingWork(null);
                  setWForm(emptyWorkForm);
                  setWorkModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-white border border-black/10 text-[#1A120F] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Wrench className="w-3.5 h-3.5" /> Log Contractor Work
              </button>
              <button
                type="button"
                onClick={openAddVendor}
                className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Vendor / Contractor
              </button>
            </>
          )}
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-full bg-white p-1 border border-black/5 shadow-xs gap-1">
          {[
            { id: 'directory', label: `Directory (${state.vendors.length})` },
            { id: 'work_records', label: `Contractor Work Records (${state.workRecords.length})` },
            { id: 'material_check', label: 'Material Requirement & Availability' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as VendorTab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/65 hover:text-[#1A120F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'directory' && (
          <div className="inline-flex rounded-full bg-white p-1 border border-black/5 gap-1">
            {(['ALL', 'Vendor', 'Contractor'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTypeFilter(tp)}
                className={`px-3 py-1 rounded-full text-xs font-semibold ${
                  typeFilter === tp ? 'bg-[#6DB6F4] text-[#1A120F]' : 'text-[#1A120F]/60'
                }`}
              >
                {tp === 'ALL' ? 'All' : `${tp}s`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: DIRECTORY CARDS */}
      {tab === 'directory' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredVendors.map((v) => {
            const fin = vendorFinancials(v.id);
            const suppliedMats = state.materials.filter((m) => v.suppliedMaterialIds.includes(m.id));
            return (
              <div
                key={v.id}
                className="rounded-[24px] bg-white p-5 border border-black/5 shadow-card flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-[#1A120F] text-[#6DB6F4] flex items-center justify-center font-bold shrink-0">
                        <HardHat className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-[#1A120F] leading-snug">{v.name}</h3>
                        <div className="text-xs text-[#1A120F]/55">{v.trade}</div>
                      </div>
                    </div>
                    <Badge tone={v.partyType === 'Contractor' ? 'dark' : v.partyType === 'Both' ? 'sky' : 'neutral'}>
                      {v.partyType}
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-[#1A120F]/70">
                    <div className="flex items-center justify-between">
                      <span className="text-[#1A120F]/50">Contact:</span>
                      <span className="font-semibold">{v.contactPerson}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#1A120F]/50">Phone:</span>
                      <span className="font-medium inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-[#3592E8]" /> {v.phone}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#1A120F]/50">Terms:</span>
                      <span>{v.paymentTerms}</span>
                    </div>
                  </div>

                  {suppliedMats.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {suppliedMats.slice(0, 3).map((m) => (
                        <span
                          key={m.id}
                          className="px-2 py-0.5 rounded-full bg-[#F6F7F9] text-[10.5px] font-medium text-[#1A120F]/75"
                        >
                          {m.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#F6F7F9] text-center">
                    <div>
                      <div className="text-[10px] text-[#1A120F]/50">Billed</div>
                      <div className="text-xs font-bold">{formatCompactINR(fin.totalBilled)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#1A120F]/50">Paid</div>
                      <div className="text-xs font-bold text-emerald-700">{formatCompactINR(fin.totalPaid)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#1A120F]/50">Pending</div>
                      <div className={`text-xs font-bold ${fin.pending > 0 ? 'text-red-600' : 'text-[#1A120F]'}`}>
                        {formatCompactINR(fin.pending)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-black/5">
                  <Badge tone={v.status === 'Active' ? 'success' : 'neutral'}>{v.status}</Badge>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setProfileVendor(v)}
                      className="px-3 py-1.5 rounded-full bg-[#6DB6F4]/15 hover:bg-[#6DB6F4]/30 text-[#1E75C4] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> 360° View
                    </button>
                    {can('vendors', 'edit') && (
                      <button
                        type="button"
                        onClick={() => openEditVendor(v)}
                        className="p-1.5 rounded-full hover:bg-black/5 text-[#1A120F]/65"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                    {can('vendors', 'delete') && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ type: 'vendor', id: v.id, label: v.name })}
                        className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: CONTRACTOR WORK RECORDS */}
      {tab === 'work_records' && (
        <div className="rounded-[24px] bg-white border border-black/5 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                  <th className="py-3.5 px-4">Work Title & Area</th>
                  <th className="py-3.5 px-4">Contractor</th>
                  <th className="py-3.5 px-4">Project</th>
                  <th className="py-3.5 px-4">Timeline</th>
                  <th className="py-3.5 px-4 text-right">Contract Value</th>
                  <th className="py-3.5 px-4">Progress</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {state.workRecords.map((w) => {
                  const con = state.vendors.find((v) => v.id === w.contractorId);
                  const proj = state.projects.find((p) => p.id === w.projectId);
                  return (
                    <tr key={w.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3.5 px-4 min-w-[210px] max-w-[260px]">
                        <div className="font-bold text-[#1A120F] text-xs truncate" title={w.workTitle}>{w.workTitle}</div>
                        <div className="text-[11px] text-[#1A120F]/55 truncate">{w.workArea}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold min-w-[160px] max-w-[200px] truncate" title={con?.name}>{con?.name || '—'}</td>
                      <td className="py-3.5 px-4 text-xs text-[#1A120F]/70 whitespace-nowrap">{proj?.name || '—'}</td>
                      <td className="py-3.5 px-4 text-[11px] text-[#1A120F]/65 whitespace-nowrap">
                        {formatDate(w.startDate)} → {formatDate(w.expectedEndDate)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-bold whitespace-nowrap">{formatINR(w.contractValue)}</td>
                      <td className="py-3.5 px-4 min-w-[130px] whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[#EBECEF] overflow-hidden">
                            <div className="h-full bg-[#6DB6F4]" style={{ width: `${w.progress}%` }} />
                          </div>
                          <span className="text-[11px] font-bold">{w.progress}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={w.status === 'Completed' ? 'success' : w.status === 'Ongoing' ? 'sky' : 'warning'}>
                          {w.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {can('vendors', 'edit') && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWork(w);
                                setWForm({
                                  contractorId: w.contractorId,
                                  projectId: w.projectId,
                                  workTitle: w.workTitle,
                                  description: w.description,
                                  workArea: w.workArea,
                                  startDate: w.startDate,
                                  expectedEndDate: w.expectedEndDate,
                                  contractValue: w.contractValue,
                                  progress: w.progress,
                                  status: w.status,
                                  notes: w.notes,
                                });
                                setWorkModalOpen(true);
                              }}
                              className="p-1.5 rounded-full hover:bg-black/5"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {can('vendors', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'work', id: w.id, label: w.workTitle })}
                              className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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

      {/* TAB 3: MATERIAL REQUIREMENT & AVAILABILITY CHECK */}
      {tab === 'material_check' && (
        <div className="rounded-[24px] bg-white p-6 border border-black/5 shadow-card space-y-4">
          <div>
            <h3 className="text-base font-bold text-[#1A120F]">Material Requirement & Vendor Availability Check</h3>
            <p className="text-xs text-[#1A120F]/55">
              Compare current site stock against minimum requirements and immediately raise a purchase stock-in from the assigned vendor.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                  <th className="py-3 px-4">Material</th>
                  <th className="py-3 px-4 text-right">Available</th>
                  <th className="py-3 px-4 text-right">Required Qty (Editable)</th>
                  <th className="py-3 px-4 text-right">Shortfall</th>
                  <th className="py-3 px-4">Assigned Vendor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Quick Reorder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {state.materials.map((m) => {
                  const vendor = state.vendors.find((v) => v.id === m.preferredVendorId);
                  const requiredQty = reqOverrides[m.id] ?? m.minStockLevel;
                  const shortfall = Math.max(0, requiredQty - m.currentStock);
                  const isLow = shortfall > 0 || m.currentStock <= m.minStockLevel;
                  return (
                    <tr key={m.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3 px-4 min-w-[200px] max-w-[250px]">
                        <div className="font-bold text-[#1A120F] truncate" title={m.name}>{m.name}</div>
                        <div className="text-[#1A120F]/50 truncate">{m.size} • {m.color}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold whitespace-nowrap">{m.currentStock} {m.unit}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <input
                            type="number"
                            min={0}
                            value={requiredQty}
                            onChange={(e) =>
                              setReqOverrides((prev) => ({ ...prev, [m.id]: Number(e.target.value) }))
                            }
                            className="w-20 px-2 py-1 rounded-lg bg-[#F6F7F9] border border-black/10 text-right text-xs font-semibold"
                          />
                          <span className="text-[#1A120F]/55">{m.unit}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-red-600 whitespace-nowrap">
                        {shortfall > 0 ? `${shortfall} ${m.unit}` : '0'}
                      </td>
                      <td className="py-3 px-4 min-w-[170px] max-w-[220px]">
                        <div className="font-semibold text-[#1A120F] truncate">{vendor?.name || 'Unassigned'}</div>
                        <div className="text-[#1A120F]/55 whitespace-nowrap">{vendor?.phone}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isLow ? <Badge tone="danger">Reorder Needed</Badge> : <Badge tone="success">Sufficient</Badge>}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {can('inventory', 'create') && (
                          <button
                            type="button"
                            onClick={() =>
                              setQuickOrderModal({
                                materialId: m.id,
                                vendorId: vendor?.id || state.vendors[0]?.id || '',
                                suggestedQty: shortfall > 0 ? shortfall : m.minStockLevel,
                                unitPrice: m.unitPrice,
                              })
                            }
                            className="px-3 py-1.5 rounded-full bg-[#1A120F] text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                          >
                            <ShoppingCart className="w-3 h-3" /> Receive Stock
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VENDOR ADD/EDIT MODAL */}
      <Modal
        open={vendorModalOpen}
        onClose={() => setVendorModalOpen(false)}
        title={editingVendor ? 'Edit Vendor / Contractor' : 'Add Vendor / Contractor Profile'}
      >
        <form onSubmit={handleSaveVendor} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Business / Firm Name *</label>
              <input
                required
                value={vForm.name}
                onChange={(e) => setVForm({ ...vForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Party Type</label>
              <select
                value={vForm.partyType}
                onChange={(e) => setVForm({ ...vForm, partyType: e.target.value as PartyType })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Vendor">Material Vendor / Supplier</option>
                <option value="Contractor">Site / Labor Contractor</option>
                <option value="Both">Both (Vendor & Contractor)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Trade / Specialty</label>
              <select
                value={vForm.trade}
                onChange={(e) => setVForm({ ...vForm, trade: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {TRADES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Contact Person *</label>
              <input
                required
                value={vForm.contactPerson}
                onChange={(e) => setVForm({ ...vForm, contactPerson: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Phone *</label>
              <input
                required
                value={vForm.phone}
                onChange={(e) => setVForm({ ...vForm, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Email</label>
              <input
                type="email"
                value={vForm.email}
                onChange={(e) => setVForm({ ...vForm, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">GST / PAN Number</label>
              <input
                value={vForm.gstNumber}
                onChange={(e) => setVForm({ ...vForm, gstNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Payment Terms</label>
              <input
                value={vForm.paymentTerms}
                onChange={(e) => setVForm({ ...vForm, paymentTerms: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Status</label>
              <select
                value={vForm.status}
                onChange={(e) => setVForm({ ...vForm, status: e.target.value as 'Active' | 'Inactive' })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Address</label>
              <input
                value={vForm.address}
                onChange={(e) => setVForm({ ...vForm, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1.5">
                Supplied Materials (Vendor-wise Material Mapping)
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-xl bg-[#F6F7F9]">
                {state.materials.map((m) => {
                  const checked = vForm.suppliedMaterialIds.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleMaterialForVendor(m.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                        checked
                          ? 'bg-[#1A120F] text-white border-[#1A120F]'
                          : 'bg-white text-[#1A120F]/70 border-black/10'
                      }`}
                    >
                      {checked ? '✓ ' : '+ '}
                      {m.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setVendorModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              {editingVendor ? 'Save Profile' : 'Create Profile'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CONTRACTOR WORK RECORD MODAL */}
      <Modal
        open={workModalOpen}
        onClose={() => setWorkModalOpen(false)}
        title={editingWork ? 'Edit Contractor Work Record' : 'Log Contractor Work Assignment'}
      >
        <form onSubmit={handleSaveWork} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Contractor *</label>
              <select
                required
                value={wForm.contractorId}
                onChange={(e) => setWForm({ ...wForm, contractorId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name} ({v.trade})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Project *</label>
              <select
                required
                value={wForm.projectId}
                onChange={(e) => setWForm({ ...wForm, projectId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Work Title *</label>
              <input
                required
                value={wForm.workTitle}
                onChange={(e) => setWForm({ ...wForm, workTitle: e.target.value })}
                placeholder="e.g. Wing A Plastering & Waterproofing"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Work Area / Floor</label>
              <input
                value={wForm.workArea}
                onChange={(e) => setWForm({ ...wForm, workArea: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Contract Value (₹)</label>
              <input
                type="number"
                min={0}
                value={wForm.contractValue}
                onChange={(e) => setWForm({ ...wForm, contractValue: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Start Date</label>
              <input
                type="date"
                value={wForm.startDate}
                onChange={(e) => setWForm({ ...wForm, startDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Expected End Date</label>
              <input
                type="date"
                value={wForm.expectedEndDate}
                onChange={(e) => setWForm({ ...wForm, expectedEndDate: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Progress (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={wForm.progress}
                onChange={(e) => setWForm({ ...wForm, progress: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Status</label>
              <select
                value={wForm.status}
                onChange={(e) => setWForm({ ...wForm, status: e.target.value as ContractorWorkRecord['status'] })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Planned">Planned</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="On Hold">On Hold</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setWorkModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Work Record
            </button>
          </div>
        </form>
      </Modal>

      {/* VENDOR 360 PROFILE MODAL */}
      <Modal
        open={Boolean(profileVendor)}
        onClose={() => setProfileVendor(null)}
        title={profileVendor?.name || ''}
        subtitle={`${profileVendor?.partyType} • ${profileVendor?.trade} • GST: ${profileVendor?.gstNumber || 'N/A'}`}
        maxWidth="xl"
      >
        {profileVendor && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#F6F7F9]">
                <div className="text-[#1A120F]/50">Contact Details</div>
                <div className="font-bold mt-1">{profileVendor.contactPerson}</div>
                <div>{profileVendor.phone} • {profileVendor.email}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F6F7F9]">
                <div className="text-[#1A120F]/50">Address & Terms</div>
                <div className="font-semibold mt-1">{profileVendor.address}</div>
                <div className="text-[#1E75C4] font-semibold mt-0.5">{profileVendor.paymentTerms}</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#1A120F] text-white">
                <div className="text-white/60">Pending Balance</div>
                <div className="text-xl font-bold text-[#6DB6F4] mt-1">
                  {formatINR(vendorFinancials(profileVendor.id).pending)}
                </div>
                <div className="text-[11px] text-white/60">
                  Paid {formatINR(vendorFinancials(profileVendor.id).totalPaid)} of {formatINR(vendorFinancials(profileVendor.id).totalBilled)}
                </div>
              </div>
            </div>

            {/* Supplied Materials */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A120F]/55 mb-2 flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5" /> Vendor-wise Material Records
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {state.materials
                  .filter((m) => profileVendor.suppliedMaterialIds.includes(m.id) || m.preferredVendorId === profileVendor.id)
                  .map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-[#F6F7F9] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold">{m.name}</div>
                        <div className="text-[#1A120F]/55">{m.size} • Rate {formatINR(m.unitPrice)}/{m.unit}</div>
                      </div>
                      <Badge tone={m.currentStock <= m.minStockLevel ? 'danger' : 'success'}>
                        {m.currentStock} {m.unit}
                      </Badge>
                    </div>
                  ))}
                {state.materials.filter((m) => profileVendor.suppliedMaterialIds.includes(m.id) || m.preferredVendorId === profileVendor.id).length === 0 && (
                  <div className="text-xs text-[#1A120F]/45">No materials mapped to this party.</div>
                )}
              </div>
            </div>

            {/* Contractor Work & Transactions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A120F]/55 mb-2">
                  Work Records & Stock Movements
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {state.workRecords
                    .filter((w) => w.contractorId === profileVendor.id)
                    .map((w) => (
                      <div key={w.id} className="p-3 rounded-xl bg-[#F6F7F9] text-xs">
                        <div className="font-bold">{w.workTitle}</div>
                        <div className="text-[#1A120F]/60">
                          {w.progress}% • Value {formatINR(w.contractValue)}
                        </div>
                      </div>
                    ))}
                  {state.stockTransactions
                    .filter((t) => t.vendorId === profileVendor.id || t.contractorId === profileVendor.id)
                    .map((t) => {
                      const mat = state.materials.find((m) => m.id === t.materialId);
                      return (
                        <div key={t.id} className="p-3 rounded-xl bg-[#F6F7F9] text-xs flex justify-between">
                          <div>
                            <div className="font-semibold">{mat?.name} ({t.type})</div>
                            <div className="text-[#1A120F]/55">{formatDate(t.date)} • {t.invoiceOrChallanNo}</div>
                          </div>
                          <div className="font-bold">{t.quantity} {mat?.unit}</div>
                        </div>
                      );
                    })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A120F]/55 mb-2">
                  Bills, Invoices & Payment History
                </h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {state.bills
                    .filter((b) => b.partyId === profileVendor.id)
                    .map((b) => {
                      const bPaid = state.billPayments
                        .filter((p) => p.billId === b.id)
                        .reduce((s, p) => s + p.amount, 0);
                      const bBal = Math.max(0, b.totalAmount - bPaid);
                      return (
                        <div key={b.id} className="p-3 rounded-xl bg-[#F6F7F9] text-xs flex justify-between items-center">
                          <div>
                            <div className="font-bold text-[#1A120F]">{b.billNumber} • {b.billingMonth}</div>
                            <div className="text-[#1A120F]/55">{b.title}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">{formatINR(b.totalAmount)}</div>
                            <div className={`text-[11px] font-semibold ${bBal > 0 ? 'text-red-600' : 'text-emerald-700'}`}>
                              {bBal > 0 ? `Due ${formatINR(bBal)}` : 'Paid'}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  {state.billPayments
                    .filter((p) => p.partyId === profileVendor.id)
                    .map((p) => (
                      <div key={p.id} className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs flex justify-between">
                        <div>
                          <div className="font-bold text-emerald-900">{formatINR(p.amount)} Paid</div>
                          <div className="text-emerald-800/70">{formatDate(p.paymentDate)} • {p.paymentMode} ({p.referenceNo})</div>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      </div>
                    ))}
                  {state.bills.filter((b) => b.partyId === profileVendor.id).length === 0 &&
                    state.billPayments.filter((p) => p.partyId === profileVendor.id).length === 0 && (
                    <div className="text-xs text-[#1A120F]/45">No bills or payments recorded yet.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* QUICK REORDER MODAL */}
      <Modal
        open={Boolean(quickOrderModal)}
        onClose={() => setQuickOrderModal(null)}
        title="Receive Material Stock from Vendor"
        maxWidth="sm"
      >
        {quickOrderModal && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addStockTransaction({
                materialId: quickOrderModal.materialId,
                type: 'IN',
                quantity: quickOrderModal.suggestedQty,
                unitPrice: quickOrderModal.unitPrice,
                totalAmount: quickOrderModal.suggestedQty * quickOrderModal.unitPrice,
                vendorId: quickOrderModal.vendorId,
                projectId: state.projects[0]?.id,
                invoiceOrChallanNo: `PO-REC-${Date.now().toString().slice(-4)}`,
                date: todayISO(),
                remarks: 'Replenished via Material Availability Check',
              });
              setQuickOrderModal(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold mb-1">Vendor</label>
              <select
                value={quickOrderModal.vendorId}
                onChange={(e) => setQuickOrderModal({ ...quickOrderModal, vendorId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Quantity to Receive</label>
              <input
                type="number"
                min={1}
                value={quickOrderModal.suggestedQty}
                onChange={(e) => setQuickOrderModal({ ...quickOrderModal, suggestedQty: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setQuickOrderModal(null)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
                Confirm Stock In
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Removal"
        message={`Delete "${confirmDelete?.label}"?`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'vendor') deleteVendor(confirmDelete.id);
          if (confirmDelete.type === 'work') deleteWorkRecord(confirmDelete.id);
        }}
      />
    </div>
  );
};
