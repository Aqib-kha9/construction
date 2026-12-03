import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  Grid,
  Home,
  Layers,
  List,
  Plus,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FlatBookingDetails, FlatCategory, FlatStatus, FlatUnit, ProjectSociety } from '../../types/domain';
import { formatCompactINR, formatDate, formatINR, todayISO } from '../../utils/format';
import { downloadCSV } from '../../utils/csv';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface ProjectsPageProps {
  searchQuery: string;
  selectedProjectIdProp?: string;
  openCreateSignal: number;
  preselectedLeadForBooking?: string | null;
  onClearPreselectedLead?: () => void;
}

const CATEGORIES: FlatCategory[] = ['1 BHK', '2 BHK', '3 BHK', '4 BHK', 'Penthouse', 'Shop'];

export const ProjectsPage: React.FC<ProjectsPageProps> = ({
  searchQuery,
  selectedProjectIdProp,
  openCreateSignal,
  preselectedLeadForBooking,
  onClearPreselectedLead,
}) => {
  const {
    state,
    can,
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
  } = useApp();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    selectedProjectIdProp || state.projects[0]?.id || ''
  );
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FlatStatus>('ALL');
  const [catFilter, setCatFilter] = useState<'ALL' | FlatCategory>('ALL');
  const [towerFilter, setTowerFilter] = useState<string>('ALL');

  // Modals
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectSociety | null>(null);

  const [flatModalOpen, setFlatModalOpen] = useState(false);
  const [editingFlat, setEditingFlat] = useState<FlatUnit | null>(null);

  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  const [bookingModalFlat, setBookingModalFlat] = useState<FlatUnit | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'project' | 'flat' | 'cancel_booking';
    id: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    if (selectedProjectIdProp && state.projects.some((p) => p.id === selectedProjectIdProp)) {
      setSelectedProjectId(selectedProjectIdProp);
    }
  }, [selectedProjectIdProp, state.projects]);

  useEffect(() => {
    if (openCreateSignal > 0 && can('projects', 'create')) {
      openAddProject();
    }
  }, [openCreateSignal]);

  // If jumped from CRM to book a flat for a lead
  useEffect(() => {
    if (preselectedLeadForBooking) {
      const lead = state.leads.find((l) => l.id === preselectedLeadForBooking);
      if (lead) {
        if (lead.preferredProjectId) setSelectedProjectId(lead.preferredProjectId);
        const preferredFlat =
          state.flats.find((f) => f.id === lead.preferredFlatId && f.status === 'Available') ||
          state.flats.find((f) => f.projectId === lead.preferredProjectId && f.status === 'Available');
        if (preferredFlat) {
          openBookingModal(preferredFlat, lead.id);
        }
      }
      onClearPreselectedLead?.();
    }
  }, [preselectedLeadForBooking]);

  const activeProject = state.projects.find((p) => p.id === selectedProjectId) || state.projects[0];

  // Project Form
  const [projForm, setProjForm] = useState({
    name: '',
    code: '',
    location: '',
    projectType: 'Residential Society' as ProjectSociety['projectType'],
    totalFloors: 10,
    towersText: 'Tower A, Tower B',
    stage: 'Superstructure' as ProjectSociety['stage'],
    progress: 25,
    startDate: todayISO(),
    expectedCompletion: '2028-06-30',
    budget: 250000000,
    description: '',
    accentColor: '#6DB6F4',
  });

  // Single Flat Form
  const [flatForm, setFlatForm] = useState({
    flatNumber: '',
    tower: 'Tower A',
    floor: 1,
    category: '2 BHK' as FlatCategory,
    areaSqFt: 1050,
    basePrice: 6500000,
    otherCharges: 350000,
  });

  // Bulk Flat Generator Form
  const [bulkForm, setBulkForm] = useState({
    tower: 'Tower A',
    prefix: 'A',
    fromFloor: 5,
    toFloor: 7,
    unitsPerFloor: 4,
    category: '2 BHK' as FlatCategory,
    areaSqFt: 1100,
    basePrice: 7000000,
    otherCharges: 350000,
  });

  // Booking Form
  const [bookForm, setBookForm] = useState<FlatBookingDetails>({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    customerAddress: '',
    leadId: '',
    bookingDate: todayISO(),
    bookingAmount: 500000,
    totalPaid: 500000,
    paymentPlan: 'CLP Slab-Linked',
    notes: '',
  });

  const openAddProject = () => {
    setEditingProject(null);
    setProjForm({
      name: '',
      code: '',
      location: '',
      projectType: 'Residential Society',
      totalFloors: 12,
      towersText: 'Tower A, Tower B',
      stage: 'Foundation',
      progress: 10,
      startDate: todayISO(),
      expectedCompletion: '2028-12-31',
      budget: 250000000,
      description: '',
      accentColor: '#6DB6F4',
    });
    setProjectModalOpen(true);
  };

  const openEditProject = (p: ProjectSociety) => {
    setEditingProject(p);
    setProjForm({
      name: p.name,
      code: p.code,
      location: p.location,
      projectType: p.projectType,
      totalFloors: p.totalFloors,
      towersText: p.towers.join(', '),
      stage: p.stage,
      progress: p.progress,
      startDate: p.startDate,
      expectedCompletion: p.expectedCompletion,
      budget: p.budget,
      description: p.description,
      accentColor: p.accentColor,
    });
    setProjectModalOpen(true);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    const towers = projForm.towersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      name: projForm.name,
      code: projForm.code || projForm.name.slice(0, 3).toUpperCase(),
      location: projForm.location,
      projectType: projForm.projectType,
      totalFloors: Number(projForm.totalFloors),
      towers: towers.length > 0 ? towers : ['Tower A'],
      stage: projForm.stage,
      progress: Number(projForm.progress),
      startDate: projForm.startDate,
      expectedCompletion: projForm.expectedCompletion,
      budget: Number(projForm.budget),
      description: projForm.description,
      accentColor: projForm.accentColor,
    };
    if (editingProject) {
      updateProject({ ...editingProject, ...payload });
    } else {
      addProject(payload);
    }
    setProjectModalOpen(false);
  };

  const handleSaveFlat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    const totalPrice = Number(flatForm.basePrice) + Number(flatForm.otherCharges);
    if (editingFlat) {
      updateFlat({
        ...editingFlat,
        ...flatForm,
        floor: Number(flatForm.floor),
        areaSqFt: Number(flatForm.areaSqFt),
        basePrice: Number(flatForm.basePrice),
        otherCharges: Number(flatForm.otherCharges),
        totalPrice,
      });
    } else {
      addFlat({
        projectId: activeProject.id,
        ...flatForm,
        floor: Number(flatForm.floor),
        areaSqFt: Number(flatForm.areaSqFt),
        basePrice: Number(flatForm.basePrice),
        otherCharges: Number(flatForm.otherCharges),
        totalPrice,
        status: 'Available',
      });
    }
    setFlatModalOpen(false);
  };

  const handleBulkGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    const generated: Array<Omit<FlatUnit, 'id'>> = [];
    const totalPrice = Number(bulkForm.basePrice) + Number(bulkForm.otherCharges);
    for (let fl = Number(bulkForm.fromFloor); fl <= Number(bulkForm.toFloor); fl++) {
      for (let u = 1; u <= Number(bulkForm.unitsPerFloor); u++) {
        const numStr = `${bulkForm.prefix}-${fl}0${u}`;
        generated.push({
          projectId: activeProject.id,
          flatNumber: numStr,
          tower: bulkForm.tower,
          floor: fl,
          category: bulkForm.category,
          areaSqFt: Number(bulkForm.areaSqFt),
          basePrice: Number(bulkForm.basePrice),
          otherCharges: Number(bulkForm.otherCharges),
          totalPrice,
          status: 'Available',
        });
      }
    }
    bulkAddFlats(generated);
    setBulkModalOpen(false);
  };

  const openBookingModal = (flat: FlatUnit, leadIdPreset?: string) => {
    setBookingModalFlat(flat);
    if (flat.booking) {
      setBookForm(flat.booking);
    } else {
      const lead = leadIdPreset ? state.leads.find((l) => l.id === leadIdPreset) : undefined;
      setBookForm({
        customerName: lead?.customerName || '',
        customerPhone: lead?.phone || '',
        customerEmail: lead?.email || '',
        customerAddress: lead?.city || '',
        leadId: lead?.id || '',
        bookingDate: todayISO(),
        bookingAmount: Math.round(flat.totalPrice * 0.1),
        totalPaid: Math.round(flat.totalPrice * 0.1),
        paymentPlan: 'CLP Slab-Linked',
        notes: '',
      });
    }
  };

  const handleSaveBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingModalFlat) return;
    if (bookingModalFlat.status === 'Available') {
      bookFlat(bookingModalFlat.id, bookForm);
    } else {
      updateFlatBooking(bookingModalFlat.id, bookForm);
    }
    setBookingModalFlat(null);
  };

  const projectFlats = useMemo(() => {
    if (!activeProject) return [];
    const q = searchQuery.trim().toLowerCase();
    return state.flats.filter((f) => {
      if (f.projectId !== activeProject.id) return false;
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (catFilter !== 'ALL' && f.category !== catFilter) return false;
      if (towerFilter !== 'ALL' && f.tower !== towerFilter) return false;
      if (!q) return true;
      return (
        f.flatNumber.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        f.booking?.customerName.toLowerCase().includes(q)
      );
    });
  }, [state.flats, activeProject, statusFilter, catFilter, towerFilter, searchQuery]);

  const projectStats = useMemo(() => {
    if (!activeProject)
      return { total: 0, sold: 0, booked: 0, available: 0, salesVal: 0, collected: 0, materialExpense: 0, billedExpense: 0 };
    const all = state.flats.filter((f) => f.projectId === activeProject.id);
    const sold = all.filter((f) => f.status === 'Sold').length;
    const booked = all.filter((f) => f.status === 'Booked').length;
    const available = all.filter((f) => f.status === 'Available').length;
    const salesVal = all.filter((f) => f.status !== 'Available').reduce((s, f) => s + f.totalPrice, 0);
    const collected = all.reduce((s, f) => s + (f.booking?.totalPaid || 0), 0);
    const materialExpense = state.stockTransactions
      .filter((t) => t.projectId === activeProject.id && t.type === 'OUT')
      .reduce((s, t) => s + t.totalAmount, 0);
    const billedExpense = state.bills
      .filter((b) => b.projectId === activeProject.id)
      .reduce((s, b) => s + b.totalAmount, 0);
    return { total: all.length, sold, booked, available, salesVal, collected, materialExpense, billedExpense };
  }, [state.flats, state.stockTransactions, state.bills, activeProject]);

  const exportFlatsReport = () => {
    if (!activeProject) return;
    downloadCSV(
      `${activeProject.code}-flats-sales-report.csv`,
      ['Flat No', 'Tower', 'Floor', 'Category', 'Area SqFt', 'Total Price', 'Status', 'Customer Name', 'Phone', 'Paid Amount', 'Pending Amount'],
      projectFlats.map((f) => [
        f.flatNumber,
        f.tower,
        f.floor,
        f.category,
        f.areaSqFt,
        f.totalPrice,
        f.status,
        f.booking?.customerName || '',
        f.booking?.customerPhone || '',
        f.booking?.totalPaid || 0,
        f.booking ? Math.max(0, f.totalPrice - f.booking.totalPaid) : f.totalPrice,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Projects & Flat Management</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Manage construction societies, flat inventory, pricing, customer bookings, sales & remaining unit reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeProject && (
            <button
              type="button"
              onClick={exportFlatsReport}
              className="px-4 py-2 rounded-full bg-white border border-black/10 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export Sales Report
            </button>
          )}
          {can('projects', 'create') && (
            <button
              type="button"
              onClick={openAddProject}
              className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> New Project / Society
            </button>
          )}
        </div>
      </div>

      {/* Project Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.projects.map((p) => {
          const pFlats = state.flats.filter((f) => f.projectId === p.id);
          const sold = pFlats.filter((f) => f.status === 'Sold').length;
          const booked = pFlats.filter((f) => f.status === 'Booked').length;
          const avail = pFlats.filter((f) => f.status === 'Available').length;
          const isSelected = activeProject?.id === p.id;
          return (
            <div
              key={p.id}
              onClick={() => setSelectedProjectId(p.id)}
              className={`rounded-[22px] p-5 border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-[#1A120F] text-white border-[#1A120F] shadow-elevated'
                  : 'bg-white text-[#1A120F] border-black/5 shadow-card hover:border-[#6DB6F4]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-[#6DB6F4]' : 'text-[#1E75C4]'}`}>
                    {p.code} • {p.stage}
                  </span>
                  <h3 className="text-base font-bold mt-0.5">{p.name}</h3>
                  <div className={`text-xs mt-0.5 ${isSelected ? 'text-white/60' : 'text-[#1A120F]/55'}`}>
                    {p.location}
                  </div>
                </div>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  {can('projects', 'edit') && (
                    <button
                      type="button"
                      onClick={() => openEditProject(p)}
                      className={`p-1.5 rounded-full ${isSelected ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {can('projects', 'delete') && state.projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: 'project', id: p.id, label: p.name })}
                      className="p-1.5 rounded-full hover:bg-red-500/20 text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-1.5 text-center text-[11px]">
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-white/10' : 'bg-[#F6F7F9]'}`}>
                  <div className="opacity-65">Total</div>
                  <div className="font-bold text-sm">{pFlats.length}</div>
                </div>
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-white/10' : 'bg-emerald-50 text-emerald-800'}`}>
                  <div className="opacity-75">Sold</div>
                  <div className="font-bold text-sm">{sold}</div>
                </div>
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-white/10' : 'bg-[#6DB6F4]/15 text-[#1E75C4]'}`}>
                  <div className="opacity-75">Booked</div>
                  <div className="font-bold text-sm">{booked}</div>
                </div>
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-white/10' : 'bg-[#F6F7F9]'}`}>
                  <div className="opacity-65">Open</div>
                  <div className="font-bold text-sm">{avail}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Project Workspace */}
      {activeProject && (
        <div className="rounded-[24px] bg-white p-6 border border-black/5 shadow-card space-y-5">
          {/* Summary Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-black/5">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-[#1A120F]">{activeProject.name} — Units & Bookings</h2>
                <Badge tone="sky">{activeProject.progress}% Complete</Badge>
              </div>
              <p className="text-xs text-[#1A120F]/60 mt-0.5">
                Total Units: <strong>{projectStats.total}</strong> • Sold: <strong>{projectStats.sold}</strong> • Booked:{' '}
                <strong>{projectStats.booked}</strong> • Available: <strong>{projectStats.available}</strong> • Sales Value:{' '}
                <strong>{formatCompactINR(projectStats.salesVal)}</strong> • Collected:{' '}
                <strong className="text-emerald-700">{formatCompactINR(projectStats.collected)}</strong> • Project Expenses (Bills & Materials):{' '}
                <strong>{formatCompactINR(projectStats.billedExpense + projectStats.materialExpense)}</strong>
              </p>
            </div>

            {can('projects', 'create') && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkModalOpen(true)}
                  className="px-3.5 py-2 rounded-full bg-[#6DB6F4]/20 hover:bg-[#6DB6F4]/35 text-[#1E75C4] text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" /> Bulk Generate Units
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingFlat(null);
                    setFlatForm({
                      flatNumber: '',
                      tower: activeProject.towers[0] || 'Tower A',
                      floor: 1,
                      category: '2 BHK',
                      areaSqFt: 1080,
                      basePrice: 6800000,
                      otherCharges: 350000,
                    });
                    setFlatModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Flat / Unit
                </button>
              </div>
            )}
          </div>

          {/* Filters & View Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['ALL', 'Available', 'Booked', 'Sold'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    statusFilter === st ? 'bg-[#1A120F] text-white' : 'bg-[#F6F7F9] text-[#1A120F]/70'
                  }`}
                >
                  {st === 'ALL' ? 'All Units' : st}
                </button>
              ))}
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'ALL' | FlatCategory)}
                className="px-3.5 py-1.5 rounded-full bg-[#F6F7F9] text-xs font-semibold"
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={towerFilter}
                onChange={(e) => setTowerFilter(e.target.value)}
                className="px-3.5 py-1.5 rounded-full bg-[#F6F7F9] text-xs font-semibold"
              >
                <option value="ALL">All Towers</option>
                {activeProject.towers.map((tw) => (
                  <option key={tw} value={tw}>{tw}</option>
                ))}
              </select>
            </div>

            <div className="inline-flex rounded-full bg-[#F6F7F9] p-1">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                  viewMode === 'grid' ? 'bg-white shadow-xs text-[#1A120F]' : 'text-[#1A120F]/55'
                }`}
              >
                <Grid className="w-3.5 h-3.5" /> Unit Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-3 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${
                  viewMode === 'table' ? 'bg-white shadow-xs text-[#1A120F]' : 'text-[#1A120F]/55'
                }`}
              >
                <List className="w-3.5 h-3.5" /> Sales Table
              </button>
            </div>
          </div>

          {/* GRID VIEW */}
          {viewMode === 'grid' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {projectFlats.map((f) => (
                <div
                  key={f.id}
                  className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
                    f.status === 'Sold'
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : f.status === 'Booked'
                      ? 'bg-[#6DB6F4]/10 border-[#6DB6F4]/40'
                      : 'bg-[#F6F7F9] border-black/5 hover:border-[#1A120F]/30'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-[#1A120F] flex items-center gap-1.5">
                          <Home className="w-4 h-4 text-[#1A120F]/60" /> {f.flatNumber}
                        </div>
                        <div className="text-[11px] text-[#1A120F]/55">
                          {f.tower} • Floor {f.floor} • {f.category}
                        </div>
                      </div>
                      <Badge
                        tone={f.status === 'Sold' ? 'success' : f.status === 'Booked' ? 'sky' : 'neutral'}
                      >
                        {f.status}
                      </Badge>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between text-xs">
                      <span className="text-[#1A120F]/60">{f.areaSqFt} sq.ft</span>
                      <span className="font-bold text-sm text-[#1A120F]">{formatCompactINR(f.totalPrice)}</span>
                    </div>

                    {f.booking && (
                      <div className="mt-2.5 p-2.5 rounded-xl bg-white/80 border border-black/5 text-[11px]">
                        <div className="font-bold text-[#1A120F] truncate">{f.booking.customerName}</div>
                        <div className="text-[#1A120F]/60">
                          Paid: {formatCompactINR(f.booking.totalPaid)} / {formatCompactINR(f.totalPrice)}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-black/5 flex items-center justify-between gap-1">
                    {f.status === 'Available' && can('projects', 'edit') ? (
                      <button
                        type="button"
                        onClick={() => openBookingModal(f)}
                        className="px-3 py-1.5 rounded-full bg-[#1A120F] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <UserCheck className="w-3 h-3" /> Book Flat
                      </button>
                    ) : f.booking ? (
                      <button
                        type="button"
                        onClick={() => openBookingModal(f)}
                        className="px-3 py-1.5 rounded-full bg-white border border-black/10 text-[#1A120F] text-[11px] font-semibold"
                      >
                        Manage Booking
                      </button>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-1">
                      {can('projects', 'edit') && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFlat(f);
                            setFlatForm({
                              flatNumber: f.flatNumber,
                              tower: f.tower,
                              floor: f.floor,
                              category: f.category,
                              areaSqFt: f.areaSqFt,
                              basePrice: f.basePrice,
                              otherCharges: f.otherCharges,
                            });
                            setFlatModalOpen(true);
                          }}
                          className="p-1.5 rounded-full hover:bg-white"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {can('projects', 'delete') && (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ type: 'flat', id: f.id, label: `Flat ${f.flatNumber}` })}
                          className="p-1.5 rounded-full hover:bg-red-100 text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TABLE VIEW */}
          {viewMode === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                    <th className="py-3 px-3">Unit</th>
                    <th className="py-3 px-3">Category & Area</th>
                    <th className="py-3 px-3 text-right">Total Price</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Customer Details</th>
                    <th className="py-3 px-3">Booking / Sale Date</th>
                    <th className="py-3 px-3 text-right">Paid</th>
                    <th className="py-3 px-3 text-right">Remaining</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {projectFlats.map((f) => {
                    const remaining = f.booking ? Math.max(0, f.totalPrice - f.booking.totalPaid) : f.totalPrice;
                    return (
                    <tr key={f.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3 px-3 font-bold whitespace-nowrap">{f.flatNumber} ({f.tower})</td>
                      <td className="py-3 px-3 whitespace-nowrap">{f.category} • {f.areaSqFt} sq.ft</td>
                      <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(f.totalPrice)}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <Badge tone={f.status === 'Sold' ? 'success' : f.status === 'Booked' ? 'sky' : 'neutral'}>
                          {f.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 min-w-[170px] max-w-[220px]">
                        {f.booking ? (
                          <div>
                            <div className="font-bold truncate">{f.booking.customerName}</div>
                            <div className="text-[#1A120F]/55 whitespace-nowrap">{f.booking.customerPhone}</div>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#1A120F]/65 whitespace-nowrap">
                        {f.booking ? formatDate(f.booking.saleDate || f.booking.bookingDate) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {f.booking ? formatINR(f.booking.totalPaid) : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-semibold text-[#1A120F]/70 whitespace-nowrap">
                        {f.booking ? formatINR(remaining) : formatINR(f.totalPrice)}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {(can('projects', 'edit') || f.booking) && (
                            <button
                              type="button"
                              onClick={() => openBookingModal(f)}
                              className="px-3 py-1 rounded-full bg-[#1A120F] text-white text-[11px] font-semibold whitespace-nowrap"
                            >
                              {f.status === 'Available' ? 'Book' : can('projects', 'edit') ? 'Booking' : 'View'}
                            </button>
                          )}
                          {can('projects', 'delete') && (
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'flat', id: f.id, label: `Flat ${f.flatNumber}` })}
                              className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );})}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT PROJECT MODAL */}
      <Modal
        open={projectModalOpen}
        onClose={() => setProjectModalOpen(false)}
        title={editingProject ? 'Edit Project / Society' : 'Create New Construction Project / Society'}
      >
        <form onSubmit={handleSaveProject} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Project / Society Name *</label>
              <input
                required
                value={projForm.name}
                onChange={(e) => setProjForm({ ...projForm, name: e.target.value })}
                placeholder="e.g. Emerald Park (Society D)"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Project Code</label>
              <input
                value={projForm.code}
                onChange={(e) => setProjForm({ ...projForm, code: e.target.value })}
                placeholder="e.g. EMP-D"
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location *</label>
              <input
                required
                value={projForm.location}
                onChange={(e) => setProjForm({ ...projForm, location: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stage</label>
              <select
                value={projForm.stage}
                onChange={(e) => setProjForm({ ...projForm, stage: e.target.value as ProjectSociety['stage'] })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="Foundation">Foundation</option>
                <option value="Superstructure">Superstructure</option>
                <option value="Finishing">Finishing</option>
                <option value="Ready to Move">Ready to Move</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Construction Progress (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={projForm.progress}
                onChange={(e) => setProjForm({ ...projForm, progress: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Towers / Wings (comma separated)</label>
              <input
                value={projForm.towersText}
                onChange={(e) => setProjForm({ ...projForm, towersText: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Total Floors</label>
              <input
                type="number"
                min={1}
                value={projForm.totalFloors}
                onChange={(e) => setProjForm({ ...projForm, totalFloors: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setProjectModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              {editingProject ? 'Save Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD / EDIT SINGLE FLAT MODAL */}
      <Modal
        open={flatModalOpen}
        onClose={() => setFlatModalOpen(false)}
        title={editingFlat ? `Edit Unit ${editingFlat.flatNumber}` : 'Add New Flat / Unit'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveFlat} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Flat / Unit Number *</label>
              <input
                required
                value={flatForm.flatNumber}
                onChange={(e) => setFlatForm({ ...flatForm, flatNumber: e.target.value })}
                placeholder="e.g. A-401"
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tower / Wing</label>
              <input
                value={flatForm.tower}
                onChange={(e) => setFlatForm({ ...flatForm, tower: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Floor</label>
              <input
                type="number"
                min={0}
                value={flatForm.floor}
                onChange={(e) => setFlatForm({ ...flatForm, floor: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={flatForm.category}
                onChange={(e) => setFlatForm({ ...flatForm, category: e.target.value as FlatCategory })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Carpet Area (Sq.ft)</label>
              <input
                type="number"
                min={100}
                value={flatForm.areaSqFt}
                onChange={(e) => setFlatForm({ ...flatForm, areaSqFt: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Base Price (₹)</label>
              <input
                type="number"
                min={0}
                value={flatForm.basePrice}
                onChange={(e) => setFlatForm({ ...flatForm, basePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1">Floor Rise / Parking / Other Charges (₹)</label>
              <input
                type="number"
                min={0}
                value={flatForm.otherCharges}
                onChange={(e) => setFlatForm({ ...flatForm, otherCharges: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>
          <div className="rounded-xl bg-[#F6F7F9] px-4 py-2.5 flex justify-between text-xs font-bold">
            <span>Total Unit Price</span>
            <span>{formatINR(Number(flatForm.basePrice) + Number(flatForm.otherCharges))}</span>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFlatModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Unit
            </button>
          </div>
        </form>
      </Modal>

      {/* BULK UNIT GENERATOR MODAL */}
      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Bulk Generate Flats / Units"
        subtitle="Quickly populate multiple floors (e.g. 20 or 200 units in Society A)"
        maxWidth="md"
      >
        <form onSubmit={handleBulkGenerate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Tower Name</label>
              <input
                value={bulkForm.tower}
                onChange={(e) => setBulkForm({ ...bulkForm, tower: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit Prefix</label>
              <input
                value={bulkForm.prefix}
                onChange={(e) => setBulkForm({ ...bulkForm, prefix: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">From Floor</label>
              <input
                type="number"
                min={1}
                value={bulkForm.fromFloor}
                onChange={(e) => setBulkForm({ ...bulkForm, fromFloor: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">To Floor</label>
              <input
                type="number"
                min={bulkForm.fromFloor}
                value={bulkForm.toFloor}
                onChange={(e) => setBulkForm({ ...bulkForm, toFloor: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Units per Floor</label>
              <input
                type="number"
                min={1}
                max={12}
                value={bulkForm.unitsPerFloor}
                onChange={(e) => setBulkForm({ ...bulkForm, unitsPerFloor: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={bulkForm.category}
                onChange={(e) => setBulkForm({ ...bulkForm, category: e.target.value as FlatCategory })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Area (Sq.ft)</label>
              <input
                type="number"
                value={bulkForm.areaSqFt}
                onChange={(e) => setBulkForm({ ...bulkForm, areaSqFt: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Base Price (₹)</label>
              <input
                type="number"
                value={bulkForm.basePrice}
                onChange={(e) => setBulkForm({ ...bulkForm, basePrice: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>
          <div className="rounded-xl bg-[#6DB6F4]/15 px-4 py-2.5 text-xs font-semibold text-[#1E75C4]">
            Will generate {Math.max(0, (bulkForm.toFloor - bulkForm.fromFloor + 1) * bulkForm.unitsPerFloor)} Available units
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBulkModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Generate Units
            </button>
          </div>
        </form>
      </Modal>

      {/* BOOKING & SALES LIFECYCLE MODAL */}
      <Modal
        open={Boolean(bookingModalFlat)}
        onClose={() => setBookingModalFlat(null)}
        title={
          bookingModalFlat?.status === 'Available'
            ? `Book Flat ${bookingModalFlat.flatNumber} (${bookingModalFlat.category})`
            : `Booking & Sale Details — ${bookingModalFlat?.flatNumber}`
        }
        subtitle={bookingModalFlat ? `Unit Price: ${formatINR(bookingModalFlat.totalPrice)} • Status: ${bookingModalFlat.status}` : ''}
      >
        {bookingModalFlat && (
          <form onSubmit={handleSaveBooking} className="space-y-4">
            {bookingModalFlat.status === 'Available' && (
              <div>
                <label className="block text-xs font-semibold mb-1">Link Existing CRM Customer Enquiry (Optional)</label>
                <select
                  value={bookForm.leadId || ''}
                  onChange={(e) => {
                    const lead = state.leads.find((l) => l.id === e.target.value);
                    if (lead) {
                      setBookForm({
                        ...bookForm,
                        leadId: lead.id,
                        customerName: lead.customerName,
                        customerPhone: lead.phone,
                        customerEmail: lead.email,
                        customerAddress: lead.city,
                      });
                    } else {
                      setBookForm({ ...bookForm, leadId: '' });
                    }
                  }}
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                >
                  <option value="">-- Enter New Buyer Details --</option>
                  {state.leads
                    .filter((l) => l.status !== 'Closed')
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.customerName} ({l.phone} • {l.preferredCategory})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Buyer Full Name *</label>
                <input
                  required
                  value={bookForm.customerName}
                  onChange={(e) => setBookForm({ ...bookForm, customerName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Phone *</label>
                <input
                  required
                  value={bookForm.customerPhone}
                  onChange={(e) => setBookForm({ ...bookForm, customerPhone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email</label>
                <input
                  type="email"
                  value={bookForm.customerEmail}
                  onChange={(e) => setBookForm({ ...bookForm, customerEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Booking Date</label>
                <input
                  type="date"
                  value={bookForm.bookingDate}
                  onChange={(e) => setBookForm({ ...bookForm, bookingDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Token / Booking Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={bookForm.bookingAmount}
                  onChange={(e) => setBookForm({ ...bookForm, bookingAmount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Total Amount Paid So Far (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={bookForm.totalPaid}
                  onChange={(e) => setBookForm({ ...bookForm, totalPaid: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm font-bold"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Payment Plan & Notes</label>
                <input
                  value={bookForm.paymentPlan}
                  onChange={(e) => setBookForm({ ...bookForm, paymentPlan: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#F6F7F9] px-4 py-2.5 flex items-center justify-between text-xs">
              <span>Remaining Receivable</span>
              <span className="font-bold text-sm">
                {formatINR(Math.max(0, bookingModalFlat.totalPrice - bookForm.totalPaid))}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {bookingModalFlat.status !== 'Available' && can('projects', 'edit') && (
                <div className="flex items-center gap-2">
                  {bookingModalFlat.status === 'Booked' && (
                    <button
                      type="button"
                      onClick={() => {
                        convertFlatToSold(bookingModalFlat.id, bookingModalFlat.totalPrice, todayISO());
                        setBookingModalFlat(null);
                      }}
                      className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Finalize & Mark Sold
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const flatToCancel = bookingModalFlat;
                      setBookingModalFlat(null);
                      setConfirmDelete({
                        type: 'cancel_booking',
                        id: flatToCancel.id,
                        label: `Flat ${flatToCancel.flatNumber} booking for ${flatToCancel.booking?.customerName}`,
                      });
                    }}
                    className="px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Cancel Booking
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button type="button" onClick={() => setBookingModalFlat(null)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
                  Close
                </button>
                {can('projects', 'edit') && (
                  <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
                    {bookingModalFlat.status === 'Available' ? 'Confirm Booking' : 'Update Booking'}
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title={confirmDelete?.type === 'cancel_booking' ? 'Cancel Flat Booking' : 'Confirm Deletion'}
        message={
          confirmDelete?.type === 'cancel_booking'
            ? `Release "${confirmDelete.label}" back to Available inventory?`
            : `Delete "${confirmDelete?.label}"?`
        }
        confirmLabel={confirmDelete?.type === 'cancel_booking' ? 'Release Flat' : 'Delete'}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'project') deleteProject(confirmDelete.id);
          if (confirmDelete.type === 'flat') deleteFlat(confirmDelete.id);
          if (confirmDelete.type === 'cancel_booking') cancelFlatBooking(confirmDelete.id);
        }}
      />
    </div>
  );
};
