import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_SEED_DATA } from '../data/seedData';
import {
  ActivityEvent,
  AppState,
  AppUser,
  BillPayment,
  BillRecord,
  ContractorWorkRecord,
  CustomerLead,
  FlatBookingDetails,
  FlatUnit,
  LeadFollowUp,
  LeadStatus,
  MaterialCategory,
  MaterialItem,
  ModuleKey,
  PermissionAction,
  ProjectSociety,
  StaffMember,
  StaffPayment,
  StockTransaction,
  VendorContractor,
} from '../types/domain';
import { todayISO, uid } from '../utils/format';

const STORAGE_KEY = 'softution_construction_os_v1';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  state: AppState;
  currentUser: AppUser | null;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (message: string, type?: ToastMessage['type']) => void;
  can: (module: ModuleKey, action: PermissionAction) => boolean;

  // Auth & Users
  login: (email: string, password: string) => { ok: boolean; error?: string };
  quickSwitchUser: (userId: string) => void;
  logout: () => void;
  addUser: (user: Omit<AppUser, 'id'>) => void;
  updateUser: (user: AppUser) => void;
  deleteUser: (userId: string) => void;
  resetDemoData: () => void;

  // Categories & Materials & Stock
  addCategory: (cat: Omit<MaterialCategory, 'id'>) => void;
  updateCategory: (cat: MaterialCategory) => void;
  deleteCategory: (id: string) => void;

  addMaterial: (mat: Omit<MaterialItem, 'id' | 'updatedAt'>) => void;
  updateMaterial: (mat: MaterialItem) => void;
  deleteMaterial: (id: string) => void;

  addStockTransaction: (tx: Omit<StockTransaction, 'id' | 'createdBy'>) => boolean;
  updateStockTransaction: (tx: StockTransaction) => boolean;
  deleteStockTransaction: (id: string) => void;

  // Vendors & Contractors & Work Records
  addVendor: (v: Omit<VendorContractor, 'id' | 'createdAt'>) => void;
  updateVendor: (v: VendorContractor) => void;
  deleteVendor: (id: string) => void;

  addWorkRecord: (w: Omit<ContractorWorkRecord, 'id'>) => void;
  updateWorkRecord: (w: ContractorWorkRecord) => void;
  deleteWorkRecord: (id: string) => void;

  // Billing & Payments
  addBill: (b: Omit<BillRecord, 'id' | 'createdBy'>) => string;
  updateBill: (b: BillRecord) => void;
  deleteBill: (id: string) => void;

  addBillPayment: (p: Omit<BillPayment, 'id' | 'recordedBy'>) => void;
  updateBillPayment: (p: BillPayment) => void;
  deleteBillPayment: (id: string) => void;

  // Staff & Staff Payments
  addStaff: (s: Omit<StaffMember, 'id'>) => void;
  updateStaff: (s: StaffMember) => void;
  deleteStaff: (id: string) => void;

  addStaffPayment: (sp: Omit<StaffPayment, 'id'>) => void;
  updateStaffPayment: (sp: StaffPayment) => void;
  deleteStaffPayment: (id: string) => void;

  // Projects & Flats
  addProject: (p: Omit<ProjectSociety, 'id'>) => void;
  updateProject: (p: ProjectSociety) => void;
  deleteProject: (id: string) => void;

  addFlat: (f: Omit<FlatUnit, 'id'>) => void;
  bulkAddFlats: (flats: Array<Omit<FlatUnit, 'id'>>) => void;
  updateFlat: (f: FlatUnit) => void;
  deleteFlat: (id: string) => void;
  bookFlat: (flatId: string, booking: FlatBookingDetails) => void;
  updateFlatBooking: (flatId: string, booking: FlatBookingDetails) => void;
  convertFlatToSold: (flatId: string, finalPaidAmount: number, saleDate: string) => void;
  cancelFlatBooking: (flatId: string) => void;

  // Customer CRM
  addLead: (l: Omit<CustomerLead, 'id' | 'createdAt' | 'followUps' | 'history'>) => void;
  updateLead: (l: CustomerLead) => void;
  deleteLead: (id: string) => void;
  updateLeadStatus: (leadId: string, status: LeadStatus) => void;
  addLeadFollowUp: (leadId: string, fu: Omit<LeadFollowUp, 'id' | 'leadId' | 'createdBy'>) => void;
  updateLeadFollowUp: (leadId: string, fu: LeadFollowUp) => void;
  deleteLeadFollowUp: (leadId: string, followUpId: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_SEED_DATA;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.materials)) {
      return INITIAL_SEED_DATA;
    }
    return parsed;
  } catch {
    return INITIAL_SEED_DATA;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors on very large attachments
    }
  }, [state]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;

  const notify = (message: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const logActivity = (
    prev: AppState,
    module: ModuleKey,
    title: string,
    detail: string
  ): ActivityEvent[] => {
    const actor = prev.users.find((u) => u.id === prev.currentUserId)?.name || 'Admin';
    const entry: ActivityEvent = {
      id: uid('act'),
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      module,
      title,
      detail,
      actor,
    };
    return [entry, ...prev.activities].slice(0, 50);
  };

  const can = (module: ModuleKey, action: PermissionAction): boolean => {
    if (!currentUser || !currentUser.active) return false;
    if (currentUser.isAdmin) return true;
    return Boolean(currentUser.permissions?.[module]?.[action]);
  };

  // Auth & Users
  const login = (email: string, password: string) => {
    const user = state.users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!user) return { ok: false, error: 'Invalid email or password.' };
    if (!user.active) return { ok: false, error: 'This account has been deactivated by Admin.' };
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    notify(`Signed in as ${user.name} (${user.roleTitle})`);
    return { ok: true };
  };

  const quickSwitchUser = (userId: string) => {
    const user = state.users.find((u) => u.id === userId);
    if (!user || !user.active) {
      notify('User account is inactive.', 'error');
      return;
    }
    setState((prev) => ({ ...prev, currentUserId: userId }));
    notify(`Switched session to ${user.name} (${user.roleTitle})`, 'info');
  };

  const logout = () => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  };

  const addUser = (user: Omit<AppUser, 'id'>) => {
    setState((prev) => ({
      ...prev,
      users: [...prev.users, { ...user, id: uid('usr') }],
      activities: logActivity(prev, 'users', 'User Created', `Added user ${user.name} (${user.roleTitle})`),
    }));
    notify(`User "${user.name}" added successfully`);
  };

  const updateUser = (user: AppUser) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? user : u)),
      activities: logActivity(prev, 'users', 'User Updated', `Updated profile & permissions for ${user.name}`),
    }));
    notify(`Permissions & profile updated for ${user.name}`);
  };

  const deleteUser = (userId: string) => {
    const target = state.users.find((u) => u.id === userId);
    const adminsCount = state.users.filter((u) => u.isAdmin && u.active).length;
    if (target?.isAdmin && adminsCount <= 1) {
      notify('Cannot delete the only active Admin account.', 'error');
      return;
    }
    if (userId === state.currentUserId) {
      notify('Cannot delete the currently logged-in account.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      activities: logActivity(prev, 'users', 'User Removed', `Removed account ${target?.name ?? userId}`),
    }));
    notify(`User "${target?.name}" removed`, 'info');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_SEED_DATA);
    notify('Workspace reset to fresh Construction OS seed data', 'info');
  };

  // Categories
  const addCategory = (cat: Omit<MaterialCategory, 'id'>) => {
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id: uid('cat') }],
      activities: logActivity(prev, 'inventory', 'Category Added', `Created category "${cat.name}"`),
    }));
    notify(`Material category "${cat.name}" created`);
  };

  const updateCategory = (cat: MaterialCategory) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === cat.id ? cat : c)),
    }));
    notify(`Category "${cat.name}" updated`);
  };

  const deleteCategory = (id: string) => {
    const inUse = state.materials.some((m) => m.categoryId === id);
    if (inUse) {
      notify('Cannot delete category while materials are assigned to it.', 'error');
      return;
    }
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
    notify('Category deleted', 'info');
  };

  // Materials
  const addMaterial = (mat: Omit<MaterialItem, 'id' | 'updatedAt'>) => {
    setState((prev) => ({
      ...prev,
      materials: [...prev.materials, { ...mat, id: uid('mat'), updatedAt: todayISO() }],
      activities: logActivity(prev, 'inventory', 'Material Created', `Added ${mat.name} (${mat.size})`),
    }));
    notify(`Material "${mat.name}" added`);
  };

  const updateMaterial = (mat: MaterialItem) => {
    setState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) => (m.id === mat.id ? { ...mat, updatedAt: todayISO() } : m)),
      activities: logActivity(prev, 'inventory', 'Material Updated', `Updated ${mat.name}`),
    }));
    notify(`Material "${mat.name}" updated`);
  };

  const deleteMaterial = (id: string) => {
    const target = state.materials.find((m) => m.id === id);
    setState((prev) => ({
      ...prev,
      materials: prev.materials.filter((m) => m.id !== id),
      stockTransactions: prev.stockTransactions.filter((t) => t.materialId !== id),
      activities: logActivity(prev, 'inventory', 'Material Deleted', `Removed ${target?.name ?? id}`),
    }));
    notify(`Material "${target?.name}" deleted`, 'info');
  };

  // Stock Transactions
  const applyStockDelta = (mat: MaterialItem, type: StockTransaction['type'], qty: number, sign: 1 | -1): MaterialItem => {
    const delta = qty * sign;
    if (type === 'IN') {
      return {
        ...mat,
        currentStock: Math.max(0, mat.currentStock + delta),
        totalPurchased: Math.max(0, mat.totalPurchased + delta),
        updatedAt: todayISO(),
      };
    }
    if (type === 'OUT') {
      return {
        ...mat,
        currentStock: Math.max(0, mat.currentStock - delta),
        totalIssued: Math.max(0, mat.totalIssued + delta),
        updatedAt: todayISO(),
      };
    }
    // RETURN
    return {
      ...mat,
      currentStock: Math.max(0, mat.currentStock + delta),
      totalIssued: Math.max(0, mat.totalIssued - delta),
      updatedAt: todayISO(),
    };
  };

  const addStockTransaction = (tx: Omit<StockTransaction, 'id' | 'createdBy'>): boolean => {
    const mat = state.materials.find((m) => m.id === tx.materialId);
    if (!mat) return false;
    if (tx.type === 'OUT' && tx.quantity > mat.currentStock) {
      notify(`Insufficient stock! Available ${mat.name}: ${mat.currentStock} ${mat.unit}`, 'error');
      return false;
    }
    const actor = currentUser?.name || 'Admin';
    const created: StockTransaction = { ...tx, id: uid('stx'), createdBy: actor };
    setState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === tx.materialId ? applyStockDelta(m, tx.type, tx.quantity, 1) : m
      ),
      stockTransactions: [created, ...prev.stockTransactions],
      activities: logActivity(
        prev,
        'inventory',
        tx.type === 'IN' ? 'Stock Purchased / Added' : tx.type === 'OUT' ? 'Material Issued to Site' : 'Material Returned to Store',
        `${tx.quantity} ${mat.unit} of ${mat.name}`
      ),
    }));
    notify(
      tx.type === 'IN'
        ? `Added ${tx.quantity} ${mat.unit} to ${mat.name}`
        : tx.type === 'OUT'
        ? `Issued ${tx.quantity} ${mat.unit} of ${mat.name}`
        : `Returned ${tx.quantity} ${mat.unit} of ${mat.name}`
    );
    return true;
  };

  const updateStockTransaction = (tx: StockTransaction): boolean => {
    const oldTx = state.stockTransactions.find((t) => t.id === tx.id);
    if (!oldTx) return false;
    const mat = state.materials.find((m) => m.id === tx.materialId);
    if (!mat) return false;

    // Reverse oldTx on its material, then validate and apply new tx
    let simulatedStock = mat.currentStock;
    if (oldTx.materialId === tx.materialId) {
      const reverted = applyStockDelta(mat, oldTx.type, oldTx.quantity, -1);
      simulatedStock = reverted.currentStock;
    }
    if (tx.type === 'OUT' && tx.quantity > simulatedStock) {
      notify(`Insufficient stock for updated issue quantity (${simulatedStock} ${mat.unit} available).`, 'error');
      return false;
    }

    setState((prev) => {
      const updatedMaterials = prev.materials.map((m) => {
        let next = m;
        if (m.id === oldTx.materialId) next = applyStockDelta(next, oldTx.type, oldTx.quantity, -1);
        if (m.id === tx.materialId) next = applyStockDelta(next, tx.type, tx.quantity, 1);
        return next;
      });
      return {
        ...prev,
        materials: updatedMaterials,
        stockTransactions: prev.stockTransactions.map((t) => (t.id === tx.id ? tx : t)),
      };
    });
    notify('Stock ledger entry updated');
    return true;
  };

  const deleteStockTransaction = (id: string) => {
    const oldTx = state.stockTransactions.find((t) => t.id === id);
    if (!oldTx) return;
    setState((prev) => ({
      ...prev,
      materials: prev.materials.map((m) =>
        m.id === oldTx.materialId ? applyStockDelta(m, oldTx.type, oldTx.quantity, -1) : m
      ),
      stockTransactions: prev.stockTransactions.filter((t) => t.id !== id),
    }));
    notify('Stock transaction reversed & deleted', 'info');
  };

  // Vendors & Contractors
  const addVendor = (v: Omit<VendorContractor, 'id' | 'createdAt'>) => {
    setState((prev) => ({
      ...prev,
      vendors: [...prev.vendors, { ...v, id: uid('ven'), createdAt: todayISO() }],
      activities: logActivity(prev, 'vendors', 'Vendor/Contractor Added', `${v.name} (${v.trade})`),
    }));
    notify(`Profile created for "${v.name}"`);
  };

  const updateVendor = (v: VendorContractor) => {
    setState((prev) => ({
      ...prev,
      vendors: prev.vendors.map((x) => (x.id === v.id ? v : x)),
    }));
    notify(`Updated "${v.name}"`);
  };

  const deleteVendor = (id: string) => {
    const target = state.vendors.find((v) => v.id === id);
    setState((prev) => ({
      ...prev,
      vendors: prev.vendors.filter((v) => v.id !== id),
      workRecords: prev.workRecords.filter((w) => w.contractorId !== id),
    }));
    notify(`Removed "${target?.name}"`, 'info');
  };

  const addWorkRecord = (w: Omit<ContractorWorkRecord, 'id'>) => {
    setState((prev) => ({
      ...prev,
      workRecords: [{ ...w, id: uid('wrk') }, ...prev.workRecords],
      activities: logActivity(prev, 'vendors', 'Contractor Work Logged', w.workTitle),
    }));
    notify(`Work record "${w.workTitle}" added`);
  };

  const updateWorkRecord = (w: ContractorWorkRecord) => {
    setState((prev) => ({
      ...prev,
      workRecords: prev.workRecords.map((x) => (x.id === w.id ? w : x)),
    }));
    notify(`Work record "${w.workTitle}" updated`);
  };

  const deleteWorkRecord = (id: string) => {
    setState((prev) => ({
      ...prev,
      workRecords: prev.workRecords.filter((x) => x.id !== id),
    }));
    notify('Work record deleted', 'info');
  };

  // Bills & Bill Payments
  const addBill = (b: Omit<BillRecord, 'id' | 'createdBy'>): string => {
    const actor = currentUser?.name || 'Admin';
    const newId = uid('bill');
    setState((prev) => ({
      ...prev,
      bills: [{ ...b, id: newId, createdBy: actor }, ...prev.bills],
      activities: logActivity(prev, 'billing', 'Bill Recorded', `${b.billNumber} — ${b.title}`),
    }));
    notify(`Bill "${b.billNumber}" recorded`);
    return newId;
  };

  const updateBill = (b: BillRecord) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((x) => (x.id === b.id ? b : x)),
    }));
    notify(`Bill "${b.billNumber}" updated`);
  };

  const deleteBill = (id: string) => {
    const target = state.bills.find((b) => b.id === id);
    setState((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== id),
      billPayments: prev.billPayments.filter((p) => p.billId !== id),
    }));
    notify(`Bill "${target?.billNumber}" & linked payments removed`, 'info');
  };

  const addBillPayment = (p: Omit<BillPayment, 'id' | 'recordedBy'>) => {
    const actor = currentUser?.name || 'Admin';
    setState((prev) => ({
      ...prev,
      billPayments: [{ ...p, id: uid('bpay'), recordedBy: actor }, ...prev.billPayments],
      activities: logActivity(prev, 'billing', 'Payment Recorded', `₹${p.amount.toLocaleString('en-IN')} via ${p.paymentMode}`),
    }));
    notify(`Payment of ₹${p.amount.toLocaleString('en-IN')} recorded`);
  };

  const updateBillPayment = (p: BillPayment) => {
    setState((prev) => ({
      ...prev,
      billPayments: prev.billPayments.map((x) => (x.id === p.id ? p : x)),
    }));
    notify('Payment updated');
  };

  const deleteBillPayment = (id: string) => {
    setState((prev) => ({
      ...prev,
      billPayments: prev.billPayments.filter((x) => x.id !== id),
    }));
    notify('Payment record deleted', 'info');
  };

  // Staff & Staff Payments
  const addStaff = (s: Omit<StaffMember, 'id'>) => {
    setState((prev) => ({
      ...prev,
      staff: [...prev.staff, { ...s, id: uid('stf') }],
      activities: logActivity(prev, 'billing', 'Staff Member Added', `${s.name} — ${s.designation}`),
    }));
    notify(`Staff "${s.name}" added`);
  };

  const updateStaff = (s: StaffMember) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((x) => (x.id === s.id ? s : x)),
    }));
    notify(`Staff "${s.name}" updated`);
  };

  const deleteStaff = (id: string) => {
    const target = state.staff.find((s) => s.id === id);
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
      staffPayments: prev.staffPayments.filter((sp) => sp.staffId !== id),
    }));
    notify(`Staff "${target?.name}" removed`, 'info');
  };

  const addStaffPayment = (sp: Omit<StaffPayment, 'id'>) => {
    setState((prev) => ({
      ...prev,
      staffPayments: [{ ...sp, id: uid('spay') }, ...prev.staffPayments],
      activities: logActivity(prev, 'billing', 'Staff Payroll Entry', `Month ${sp.month} — Net ₹${sp.netAmount.toLocaleString('en-IN')}`),
    }));
    notify('Staff payment entry created');
  };

  const updateStaffPayment = (sp: StaffPayment) => {
    setState((prev) => ({
      ...prev,
      staffPayments: prev.staffPayments.map((x) => (x.id === sp.id ? sp : x)),
    }));
    notify('Staff payment updated');
  };

  const deleteStaffPayment = (id: string) => {
    setState((prev) => ({
      ...prev,
      staffPayments: prev.staffPayments.filter((x) => x.id !== id),
    }));
    notify('Staff payment deleted', 'info');
  };

  // Projects & Flats
  const addProject = (p: Omit<ProjectSociety, 'id'>) => {
    setState((prev) => ({
      ...prev,
      projects: [...prev.projects, { ...p, id: uid('proj') }],
      activities: logActivity(prev, 'projects', 'Project Created', `${p.name} (${p.location})`),
    }));
    notify(`Project "${p.name}" created`);
  };

  const updateProject = (p: ProjectSociety) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((x) => (x.id === p.id ? p : x)),
    }));
    notify(`Project "${p.name}" updated`);
  };

  const deleteProject = (id: string) => {
    const target = state.projects.find((p) => p.id === id);
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
      flats: prev.flats.filter((f) => f.projectId !== id),
    }));
    notify(`Project "${target?.name}" & its units removed`, 'info');
  };

  const addFlat = (f: Omit<FlatUnit, 'id'>) => {
    setState((prev) => ({
      ...prev,
      flats: [...prev.flats, { ...f, id: uid('flt') }],
    }));
    notify(`Unit ${f.flatNumber} added`);
  };

  const bulkAddFlats = (flats: Array<Omit<FlatUnit, 'id'>>) => {
    const created = flats.map((f) => ({ ...f, id: uid('flt') }));
    setState((prev) => ({
      ...prev,
      flats: [...prev.flats, ...created],
      activities: logActivity(prev, 'projects', 'Bulk Units Generated', `Added ${created.length} units`),
    }));
    notify(`Generated ${created.length} flat units`);
  };

  const updateFlat = (f: FlatUnit) => {
    setState((prev) => ({
      ...prev,
      flats: prev.flats.map((x) => (x.id === f.id ? f : x)),
    }));
    notify(`Unit ${f.flatNumber} updated`);
  };

  const deleteFlat = (id: string) => {
    const target = state.flats.find((f) => f.id === id);
    setState((prev) => ({
      ...prev,
      flats: prev.flats.filter((f) => f.id !== id),
    }));
    notify(`Unit ${target?.flatNumber} deleted`, 'info');
  };

  const bookFlat = (flatId: string, booking: FlatBookingDetails) => {
    const actor = currentUser?.name || 'Admin';
    setState((prev) => {
      const flat = prev.flats.find((f) => f.id === flatId);
      const updatedFlats = prev.flats.map((f) =>
        f.id === flatId ? { ...f, status: 'Booked' as const, booking } : f
      );
      const updatedLeads = booking.leadId
        ? prev.leads.map((l) =>
            l.id === booking.leadId
              ? {
                  ...l,
                  status: 'Booked' as const,
                  preferredProjectId: flat?.projectId || l.preferredProjectId,
                  preferredFlatId: flatId,
                  history: [
                    ...l.history,
                    {
                      id: uid('lh'),
                      date: todayISO(),
                      text: `Booked Unit ${flat?.flatNumber} (Token ₹${booking.bookingAmount.toLocaleString('en-IN')})`,
                      by: actor,
                    },
                  ],
                }
              : l
          )
        : prev.leads;

      return {
        ...prev,
        flats: updatedFlats,
        leads: updatedLeads,
        activities: logActivity(prev, 'projects', 'Flat Booked', `Unit ${flat?.flatNumber} booked by ${booking.customerName}`),
      };
    });
    notify(`Flat booked for ${booking.customerName}!`);
  };

  const updateFlatBooking = (flatId: string, booking: FlatBookingDetails) => {
    setState((prev) => ({
      ...prev,
      flats: prev.flats.map((f) => (f.id === flatId ? { ...f, booking } : f)),
    }));
    notify('Booking & payment details updated');
  };

  const convertFlatToSold = (flatId: string, finalPaidAmount: number, saleDate: string) => {
    setState((prev) => {
      const flat = prev.flats.find((f) => f.id === flatId);
      return {
        ...prev,
        flats: prev.flats.map((f) =>
          f.id === flatId && f.booking
            ? {
                ...f,
                status: 'Sold',
                booking: { ...f.booking, totalPaid: finalPaidAmount, saleDate },
              }
            : f
        ),
        activities: logActivity(prev, 'projects', 'Flat Marked Sold', `Unit ${flat?.flatNumber} finalized & sold`),
      };
    });
    notify('Unit marked as Sold!');
  };

  const cancelFlatBooking = (flatId: string) => {
    setState((prev) => {
      const flat = prev.flats.find((f) => f.id === flatId);
      return {
        ...prev,
        flats: prev.flats.map((f) =>
          f.id === flatId ? { ...f, status: 'Available', booking: undefined } : f
        ),
        activities: logActivity(prev, 'projects', 'Booking Cancelled', `Unit ${flat?.flatNumber} released to Available`),
      };
    });
    notify('Booking cancelled — flat is now Available', 'info');
  };

  // CRM Leads
  const addLead = (l: Omit<CustomerLead, 'id' | 'createdAt' | 'followUps' | 'history'>) => {
    const actor = currentUser?.name || 'Admin';
    const created: CustomerLead = {
      ...l,
      id: uid('lead'),
      createdAt: todayISO(),
      followUps: [],
      history: [{ id: uid('lh'), date: todayISO(), text: `New ${l.source} enquiry created (${l.status}).`, by: actor }],
    };
    setState((prev) => ({
      ...prev,
      leads: [created, ...prev.leads],
      activities: logActivity(prev, 'crm', 'New Customer Enquiry', `${l.customerName} (${l.preferredCategory})`),
    }));
    notify(`Customer enquiry for "${l.customerName}" added`);
  };

  const updateLead = (l: CustomerLead) => {
    const actor = currentUser?.name || 'Admin';
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((x) => {
        if (x.id !== l.id) return x;
        const statusChanged = x.status !== l.status;
        return {
          ...l,
          history: statusChanged
            ? [
                ...l.history,
                { id: uid('lh'), date: todayISO(), text: `Status updated from ${x.status} to ${l.status}`, by: actor },
              ]
            : l.history,
        };
      }),
    }));
    notify(`Updated enquiry for "${l.customerName}"`);
  };

  const deleteLead = (id: string) => {
    const target = state.leads.find((l) => l.id === id);
    setState((prev) => ({
      ...prev,
      leads: prev.leads.filter((l) => l.id !== id),
    }));
    notify(`Enquiry "${target?.customerName}" deleted`, 'info');
  };

  const updateLeadStatus = (leadId: string, status: LeadStatus) => {
    const actor = currentUser?.name || 'Admin';
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              status,
              history: [
                ...l.history,
                { id: uid('lh'), date: todayISO(), text: `Status changed from ${l.status} to ${status}`, by: actor },
              ],
            }
          : l
      ),
    }));
    notify(`Lead moved to "${status}"`);
  };

  const addLeadFollowUp = (leadId: string, fu: Omit<LeadFollowUp, 'id' | 'leadId' | 'createdBy'>) => {
    const actor = currentUser?.name || 'Admin';
    const entry: LeadFollowUp = { ...fu, id: uid('fu'), leadId, createdBy: actor };
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              nextFollowUpDate: fu.nextFollowUpDate || l.nextFollowUpDate,
              followUps: [entry, ...l.followUps],
              history: [
                ...l.history,
                { id: uid('lh'), date: fu.date, text: `${fu.type}: ${fu.summary}`, by: actor },
              ],
            }
          : l
      ),
    }));
    notify('Follow-up note logged');
  };

  const updateLeadFollowUp = (leadId: string, fu: LeadFollowUp) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId
          ? { ...l, followUps: l.followUps.map((f) => (f.id === fu.id ? fu : f)) }
          : l
      ),
    }));
    notify('Follow-up updated');
  };

  const deleteLeadFollowUp = (leadId: string, followUpId: string) => {
    setState((prev) => ({
      ...prev,
      leads: prev.leads.map((l) =>
        l.id === leadId
          ? { ...l, followUps: l.followUps.filter((f) => f.id !== followUpId) }
          : l
      ),
    }));
    notify('Follow-up deleted', 'info');
  };

  return (
    <AppContext.Provider
      value={{
        state,
        currentUser,
        toasts,
        dismissToast,
        notify,
        can,
        login,
        quickSwitchUser,
        logout,
        addUser,
        updateUser,
        deleteUser,
        resetDemoData,
        addCategory,
        updateCategory,
        deleteCategory,
        addMaterial,
        updateMaterial,
        deleteMaterial,
        addStockTransaction,
        updateStockTransaction,
        deleteStockTransaction,
        addVendor,
        updateVendor,
        deleteVendor,
        addWorkRecord,
        updateWorkRecord,
        deleteWorkRecord,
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
        addProject,
        updateProject,
        deleteProject,
        addFlat,
        bulkAddFlats,
        updateFlat,
        deleteFlat,
        bookFlat,
        updateFlatBooking,
        convertFlatToSold,
        cancelFlatBooking,
        addLead,
        updateLead,
        deleteLead,
        updateLeadStatus,
        addLeadFollowUp,
        updateLeadFollowUp,
        deleteLeadFollowUp,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
