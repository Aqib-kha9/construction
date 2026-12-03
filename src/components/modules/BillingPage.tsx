import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  FileText,
  Paperclip,
  Plus,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  BillAttachment,
  BillLineItem,
  BillPayment,
  BillRecord,
  PaymentMode,
  StaffMember,
  StaffPayment,
} from '../../types/domain';
import { currentMonthISO, formatCompactINR, formatDate, formatINR, todayISO, uid } from '../../utils/format';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface BillingPageProps {
  searchQuery: string;
  openCreateSignal: number;
}

type BillingTab = 'bills' | 'pending' | 'payments' | 'staff';

export const BillingPage: React.FC<BillingPageProps> = ({ searchQuery, openCreateSignal }) => {
  const {
    state,
    can,
    addBill,
    updateBill,
    deleteBill,
    addBillPayment,
    updateBillPayment,
    deleteBillPayment,
    addStaff,
    updateStaff,
    deleteStaff,
    addStaffPayment,
    updateStaffPayment,
    deleteStaffPayment,
  } = useApp();

  const [tab, setTab] = useState<BillingTab>('bills');
  const [partyFilter, setPartyFilter] = useState<string>('all');

  // Modals
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<BillRecord | null>(null);
  const [viewingBill, setViewingBill] = useState<BillRecord | null>(null);

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<BillPayment | null>(null);
  const [payTargetBill, setPayTargetBill] = useState<BillRecord | null>(null);

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);

  const [spayModalOpen, setSpayModalOpen] = useState(false);
  const [editingSpay, setEditingSpay] = useState<StaffPayment | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'bill' | 'payment' | 'staff' | 'spay';
    id: string;
    label: string;
  } | null>(null);

  // Bill Form State
  const [billForm, setBillForm] = useState({
    billNumber: '',
    billDate: todayISO(),
    dueDate: todayISO(),
    billingMonth: currentMonthISO(),
    partyType: 'Contractor' as 'Vendor' | 'Contractor',
    partyId: state.vendors[0]?.id || '',
    projectId: state.projects[0]?.id || '',
    workRecordId: '',
    title: '',
    otherAdjustments: 0,
    previousPaid: 0,
    notes: '',
    attachment: undefined as BillAttachment | undefined,
  });
  const [lineItems, setLineItems] = useState<BillLineItem[]>([
    { id: uid('li'), description: '', quantity: 1, unit: 'Job', rate: 0, amount: 0 },
  ]);

  // Payment Form State
  const [payForm, setPayForm] = useState({
    amount: 0,
    paymentDate: todayISO(),
    paymentMode: 'Bank Transfer' as PaymentMode,
    referenceNo: '',
    remarks: '',
  });

  // Staff Member Form
  const [staffForm, setStaffForm] = useState({
    name: '',
    designation: '',
    department: 'Engineering',
    phone: '',
    email: '',
    monthlySalary: 30000,
    joinDate: todayISO(),
    status: 'Active' as 'Active' | 'Inactive',
  });

  // Staff Payment Form
  const [spayForm, setSpayForm] = useState({
    staffId: state.staff[0]?.id || '',
    month: currentMonthISO(),
    baseAmount: state.staff[0]?.monthlySalary || 30000,
    bonusOrOvertime: 0,
    deductionOrAdvance: 0,
    paidAmount: 0,
    status: 'Pending' as StaffPayment['status'],
    paymentDate: todayISO(),
    paymentMode: 'Bank Transfer' as PaymentMode,
    referenceNo: '',
    remarks: '',
  });

  useEffect(() => {
    if (openCreateSignal > 0 && can('billing', 'create')) {
      openAddBill();
    }
  }, [openCreateSignal]);

  const getBillMetrics = (bill: BillRecord) => {
    const paid = state.billPayments
      .filter((p) => p.billId === bill.id)
      .reduce((s, p) => s + p.amount, 0);
    const balance = Math.max(0, bill.totalAmount - paid);
    const status: 'Paid' | 'Partial' | 'Unpaid' =
      balance === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';
    return { paid, balance, status };
  };

  const openAddBill = () => {
    setEditingBill(null);
    setBillForm({
      billNumber: `BILL-${Date.now().toString().slice(-4)}`,
      billDate: todayISO(),
      dueDate: todayISO(),
      billingMonth: currentMonthISO(),
      partyType: 'Contractor',
      partyId: state.vendors.find((v) => v.partyType !== 'Vendor')?.id || state.vendors[0]?.id || '',
      projectId: state.projects[0]?.id || '',
      workRecordId: '',
      title: '',
      otherAdjustments: 0,
      previousPaid: 0,
      notes: '',
      attachment: undefined,
    });
    setLineItems([{ id: uid('li'), description: '', quantity: 1, unit: 'Sq.ft', rate: 0, amount: 0 }]);
    setBillModalOpen(true);
  };

  const openEditBill = (b: BillRecord) => {
    setEditingBill(b);
    setBillForm({
      billNumber: b.billNumber,
      billDate: b.billDate,
      dueDate: b.dueDate,
      billingMonth: b.billingMonth,
      partyType: b.partyType,
      partyId: b.partyId,
      projectId: b.projectId,
      workRecordId: b.workRecordId || '',
      title: b.title,
      otherAdjustments: b.otherAdjustments,
      previousPaid: 0,
      notes: b.notes,
      attachment: b.attachment,
    });
    setLineItems(b.lineItems.length > 0 ? b.lineItems : [{ id: uid('li'), description: b.title, quantity: 1, unit: 'Job', rate: b.totalAmount, amount: b.totalAmount }]);
    setBillModalOpen(true);
  };

  const computedBillSubtotal = lineItems.reduce((s, li) => s + li.quantity * li.rate, 0);
  const computedBillTotal = Math.max(0, computedBillSubtotal + Number(billForm.otherAdjustments || 0));

  const handleBillFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBillForm((prev) => ({
        ...prev,
        attachment: {
          name: file.name,
          size: file.size,
          type: file.type,
          dataUrl: String(reader.result || ''),
        },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedItems = lineItems.map((li) => ({
      ...li,
      amount: li.quantity * li.rate,
    }));
    const { previousPaid, ...billRest } = billForm;
    const payload = {
      ...billRest,
      workRecordId: billForm.workRecordId || undefined,
      lineItems: cleanedItems,
      totalAmount: computedBillTotal,
    };
    if (editingBill) {
      updateBill({ ...editingBill, ...payload });
    } else {
      const newBillId = addBill(payload);
      if (Number(previousPaid) > 0) {
        addBillPayment({
          billId: newBillId,
          partyId: billForm.partyId,
          amount: Number(previousPaid),
          paymentDate: billForm.billDate,
          paymentMode: 'Bank Transfer',
          referenceNo: `ADV-${billForm.billNumber}`,
          remarks: 'Previous / Advance payment recorded with bill',
        });
      }
    }
    setBillModalOpen(false);
  };

  const openRecordPayment = (bill: BillRecord) => {
    const { balance } = getBillMetrics(bill);
    setEditingPayment(null);
    setPayTargetBill(bill);
    setPayForm({
      amount: balance,
      paymentDate: todayISO(),
      paymentMode: 'Bank Transfer',
      referenceNo: `TXN-${Date.now().toString().slice(-5)}`,
      remarks: '',
    });
    setPayModalOpen(true);
  };

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTargetBill) return;
    if (editingPayment) {
      updateBillPayment({
        ...editingPayment,
        ...payForm,
        amount: Number(payForm.amount),
      });
    } else {
      addBillPayment({
        billId: payTargetBill.id,
        partyId: payTargetBill.partyId,
        amount: Number(payForm.amount),
        paymentDate: payForm.paymentDate,
        paymentMode: payForm.paymentMode,
        referenceNo: payForm.referenceNo,
        remarks: payForm.remarks,
      });
    }
    setPayModalOpen(false);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingStaff) {
      updateStaff({ ...editingStaff, ...staffForm });
    } else {
      addStaff(staffForm);
    }
    setStaffModalOpen(false);
  };

  const spayNet =
    Number(spayForm.baseAmount) + Number(spayForm.bonusOrOvertime) - Number(spayForm.deductionOrAdvance);

  const handleSaveStaffPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const netAmount = Math.max(0, spayNet);
    const paidAmount = Number(spayForm.paidAmount);
    const status: StaffPayment['status'] =
      paidAmount >= netAmount ? 'Paid' : paidAmount > 0 ? 'Partial' : 'Pending';
    const payload = {
      ...spayForm,
      netAmount,
      paidAmount,
      status,
    };
    if (editingSpay) {
      updateStaffPayment({ ...editingSpay, ...payload });
    } else {
      addStaffPayment(payload);
    }
    setSpayModalOpen(false);
  };

  const summary = useMemo(() => {
    const totalBilled = state.bills.reduce((s, b) => s + b.totalAmount, 0);
    const totalPaid = state.billPayments.reduce((s, p) => s + p.amount, 0);
    const pendingPayables = Math.max(0, totalBilled - totalPaid);
    const staffNet = state.staffPayments.reduce((s, p) => s + p.netAmount, 0);
    const staffPaid = state.staffPayments.reduce((s, p) => s + p.paidAmount, 0);
    return { totalBilled, totalPaid, pendingPayables, staffNet, staffPaid };
  }, [state.bills, state.billPayments, state.staffPayments]);

  const filteredBills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.bills.filter((b) => {
      const { balance } = getBillMetrics(b);
      if (tab === 'pending' && balance <= 0) return false;
      if (partyFilter !== 'all' && b.partyId !== partyFilter) return false;
      if (!q) return true;
      const party = state.vendors.find((v) => v.id === b.partyId);
      return (
        b.billNumber.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        party?.name.toLowerCase().includes(q)
      );
    });
  }, [state.bills, state.billPayments, tab, partyFilter, searchQuery, state.vendors]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Billing & Payment Management</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Upload contractor & vendor bills, calculate work-wise totals, record payments, track balances & manage staff payroll.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('billing', 'create') && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingStaff(null);
                  setStaffForm({
                    name: '',
                    designation: '',
                    department: 'Engineering',
                    phone: '',
                    email: '',
                    monthlySalary: 32000,
                    joinDate: todayISO(),
                    status: 'Active',
                  });
                  setStaffModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-white border border-black/10 text-[#1A120F] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" /> Add Staff
              </button>
              <button
                type="button"
                onClick={() => {
                  const first = state.staff[0];
                  setEditingSpay(null);
                  setSpayForm({
                    staffId: first?.id || '',
                    month: currentMonthISO(),
                    baseAmount: first?.monthlySalary || 30000,
                    bonusOrOvertime: 0,
                    deductionOrAdvance: 0,
                    paidAmount: first?.monthlySalary || 30000,
                    status: 'Paid',
                    paymentDate: todayISO(),
                    paymentMode: 'Bank Transfer',
                    referenceNo: `SAL-${Date.now().toString().slice(-4)}`,
                    remarks: '',
                  });
                  setSpayModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-[#6DB6F4] hover:bg-[#52a6ef] text-[#1A120F] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" /> Staff Payment
              </button>
              <button
                type="button"
                onClick={openAddBill}
                className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Upload / Create Bill
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Total Billed Amount</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{formatCompactINR(summary.totalBilled)}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">{state.bills.length} contractor & vendor bills</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Total Paid</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{formatCompactINR(summary.totalPaid)}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">{state.billPayments.length} payment vouchers</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Pending Balance</div>
          <div className="text-2xl font-bold text-red-600 mt-1">{formatCompactINR(summary.pendingPayables)}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">Outstanding vendor/contractor dues</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Staff Payroll</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{formatCompactINR(summary.staffPaid)}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">
            of {formatCompactINR(summary.staffNet)} net payable
          </div>
        </div>
      </div>

      {/* Sub-tabs & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-full bg-white p-1 border border-black/5 shadow-xs gap-1">
          {[
            { id: 'bills', label: `All Bills (${state.bills.length})` },
            { id: 'pending', label: 'Pending Payments' },
            { id: 'payments', label: `Payment History (${state.billPayments.length})` },
            { id: 'staff', label: `Staff Payroll (${state.staff.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as BillingTab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/65 hover:text-[#1A120F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(tab === 'bills' || tab === 'pending' || tab === 'payments') && (
          <select
            value={partyFilter}
            onChange={(e) => setPartyFilter(e.target.value)}
            className="px-3.5 py-2 rounded-full bg-white border border-black/10 text-xs font-semibold"
          >
            <option value="all">All Contractors & Vendors</option>
            {state.vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* BILLS & PENDING BILLS TABLE */}
      {(tab === 'bills' || tab === 'pending') && (
        <div className="rounded-[24px] bg-white border border-black/5 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                  <th className="py-3.5 px-4">Bill No & Month</th>
                  <th className="py-3.5 px-4">Contractor / Vendor</th>
                  <th className="py-3.5 px-4">Work / Description</th>
                  <th className="py-3.5 px-4 text-right">Bill Amount</th>
                  <th className="py-3.5 px-4 text-right">Paid</th>
                  <th className="py-3.5 px-4 text-right">Balance</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {filteredBills.map((b) => {
                  const party = state.vendors.find((v) => v.id === b.partyId);
                  const proj = state.projects.find((p) => p.id === b.projectId);
                  const { paid, balance, status } = getBillMetrics(b);
                  return (
                    <tr key={b.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-xs text-[#1A120F] flex items-center gap-1.5">
                          {b.billNumber}
                          {b.attachment && <Paperclip className="w-3 h-3 text-[#3592E8]" />}
                        </div>
                        <div className="text-[11px] text-[#1A120F]/50">
                          {b.billingMonth} • Due {formatDate(b.dueDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[180px] max-w-[220px]">
                        <div className="font-semibold text-xs text-[#1A120F] truncate" title={party?.name}>{party?.name || '—'}</div>
                        <div className="text-[11px] text-[#1A120F]/50 truncate">{b.partyType} • {proj?.code}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#1A120F]/75 min-w-[200px] max-w-[250px]">
                        <div className="font-medium truncate" title={b.title}>{b.title}</div>
                        <div className="text-[11px] text-[#1A120F]/50">{b.lineItems.length} line items</div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-bold whitespace-nowrap">{formatINR(b.totalAmount)}</td>
                      <td className="py-3.5 px-4 text-right text-xs font-semibold text-emerald-700 whitespace-nowrap">{formatINR(paid)}</td>
                      <td className="py-3.5 px-4 text-right text-xs font-bold text-red-600 whitespace-nowrap">{formatINR(balance)}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone={status === 'Paid' ? 'success' : status === 'Partial' ? 'sky' : 'danger'}>
                          {status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {balance > 0 && can('billing', 'create') && (
                            <button
                              type="button"
                              onClick={() => openRecordPayment(b)}
                              className="px-3 py-1 rounded-full bg-[#1A120F] text-white text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <CreditCard className="w-3 h-3" /> Pay
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingBill(b)}
                            title="View Bill & Attachment"
                            className="p-1.5 rounded-full hover:bg-black/5"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {can('billing', 'edit') && (
                            <button
                              type="button"
                              onClick={() => openEditBill(b)}
                              className="p-1.5 rounded-full hover:bg-black/5"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {can('billing', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'bill', id: b.id, label: b.billNumber })}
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
                {filteredBills.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-sm text-[#1A120F]/45">
                      No matching bills found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAYMENT HISTORY TAB */}
      {tab === 'payments' && (
        <div className="rounded-[24px] bg-white border border-black/5 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Bill Ref</th>
                  <th className="py-3.5 px-4">Paid To</th>
                  <th className="py-3.5 px-4">Mode & Ref No</th>
                  <th className="py-3.5 px-4 text-right">Amount Paid</th>
                  <th className="py-3.5 px-4">Remarks</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {state.billPayments
                  .filter((p) => partyFilter === 'all' || p.partyId === partyFilter)
                  .map((p) => {
                  const bill = state.bills.find((b) => b.id === p.billId);
                  const party = state.vendors.find((v) => v.id === p.partyId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">{formatDate(p.paymentDate)}</td>
                      <td className="py-3 px-4 text-xs font-bold whitespace-nowrap">{bill?.billNumber || '—'}</td>
                      <td className="py-3 px-4 text-xs min-w-[160px] max-w-[210px] truncate" title={party?.name}>{party?.name || '—'}</td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <Badge tone="sky">{p.paymentMode}</Badge>{' '}
                        <span className="text-[#1A120F]/55 ml-1">{p.referenceNo}</span>
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-bold text-emerald-700 whitespace-nowrap">{formatINR(p.amount)}</td>
                      <td className="py-3 px-4 text-xs text-[#1A120F]/65 min-w-[160px] max-w-[220px] truncate" title={p.remarks}>{p.remarks || '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {can('billing', 'edit') && bill && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPayment(p);
                                setPayTargetBill(bill);
                                setPayForm({
                                  amount: p.amount,
                                  paymentDate: p.paymentDate,
                                  paymentMode: p.paymentMode,
                                  referenceNo: p.referenceNo,
                                  remarks: p.remarks,
                                });
                                setPayModalOpen(true);
                              }}
                              className="p-1.5 rounded-full hover:bg-black/5"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {can('billing', 'delete') && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({ type: 'payment', id: p.id, label: `${formatINR(p.amount)} (${p.referenceNo})` })
                              }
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

      {/* STAFF PAYROLL & DIRECTORY TAB */}
      {tab === 'staff' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Staff Directory */}
          <div className="xl:col-span-5 rounded-[24px] bg-white p-5 border border-black/5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1A120F]">Staff Directory</h3>
              {can('billing', 'create') && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingStaff(null);
                    setStaffForm({
                      name: '',
                      designation: '',
                      department: 'Engineering',
                      phone: '',
                      email: '',
                      monthlySalary: 32000,
                      joinDate: todayISO(),
                      status: 'Active',
                    });
                    setStaffModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#1A120F] text-white text-xs font-semibold"
                >
                  + Add Staff
                </button>
              )}
            </div>
            <div className="space-y-2.5">
              {state.staff.map((st) => (
                <div key={st.id} className="p-3.5 rounded-2xl bg-[#F6F7F9] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-xs text-[#1A120F]">{st.name}</div>
                    <div className="text-[11px] text-[#1A120F]/55">
                      {st.designation} • {st.department}
                    </div>
                    <div className="text-[11px] font-semibold text-[#1E75C4] mt-0.5">
                      Salary: {formatINR(st.monthlySalary)}/mo
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {can('billing', 'edit') && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStaff(st);
                          setStaffForm({
                            name: st.name,
                            designation: st.designation,
                            department: st.department,
                            phone: st.phone,
                            email: st.email,
                            monthlySalary: st.monthlySalary,
                            joinDate: st.joinDate,
                            status: st.status,
                          });
                          setStaffModalOpen(true);
                        }}
                        className="p-1.5 rounded-full hover:bg-white"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {can('billing', 'delete') && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ type: 'staff', id: st.id, label: st.name })}
                        className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Staff Payment Records */}
          <div className="xl:col-span-7 rounded-[24px] bg-white p-5 border border-black/5 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1A120F]">Staff Salary & Payment Records</h3>
              {can('billing', 'create') && (
                <button
                  type="button"
                  onClick={() => {
                    const first = state.staff[0];
                    setEditingSpay(null);
                    setSpayForm({
                      staffId: first?.id || '',
                      month: currentMonthISO(),
                      baseAmount: first?.monthlySalary || 30000,
                      bonusOrOvertime: 0,
                      deductionOrAdvance: 0,
                      paidAmount: first?.monthlySalary || 30000,
                      status: 'Paid',
                      paymentDate: todayISO(),
                      paymentMode: 'Bank Transfer',
                      referenceNo: `SAL-${Date.now().toString().slice(-4)}`,
                      remarks: '',
                    });
                    setSpayModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#6DB6F4] text-[#1A120F] text-xs font-semibold"
                >
                  + Record Salary Payment
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-black/5 bg-[#F6F7F9] text-[10.5px] font-bold uppercase text-[#1A120F]/55">
                    <th className="py-2.5 px-3">Staff & Month</th>
                    <th className="py-2.5 px-3 text-right">Net Payable</th>
                    <th className="py-2.5 px-3 text-right">Paid</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {state.staffPayments.map((sp) => {
                    const st = state.staff.find((x) => x.id === sp.staffId);
                    return (
                      <tr key={sp.id}>
                        <td className="py-3 px-3 min-w-[170px] max-w-[220px]">
                          <div className="font-bold text-[#1A120F] truncate">{st?.name || 'Staff'}</div>
                          <div className="text-[11px] text-[#1A120F]/50 truncate">
                            {sp.month} • {sp.paymentMode} {sp.referenceNo ? `(${sp.referenceNo})` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(sp.netAmount)}</td>
                        <td className="py-3 px-3 text-right font-semibold text-emerald-700 whitespace-nowrap">{formatINR(sp.paidAmount)}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <Badge tone={sp.status === 'Paid' ? 'success' : sp.status === 'Partial' ? 'sky' : 'warning'}>
                            {sp.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {sp.status !== 'Paid' && can('billing', 'edit') && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateStaffPayment({
                                    ...sp,
                                    paidAmount: sp.netAmount,
                                    status: 'Paid',
                                    paymentDate: todayISO(),
                                    referenceNo: sp.referenceNo || `SAL-${Date.now().toString().slice(-4)}`,
                                  })
                                }
                                className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold whitespace-nowrap"
                              >
                                Mark Paid
                              </button>
                            )}
                            {can('billing', 'edit') && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSpay(sp);
                                  setSpayForm({
                                    staffId: sp.staffId,
                                    month: sp.month,
                                    baseAmount: sp.baseAmount,
                                    bonusOrOvertime: sp.bonusOrOvertime,
                                    deductionOrAdvance: sp.deductionOrAdvance,
                                    paidAmount: sp.paidAmount,
                                    status: sp.status,
                                    paymentDate: sp.paymentDate || todayISO(),
                                    paymentMode: sp.paymentMode,
                                    referenceNo: sp.referenceNo,
                                    remarks: sp.remarks,
                                  });
                                  setSpayModalOpen(true);
                                }}
                                className="p-1.5 rounded-full hover:bg-black/5"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {can('billing', 'delete') && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'spay',
                                    id: sp.id,
                                    label: `${st?.name} (${sp.month})`,
                                  })
                                }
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
        </div>
      )}

      {/* CREATE / EDIT BILL MODAL */}
      <Modal
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title={editingBill ? `Edit Bill ${editingBill.billNumber}` : 'Upload & Record Contractor / Vendor Bill'}
        subtitle="Work-wise line items auto-calculate total bill amount"
        maxWidth="xl"
      >
        <form onSubmit={handleSaveBill} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Bill Number *</label>
              <input
                required
                value={billForm.billNumber}
                onChange={(e) => setBillForm({ ...billForm, billNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Billing Month</label>
              <input
                type="month"
                value={billForm.billingMonth}
                onChange={(e) => setBillForm({ ...billForm, billingMonth: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Party Type</label>
              <select
                value={billForm.partyType}
                onChange={(e) => setBillForm({ ...billForm, partyType: e.target.value as 'Vendor' | 'Contractor' })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Contractor">Contractor (RA / Monthly Bill)</option>
                <option value="Vendor">Vendor (Material Supply Invoice)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Vendor / Contractor *</label>
              <select
                required
                value={billForm.partyId}
                onChange={(e) => setBillForm({ ...billForm, partyId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Project *</label>
              <select
                required
                value={billForm.projectId}
                onChange={(e) => setBillForm({ ...billForm, projectId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Due Date</label>
              <input
                type="date"
                value={billForm.dueDate}
                onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Bill Title / Work Summary *</label>
              <input
                required
                value={billForm.title}
                onChange={(e) => setBillForm({ ...billForm, title: e.target.value })}
                placeholder="e.g. Monthly RA Bill #05 — Tower B Plastering"
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Linked Work Record (Optional)</label>
              <select
                value={billForm.workRecordId}
                onChange={(e) => setBillForm({ ...billForm, workRecordId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="">General / Material Bill</option>
                {state.workRecords
                  .filter((w) => w.contractorId === billForm.partyId || w.projectId === billForm.projectId)
                  .map((w) => (
                    <option key={w.id} value={w.id}>{w.workTitle}</option>
                  ))}
              </select>
            </div>
            {!editingBill && (
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold mb-1">
                  Previous / Advance Payment Already Made (₹) — Optional
                </label>
                <input
                  type="number"
                  min={0}
                  value={billForm.previousPaid}
                  onChange={(e) => setBillForm({ ...billForm, previousPaid: Number(e.target.value) })}
                  placeholder="0"
                  className="w-full sm:w-64 px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
            )}
          </div>

          {/* Work-wise Line Items */}
          <div className="rounded-2xl bg-[#F6F7F9] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#1A120F]/65">Work-wise / Material Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setLineItems([...lineItems, { id: uid('li'), description: '', quantity: 1, unit: 'Sq.ft', rate: 0, amount: 0 }])
                }
                className="px-3 py-1 rounded-full bg-white border border-black/10 text-xs font-semibold"
              >
                + Add Line Item
              </button>
            </div>

            {lineItems.map((li, idx) => (
              <div key={li.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  required
                  placeholder="Work / item description"
                  value={li.description}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx] = { ...li, description: e.target.value };
                    setLineItems(next);
                  }}
                  className="col-span-5 px-2.5 py-2 rounded-xl bg-white border border-black/10 text-xs"
                />
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  placeholder="Qty"
                  value={li.quantity}
                  onChange={(e) => {
                    const next = [...lineItems];
                    const q = Number(e.target.value);
                    next[idx] = { ...li, quantity: q, amount: q * li.rate };
                    setLineItems(next);
                  }}
                  className="col-span-2 px-2.5 py-2 rounded-xl bg-white border border-black/10 text-xs"
                />
                <input
                  placeholder="Unit"
                  value={li.unit}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx] = { ...li, unit: e.target.value };
                    setLineItems(next);
                  }}
                  className="col-span-1 px-2 py-2 rounded-xl bg-white border border-black/10 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Rate"
                  value={li.rate}
                  onChange={(e) => {
                    const next = [...lineItems];
                    const r = Number(e.target.value);
                    next[idx] = { ...li, rate: r, amount: li.quantity * r };
                    setLineItems(next);
                  }}
                  className="col-span-2 px-2.5 py-2 rounded-xl bg-white border border-black/10 text-xs"
                />
                <div className="col-span-1 text-right text-xs font-bold">{formatCompactINR(li.quantity * li.rate)}</div>
                <button
                  type="button"
                  onClick={() => lineItems.length > 1 && setLineItems(lineItems.filter((x) => x.id !== li.id))}
                  className="col-span-1 text-red-600 flex justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-black/5 text-xs">
              <div className="flex items-center gap-2">
                <span>Retention / Tax Adjustment (₹):</span>
                <input
                  type="number"
                  value={billForm.otherAdjustments}
                  onChange={(e) => setBillForm({ ...billForm, otherAdjustments: Number(e.target.value) })}
                  className="w-28 px-2.5 py-1 rounded-lg bg-white border border-black/10 text-xs"
                />
              </div>
              <div className="text-sm font-bold text-[#1A120F]">
                Calculated Total: {formatINR(computedBillTotal)}
              </div>
            </div>
          </div>

          {/* Bill Document Upload */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl border border-dashed border-black/20 bg-white">
            <div className="flex items-center gap-2.5 text-xs">
              <Upload className="w-4 h-4 text-[#3592E8]" />
              {billForm.attachment ? (
                <span className="font-semibold text-[#1A120F]">
                  Attached: {billForm.attachment.name}
                </span>
              ) : (
                <span className="text-[#1A120F]/60">Upload Monthly Bill Copy (PDF, PNG, JPG, SVG)</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {billForm.attachment && (
                <button
                  type="button"
                  onClick={() => setBillForm({ ...billForm, attachment: undefined })}
                  className="text-xs text-red-600 font-semibold"
                >
                  Remove
                </button>
              )}
              <label className="px-3.5 py-1.5 rounded-full bg-[#F6F7F9] hover:bg-black/10 text-xs font-semibold cursor-pointer">
                Choose File
                <input type="file" accept="image/*,.pdf" onChange={handleBillFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBillModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              {editingBill ? 'Update Bill' : 'Save Bill'}
            </button>
          </div>
        </form>
      </Modal>

      {/* VIEW BILL & ATTACHMENT MODAL */}
      <Modal
        open={Boolean(viewingBill)}
        onClose={() => setViewingBill(null)}
        title={`Bill ${viewingBill?.billNumber || ''}`}
        subtitle={viewingBill?.title}
        maxWidth="xl"
      >
        {viewingBill && (() => {
          const { paid, balance, status } = getBillMetrics(viewingBill);
          const party = state.vendors.find((v) => v.id === viewingBill.partyId);
          const payments = state.billPayments.filter((p) => p.billId === viewingBill.id);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#F6F7F9]">
                  <div className="text-[#1A120F]/50">Party</div>
                  <div className="font-bold mt-0.5">{party?.name}</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#F6F7F9]">
                  <div className="text-[#1A120F]/50">Total Bill</div>
                  <div className="font-bold text-sm mt-0.5">{formatINR(viewingBill.totalAmount)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50">
                  <div className="text-emerald-700">Paid</div>
                  <div className="font-bold text-sm text-emerald-800 mt-0.5">{formatINR(paid)}</div>
                </div>
                <div className="p-3 rounded-2xl bg-red-50">
                  <div className="text-red-700">Remaining ({status})</div>
                  <div className="font-bold text-sm text-red-700 mt-0.5">{formatINR(balance)}</div>
                </div>
              </div>

              {viewingBill.attachment && (
                <div className="rounded-2xl border border-black/10 p-3 bg-[#F6F7F9]">
                  <div className="flex items-center justify-between mb-2 text-xs">
                    <span className="font-bold inline-flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-[#3592E8]" /> {viewingBill.attachment.name}
                    </span>
                    <a
                      href={viewingBill.attachment.dataUrl}
                      download={viewingBill.attachment.name}
                      className="text-[#1E75C4] font-semibold underline"
                    >
                      Download Bill Copy
                    </a>
                  </div>
                  {viewingBill.attachment.type.startsWith('image/') ? (
                    <img
                      src={viewingBill.attachment.dataUrl}
                      alt={viewingBill.attachment.name}
                      className="max-h-64 rounded-xl mx-auto border border-black/5 bg-white"
                    />
                  ) : (
                    <div className="text-xs text-[#1A120F]/65 p-4 bg-white rounded-xl text-center">
                      PDF Document attached — click "Download Bill Copy" above to open.
                    </div>
                  )}
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold uppercase text-[#1A120F]/55 mb-2">Previous Payments Recorded</h4>
                <div className="space-y-2">
                  {payments.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-[#F6F7F9] flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold">{formatDate(p.paymentDate)}</span> • {p.paymentMode} ({p.referenceNo})
                        <div className="text-[#1A120F]/55">{p.remarks}</div>
                      </div>
                      <span className="font-bold text-emerald-700">{formatINR(p.amount)}</span>
                    </div>
                  ))}
                  {payments.length === 0 && (
                    <div className="text-xs text-[#1A120F]/45">No payments recorded against this bill yet.</div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* RECORD / EDIT BILL PAYMENT MODAL */}
      <Modal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        title={editingPayment ? 'Edit Payment Record' : `Record Payment — ${payTargetBill?.billNumber || ''}`}
        maxWidth="sm"
      >
        <form onSubmit={handleSavePayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Payment Amount (₹) *</label>
            <input
              type="number"
              required
              min={1}
              value={payForm.amount}
              onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm font-bold"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Date *</label>
              <input
                type="date"
                required
                value={payForm.paymentDate}
                onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mode</label>
              <select
                value={payForm.paymentMode}
                onChange={(e) => setPayForm({ ...payForm, paymentMode: e.target.value as PaymentMode })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Bank Transfer">Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI</option>
                <option value="Cheque">Cheque</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Reference / UTR / Cheque No.</label>
            <input
              value={payForm.referenceNo}
              onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Remarks</label>
            <input
              value={payForm.remarks}
              onChange={(e) => setPayForm({ ...payForm, remarks: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* STAFF MEMBER MODAL */}
      <Modal
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title={editingStaff ? 'Edit Staff Member' : 'Add Staff Member'}
        maxWidth="sm"
      >
        <form onSubmit={handleSaveStaff} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name *</label>
            <input
              required
              value={staffForm.name}
              onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Designation *</label>
              <input
                required
                value={staffForm.designation}
                onChange={(e) => setStaffForm({ ...staffForm, designation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Department</label>
              <input
                value={staffForm.department}
                onChange={(e) => setStaffForm({ ...staffForm, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                value={staffForm.phone}
                onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Monthly Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={staffForm.monthlySalary}
                onChange={(e) => setStaffForm({ ...staffForm, monthlySalary: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setStaffModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Staff
            </button>
          </div>
        </form>
      </Modal>

      {/* STAFF PAYMENT MODAL */}
      <Modal
        open={spayModalOpen}
        onClose={() => setSpayModalOpen(false)}
        title={editingSpay ? 'Edit Staff Salary Record' : 'Record Staff Salary / Advance Payment'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveStaffPayment} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Staff Member *</label>
              <select
                required
                value={spayForm.staffId}
                onChange={(e) => {
                  const st = state.staff.find((x) => x.id === e.target.value);
                  setSpayForm({
                    ...spayForm,
                    staffId: e.target.value,
                    baseAmount: st?.monthlySalary || 0,
                    paidAmount: st?.monthlySalary || 0,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.staff.map((st) => (
                  <option key={st.id} value={st.id}>{st.name} ({st.designation})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Salary Month</label>
              <input
                type="month"
                value={spayForm.month}
                onChange={(e) => setSpayForm({ ...spayForm, month: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Base Salary (₹)</label>
              <input
                type="number"
                min={0}
                value={spayForm.baseAmount}
                onChange={(e) => setSpayForm({ ...spayForm, baseAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Bonus / Overtime (₹)</label>
              <input
                type="number"
                min={0}
                value={spayForm.bonusOrOvertime}
                onChange={(e) => setSpayForm({ ...spayForm, bonusOrOvertime: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Advance / Deduction (₹)</label>
              <input
                type="number"
                min={0}
                value={spayForm.deductionOrAdvance}
                onChange={(e) => setSpayForm({ ...spayForm, deductionOrAdvance: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Amount Paid Now (₹)</label>
              <input
                type="number"
                min={0}
                value={spayForm.paidAmount}
                onChange={(e) => setSpayForm({ ...spayForm, paidAmount: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Mode</label>
              <select
                value={spayForm.paymentMode}
                onChange={(e) => setSpayForm({ ...spayForm, paymentMode: e.target.value as PaymentMode })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Reference No.</label>
              <input
                value={spayForm.referenceNo}
                onChange={(e) => setSpayForm({ ...spayForm, referenceNo: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F6F7F9] px-4 py-2.5 flex items-center justify-between text-xs">
            <span>Net Payable Salary</span>
            <span className="text-base font-bold text-[#1A120F]">{formatINR(Math.max(0, spayNet))}</span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSpayModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Staff Payment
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
          if (confirmDelete.type === 'bill') deleteBill(confirmDelete.id);
          if (confirmDelete.type === 'payment') deleteBillPayment(confirmDelete.id);
          if (confirmDelete.type === 'staff') deleteStaff(confirmDelete.id);
          if (confirmDelete.type === 'spay') deleteStaffPayment(confirmDelete.id);
        }}
      />
    </div>
  );
};
