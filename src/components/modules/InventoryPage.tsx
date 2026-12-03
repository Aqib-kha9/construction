import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Edit3,
  Eye,
  Layers,
  Package,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MaterialCategory, MaterialItem, StockTransaction, StockTxType } from '../../types/domain';
import { formatCompactINR, formatDate, formatINR, formatNumber, todayISO } from '../../utils/format';
import { downloadCSV } from '../../utils/csv';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';

interface InventoryPageProps {
  searchQuery: string;
  openCreateSignal: number;
}

type InventorySubTab = 'catalog' | 'ledger' | 'categories' | 'low_stock' | 'report';

const UNITS = ['Bags', 'Tons', 'Blocks', 'Bundles', 'Lengths', 'Boxes', 'Pieces', 'Sq.ft', 'Cubic Meter', 'Liters'];

export const InventoryPage: React.FC<InventoryPageProps> = ({ searchQuery, openCreateSignal }) => {
  const {
    state,
    can,
    addCategory,
    updateCategory,
    deleteCategory,
    addMaterial,
    updateMaterial,
    deleteMaterial,
    addStockTransaction,
    updateStockTransaction,
    deleteStockTransaction,
  } = useApp();

  const [subTab, setSubTab] = useState<InventorySubTab>('catalog');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [txTypeFilter, setTxTypeFilter] = useState<'ALL' | StockTxType>('ALL');

  // Modals
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<MaterialItem | null>(null);
  const [viewingMaterial, setViewingMaterial] = useState<MaterialItem | null>(null);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<StockTransaction | null>(null);

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<MaterialCategory | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'material' | 'category' | 'tx';
    id: string;
    label: string;
  } | null>(null);

  // Material Form
  const emptyMatForm = {
    categoryId: state.categories[0]?.id || '',
    name: '',
    description: '',
    size: '',
    color: '',
    specification: '',
    unit: 'Bags',
    currentStock: 0,
    minStockLevel: 50,
    unitPrice: 0,
    preferredVendorId: state.vendors[0]?.id || '',
  };
  const [matForm, setMatForm] = useState(emptyMatForm);

  // Stock Tx Form
  const emptyTxForm = {
    materialId: state.materials[0]?.id || '',
    type: 'IN' as StockTxType,
    quantity: 1,
    unitPrice: state.materials[0]?.unitPrice || 0,
    vendorId: state.vendors[0]?.id || '',
    projectId: state.projects[0]?.id || '',
    contractorId: state.vendors.find((v) => v.partyType !== 'Vendor')?.id || '',
    issuedTo: '',
    invoiceOrChallanNo: '',
    date: todayISO(),
    remarks: '',
  };
  const [txForm, setTxForm] = useState(emptyTxForm);

  // Category Form
  const [catForm, setCatForm] = useState({ name: '', description: '', colorTag: '#6DB6F4' });

  useEffect(() => {
    if (openCreateSignal > 0 && can('inventory', 'create')) {
      openAddMaterial();
    }
  }, [openCreateSignal]);

  const openAddMaterial = () => {
    setEditingMaterial(null);
    setMatForm({
      ...emptyMatForm,
      categoryId: state.categories[0]?.id || '',
      preferredVendorId: state.vendors[0]?.id || '',
    });
    setMaterialModalOpen(true);
  };

  const openEditMaterial = (m: MaterialItem) => {
    setEditingMaterial(m);
    setMatForm({
      categoryId: m.categoryId,
      name: m.name,
      description: m.description,
      size: m.size,
      color: m.color,
      specification: m.specification,
      unit: m.unit,
      currentStock: m.currentStock,
      minStockLevel: m.minStockLevel,
      unitPrice: m.unitPrice,
      preferredVendorId: m.preferredVendorId,
    });
    setMaterialModalOpen(true);
  };

  const openStockTx = (type: StockTxType, presetMaterialId?: string) => {
    const mat = state.materials.find((m) => m.id === (presetMaterialId || state.materials[0]?.id));
    setEditingTx(null);
    setTxForm({
      ...emptyTxForm,
      materialId: mat?.id || '',
      type,
      quantity: 10,
      unitPrice: mat?.unitPrice || 0,
      vendorId: mat?.preferredVendorId || state.vendors[0]?.id || '',
      projectId: state.projects[0]?.id || '',
      contractorId: state.vendors.find((v) => v.partyType !== 'Vendor')?.id || '',
      invoiceOrChallanNo: `${type === 'IN' ? 'INV' : type === 'OUT' ? 'ISS' : 'RET'}-${Date.now().toString().slice(-4)}`,
      date: todayISO(),
      remarks: '',
      issuedTo: '',
    });
    setTxModalOpen(true);
  };

  const openEditTx = (tx: StockTransaction) => {
    setEditingTx(tx);
    setTxForm({
      materialId: tx.materialId,
      type: tx.type,
      quantity: tx.quantity,
      unitPrice: tx.unitPrice,
      vendorId: tx.vendorId || '',
      projectId: tx.projectId || '',
      contractorId: tx.contractorId || '',
      issuedTo: tx.issuedTo || '',
      invoiceOrChallanNo: tx.invoiceOrChallanNo,
      date: tx.date,
      remarks: tx.remarks,
    });
    setTxModalOpen(true);
  };

  const handleSaveMaterial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matForm.name.trim()) return;
    if (editingMaterial) {
      updateMaterial({
        ...editingMaterial,
        ...matForm,
      });
    } else {
      addMaterial({
        ...matForm,
        totalPurchased: matForm.currentStock,
        totalIssued: 0,
      });
    }
    setMaterialModalOpen(false);
  };

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = Number(txForm.quantity) * Number(txForm.unitPrice);
    if (editingTx) {
      const ok = updateStockTransaction({
        ...editingTx,
        ...txForm,
        quantity: Number(txForm.quantity),
        unitPrice: Number(txForm.unitPrice),
        totalAmount,
      });
      if (ok) setTxModalOpen(false);
    } else {
      const ok = addStockTransaction({
        ...txForm,
        quantity: Number(txForm.quantity),
        unitPrice: Number(txForm.unitPrice),
        totalAmount,
      });
      if (ok) setTxModalOpen(false);
    }
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    if (editingCat) {
      updateCategory({ ...editingCat, ...catForm });
    } else {
      addCategory(catForm);
    }
    setCatModalOpen(false);
  };

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.materials.filter((m) => {
      const matchesCat = catFilter === 'all' || m.categoryId === catFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.specification.toLowerCase().includes(q) ||
        m.size.toLowerCase().includes(q) ||
        m.color.toLowerCase().includes(q);
      const matchesLow = subTab === 'low_stock' ? m.currentStock <= m.minStockLevel : true;
      return matchesCat && matchesQuery && matchesLow;
    });
  }, [state.materials, catFilter, searchQuery, subTab]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.stockTransactions.filter((tx) => {
      if (txTypeFilter !== 'ALL' && tx.type !== txTypeFilter) return false;
      if (!q) return true;
      const mat = state.materials.find((m) => m.id === tx.materialId);
      const proj = state.projects.find((p) => p.id === tx.projectId);
      const party =
        state.vendors.find((v) => v.id === tx.vendorId) ||
        state.vendors.find((v) => v.id === tx.contractorId);
      return (
        tx.invoiceOrChallanNo.toLowerCase().includes(q) ||
        tx.remarks.toLowerCase().includes(q) ||
        (mat?.name.toLowerCase().includes(q) ?? false) ||
        (proj?.name.toLowerCase().includes(q) ?? false) ||
        (party?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.stockTransactions, state.materials, state.projects, state.vendors, txTypeFilter, searchQuery]);

  const lowStockMaterials = useMemo(
    () => state.materials.filter((m) => m.currentStock <= m.minStockLevel),
    [state.materials]
  );

  const totalValuation = useMemo(
    () => state.materials.reduce((s, m) => s + m.currentStock * m.unitPrice, 0),
    [state.materials]
  );

  const exportStockCSV = () => {
    downloadCSV(
      `material-stock-report-${todayISO()}.csv`,
      ['Material', 'Category', 'Size', 'Color', 'Specification', 'Unit', 'Purchased', 'Used/Issued', 'Available', 'Min Level', 'Unit Rate', 'Stock Value', 'Status'],
      state.materials.map((m) => {
        const cat = state.categories.find((c) => c.id === m.categoryId)?.name || '';
        return [
          m.name,
          cat,
          m.size,
          m.color,
          m.specification,
          m.unit,
          m.totalPurchased,
          m.totalIssued,
          m.currentStock,
          m.minStockLevel,
          m.unitPrice,
          m.currentStock * m.unitPrice,
          m.currentStock <= m.minStockLevel ? 'LOW STOCK' : 'HEALTHY',
        ];
      })
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Inventory & Stock Management</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Track construction materials, sizes, colors, purchase entries, site issues & low-stock alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {can('inventory', 'create') && (
            <>
              <button
                type="button"
                onClick={() => openStockTx('IN')}
                className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Stock In (Purchase)
              </button>
              <button
                type="button"
                onClick={() => openStockTx('OUT')}
                className="px-4 py-2 rounded-full bg-[#6DB6F4] hover:bg-[#52a6ef] text-[#1A120F] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Issue Material
              </button>
              <button
                type="button"
                onClick={() => openStockTx('RETURN')}
                className="px-4 py-2 rounded-full bg-white hover:bg-black/5 border border-black/10 text-[#1A120F] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Return
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Total Materials</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{state.materials.length}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">{state.categories.length} Categories</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Available Stock Value</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{formatCompactINR(totalValuation)}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">Live weighted valuation</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Low Stock Alerts</div>
          <div className={`text-2xl font-bold mt-1 ${lowStockMaterials.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {lowStockMaterials.length}
          </div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">Below minimum threshold</div>
        </div>
        <div className="rounded-[20px] bg-white p-4 border border-black/5 shadow-card">
          <div className="text-xs text-[#1A120F]/55 font-medium">Ledger Transactions</div>
          <div className="text-2xl font-bold text-[#1A120F] mt-1">{state.stockTransactions.length}</div>
          <div className="text-[11px] text-[#1A120F]/50 mt-0.5">Purchases, issues & returns</div>
        </div>
      </div>

      {/* Low Stock Urgent Banner */}
      {lowStockMaterials.length > 0 && subTab !== 'low_stock' && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>{lowStockMaterials.length} materials</strong> are running low:{' '}
              {lowStockMaterials.map((m) => `${m.name} (${m.currentStock} ${m.unit})`).join(', ')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSubTab('low_stock')}
            className="text-xs font-bold text-amber-900 underline"
          >
            View Low Stock →
          </button>
        </div>
      )}

      {/* Sub-navigation Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-full bg-white p-1 border border-black/5 shadow-xs gap-1">
          {[
            { id: 'catalog', label: 'Materials Stock' },
            { id: 'ledger', label: `In/Out Ledger (${state.stockTransactions.length})` },
            { id: 'low_stock', label: `Low Stock (${lowStockMaterials.length})` },
            { id: 'categories', label: `Categories (${state.categories.length})` },
            { id: 'report', label: 'Stock Report' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as InventorySubTab)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                subTab === t.id ? 'bg-[#1A120F] text-white' : 'text-[#1A120F]/65 hover:text-[#1A120F]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(subTab === 'catalog' || subTab === 'low_stock') && (
          <div className="flex items-center gap-2">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3.5 py-2 rounded-full bg-white border border-black/10 text-xs font-semibold text-[#1A120F] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {can('inventory', 'create') && (
              <button
                type="button"
                onClick={openAddMaterial}
                className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> New Material
              </button>
            )}
          </div>
        )}
      </div>

      {/* TAB 1 & 3: CATALOG / LOW STOCK */}
      {(subTab === 'catalog' || subTab === 'low_stock') && (
        <div className="rounded-[24px] bg-white border border-black/5 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9]/70 text-[11px] font-bold uppercase tracking-wider text-[#1A120F]/55">
                  <th className="py-3.5 px-4">Material & Specs</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Size / Color</th>
                  <th className="py-3.5 px-4 text-right">Purchased</th>
                  <th className="py-3.5 px-4 text-right">Used</th>
                  <th className="py-3.5 px-4 text-right">Available</th>
                  <th className="py-3.5 px-4 text-right">Rate</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 text-sm">
                {filteredMaterials.map((m) => {
                  const cat = state.categories.find((c) => c.id === m.categoryId);
                  const isLow = m.currentStock <= m.minStockLevel;
                  return (
                    <tr key={m.id} className="hover:bg-[#F6F7F9]/60 transition-colors">
                      <td className="py-3.5 px-4 min-w-[220px] max-w-[260px]">
                        <div className="font-bold text-[#1A120F] truncate" title={m.name}>{m.name}</div>
                        <div className="text-xs text-[#1A120F]/55 truncate" title={m.specification}>{m.specification}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge tone="neutral">{cat?.name || 'Uncategorized'}</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#1A120F]/75 whitespace-nowrap">
                        <div className="font-medium">{m.size || '—'}</div>
                        <div className="text-[#1A120F]/50">{m.color || 'Standard'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-medium text-[#1A120F]/70 whitespace-nowrap">
                        {formatNumber(m.totalPurchased)} {m.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-medium text-[#1A120F]/70 whitespace-nowrap">
                        {formatNumber(m.totalIssued)} {m.unit}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className={`font-bold ${isLow ? 'text-red-600' : 'text-[#1A120F]'}`}>
                          {formatNumber(m.currentStock)} {m.unit}
                        </div>
                        <div className="text-[10px] text-[#1A120F]/45">Min: {m.minStockLevel}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-semibold text-[#1A120F] whitespace-nowrap">
                        {formatINR(m.unitPrice)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isLow ? (
                          <Badge tone="danger">Low Stock</Badge>
                        ) : (
                          <Badge tone="success">In Stock</Badge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {can('inventory', 'create') && (
                            <button
                              type="button"
                              onClick={() => openStockTx('IN', m.id)}
                              title="Purchase / Stock In"
                              className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-bold whitespace-nowrap shrink-0"
                            >
                              +In
                            </button>
                          )}
                          {can('inventory', 'create') && (
                            <button
                              type="button"
                              onClick={() => openStockTx('OUT', m.id)}
                              title="Issue / Use"
                              className="px-2.5 py-1 rounded-full bg-[#6DB6F4]/20 hover:bg-[#6DB6F4]/35 text-[#1E75C4] text-[11px] font-bold whitespace-nowrap shrink-0"
                            >
                              -Out
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingMaterial(m)}
                            title="View Details & History"
                            className="p-1.5 rounded-full hover:bg-black/5 text-[#1A120F]/65"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {can('inventory', 'edit') && (
                            <button
                              type="button"
                              onClick={() => openEditMaterial(m)}
                              title="Edit Material"
                              className="p-1.5 rounded-full hover:bg-black/5 text-[#1A120F]/65"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          {can('inventory', 'delete') && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({ type: 'material', id: m.id, label: m.name })
                              }
                              title="Delete Material"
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
                {filteredMaterials.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-sm text-[#1A120F]/45">
                      No materials match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: STOCK IN / OUT LEDGER */}
      {subTab === 'ledger' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'ALL', label: 'All Transactions' },
              { id: 'IN', label: 'Purchase In' },
              { id: 'OUT', label: 'Site Issues' },
              { id: 'RETURN', label: 'Returns' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTxTypeFilter(t.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                  txTypeFilter === t.id ? 'bg-[#6DB6F4] text-[#1A120F]' : 'bg-white text-[#1A120F]/65'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        <div className="rounded-[24px] bg-white border border-black/5 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9]/70 text-[11px] font-bold uppercase tracking-wider text-[#1A120F]/55">
                  <th className="py-3.5 px-4">Date & Ref</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Material</th>
                  <th className="py-3.5 px-4 text-right">Qty</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Project / Party</th>
                  <th className="py-3.5 px-4">Remarks</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 text-sm">
                {filteredTransactions.map((tx) => {
                  const mat = state.materials.find((m) => m.id === tx.materialId);
                  const proj = state.projects.find((p) => p.id === tx.projectId);
                  const party =
                    state.vendors.find((v) => v.id === tx.vendorId) ||
                    state.vendors.find((v) => v.id === tx.contractorId);
                  return (
                    <tr key={tx.id} className="hover:bg-[#F6F7F9]/60">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-bold text-[#1A120F]">{formatDate(tx.date)}</div>
                        <div className="text-[11px] text-[#1A120F]/50">{tx.invoiceOrChallanNo}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <Badge tone={tx.type === 'IN' ? 'success' : tx.type === 'OUT' ? 'sky' : 'warning'}>
                          {tx.type === 'IN' ? 'Purchase In' : tx.type === 'OUT' ? 'Site Issue' : 'Return'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 min-w-[180px] max-w-[230px]">
                        <div className="font-semibold text-[#1A120F] text-xs truncate" title={mat?.name}>{mat?.name || 'Deleted Material'}</div>
                        <div className="text-[11px] text-[#1A120F]/50 truncate">{mat?.size}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-xs whitespace-nowrap">
                        {tx.type === 'OUT' ? '-' : '+'}
                        {formatNumber(tx.quantity)} {mat?.unit}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-semibold whitespace-nowrap">{formatINR(tx.totalAmount)}</td>
                      <td className="py-3 px-4 text-xs min-w-[180px] max-w-[220px]">
                        <div className="font-medium text-[#1A120F] truncate">{proj?.name || 'General Store'}</div>
                        <div className="text-[#1A120F]/55 truncate">{party?.name || tx.issuedTo || '—'}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#1A120F]/65 min-w-[160px] max-w-[220px] truncate" title={tx.remarks}>{tx.remarks || '—'}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {can('inventory', 'edit') && (
                            <button
                              type="button"
                              onClick={() => openEditTx(tx)}
                              className="p-1.5 rounded-full hover:bg-black/5 text-[#1A120F]/65"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {can('inventory', 'delete') && (
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'tx',
                                  id: tx.id,
                                  label: `${tx.type} ${tx.quantity} ${mat?.unit || ''} (${tx.invoiceOrChallanNo})`,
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

      {/* TAB 4: CATEGORIES CRUD */}
      {subTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {can('inventory', 'create') && (
              <button
                type="button"
                onClick={() => {
                  setEditingCat(null);
                  setCatForm({ name: '', description: '', colorTag: '#6DB6F4' });
                  setCatModalOpen(true);
                }}
                className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Add Category
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.categories.map((cat) => {
              const count = state.materials.filter((m) => m.categoryId === cat.id).length;
              return (
                <div key={cat.id} className="rounded-[22px] bg-white p-5 border border-black/5 shadow-card flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="w-9 h-9 rounded-2xl flex items-center justify-center text-white"
                        style={{ backgroundColor: cat.colorTag }}
                      >
                        <Layers className="w-4 h-4" />
                      </span>
                      <Badge tone="neutral">{count} items</Badge>
                    </div>
                    <h3 className="text-base font-bold text-[#1A120F] mt-3">{cat.name}</h3>
                    <p className="text-xs text-[#1A120F]/60 mt-1">{cat.description}</p>
                  </div>
                  <div className="flex items-center justify-end gap-2 mt-4 pt-3 border-t border-black/5">
                    {can('inventory', 'edit') && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCat(cat);
                          setCatForm({ name: cat.name, description: cat.description, colorTag: cat.colorTag });
                          setCatModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#F6F7F9] hover:bg-black/10 text-xs font-semibold"
                      >
                        Edit
                      </button>
                    )}
                    {can('inventory', 'delete') && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ type: 'category', id: cat.id, label: cat.name })}
                        className="px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: MATERIAL-WISE STOCK REPORT */}
      {subTab === 'report' && (
        <div className="rounded-[24px] bg-white p-6 border border-black/5 shadow-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#1A120F]">Material-wise Stock & Consumption Report</h3>
              <p className="text-xs text-[#1A120F]/55">
                Total Valuation: {formatINR(totalValuation)} across {state.materials.length} SKU items
              </p>
            </div>
            <button
              type="button"
              onClick={exportStockCSV}
              className="px-4 py-2 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-black/5 bg-[#F6F7F9] text-[11px] font-bold uppercase text-[#1A120F]/55">
                  <th className="py-3 px-3">Material</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">Purchased</th>
                  <th className="py-3 px-3 text-right">Used / Issued</th>
                  <th className="py-3 px-3 text-right">Remaining</th>
                  <th className="py-3 px-3 text-right">Consumption %</th>
                  <th className="py-3 px-3 text-right">Stock Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {state.materials.map((m) => {
                  const cat = state.categories.find((c) => c.id === m.categoryId)?.name || '—';
                  const pct = m.totalPurchased > 0 ? Math.round((m.totalIssued / m.totalPurchased) * 100) : 0;
                  return (
                    <tr key={m.id}>
                      <td className="py-3 px-3 font-bold text-[#1A120F] min-w-[200px] max-w-[260px] truncate" title={`${m.name} (${m.size})`}>
                        {m.name} ({m.size})
                      </td>
                      <td className="py-3 px-3 text-[#1A120F]/65 whitespace-nowrap">{cat}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">{formatNumber(m.totalPurchased)} {m.unit}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">{formatNumber(m.totalIssued)} {m.unit}</td>
                      <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatNumber(m.currentStock)} {m.unit}</td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">{pct}%</td>
                      <td className="py-3 px-3 text-right font-bold whitespace-nowrap">{formatINR(m.currentStock * m.unitPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ADD / EDIT MATERIAL MODAL */}
      <Modal
        open={materialModalOpen}
        onClose={() => setMaterialModalOpen(false)}
        title={editingMaterial ? 'Edit Material Specifications' : 'Add New Construction Material'}
        subtitle="Maintain size, color, grade specification, min stock threshold & vendor"
      >
        <form onSubmit={handleSaveMaterial} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Material Name *</label>
              <input
                required
                value={matForm.name}
                onChange={(e) => setMatForm({ ...matForm, name: e.target.value })}
                placeholder="e.g. TMT Steel Bar / Electrical Wire"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Category *</label>
              <select
                required
                value={matForm.categoryId}
                onChange={(e) => setMatForm({ ...matForm, categoryId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Size / Dimension</label>
              <input
                value={matForm.size}
                onChange={(e) => setMatForm({ ...matForm, size: e.target.value })}
                placeholder="e.g. 2.5 Sq.mm / 12mm / 600x600mm"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Color / Finish</label>
              <input
                value={matForm.color}
                onChange={(e) => setMatForm({ ...matForm, color: e.target.value })}
                placeholder="e.g. Red / Matte Ivory / Grey"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Technical Specification / Brand</label>
              <input
                value={matForm.specification}
                onChange={(e) => setMatForm({ ...matForm, specification: e.target.value })}
                placeholder="e.g. IS 694 FRLS 90m Coil / Fe-550D"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Unit *</label>
              <select
                value={matForm.unit}
                onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Unit Rate (₹)</label>
              <input
                type="number"
                min={0}
                value={matForm.unitPrice}
                onChange={(e) => setMatForm({ ...matForm, unitPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">
                {editingMaterial ? 'Current Stock' : 'Opening Stock'}
              </label>
              <input
                type="number"
                min={0}
                value={matForm.currentStock}
                onChange={(e) => setMatForm({ ...matForm, currentStock: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Min Stock Alert Level</label>
              <input
                type="number"
                min={0}
                value={matForm.minStockLevel}
                onChange={(e) => setMatForm({ ...matForm, minStockLevel: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Preferred Vendor</label>
              <select
                value={matForm.preferredVendorId}
                onChange={(e) => setMatForm({ ...matForm, preferredVendorId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="">Select vendor...</option>
                {state.vendors.map((v) => (
                  <option key={v.id} value={v.id}>{v.name} ({v.trade})</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Description</label>
              <textarea
                rows={2}
                value={matForm.description}
                onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMaterialModalOpen(false)}
              className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold"
            >
              {editingMaterial ? 'Save Changes' : 'Create Material'}
            </button>
          </div>
        </form>
      </Modal>

      {/* STOCK IN / OUT / RETURN MODAL */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={
          editingTx
            ? 'Edit Stock Ledger Entry'
            : txForm.type === 'IN'
            ? 'Stock In — Material Purchase Entry'
            : txForm.type === 'OUT'
            ? 'Stock Out — Issue Material to Site'
            : 'Material Return to Store'
        }
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Transaction Type</label>
              <select
                value={txForm.type}
                onChange={(e) => setTxForm({ ...txForm, type: e.target.value as StockTxType })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                <option value="IN">Purchase / Stock In (+)</option>
                <option value="OUT">Site Issue / Used (-)</option>
                <option value="RETURN">Return to Store (+)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Material *</label>
              <select
                required
                value={txForm.materialId}
                onChange={(e) => {
                  const m = state.materials.find((x) => x.id === e.target.value);
                  setTxForm({ ...txForm, materialId: e.target.value, unitPrice: m?.unitPrice || 0 });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} (Avail: {m.currentStock} {m.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Quantity *</label>
              <input
                type="number"
                required
                min={0.01}
                step="any"
                value={txForm.quantity}
                onChange={(e) => setTxForm({ ...txForm, quantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Unit Rate (₹)</label>
              <input
                type="number"
                min={0}
                value={txForm.unitPrice}
                onChange={(e) => setTxForm({ ...txForm, unitPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>

            {txForm.type === 'IN' ? (
              <div>
                <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Vendor / Supplier</label>
                <select
                  value={txForm.vendorId}
                  onChange={(e) => setTxForm({ ...txForm, vendorId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                >
                  {state.vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Contractor / Site Area</label>
                <select
                  value={txForm.contractorId}
                  onChange={(e) => setTxForm({ ...txForm, contractorId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                >
                  <option value="">Internal Site Team</option>
                  {state.vendors
                    .filter((v) => v.partyType !== 'Vendor')
                    .map((v) => (
                      <option key={v.id} value={v.id}>{v.name}</option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Project / Site</label>
              <select
                value={txForm.projectId}
                onChange={(e) => setTxForm({ ...txForm, projectId: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Invoice / Challan No.</label>
              <input
                value={txForm.invoiceOrChallanNo}
                onChange={(e) => setTxForm({ ...txForm, invoiceOrChallanNo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Date</label>
              <input
                type="date"
                required
                value={txForm.date}
                onChange={(e) => setTxForm({ ...txForm, date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>

            {txForm.type !== 'IN' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Floor / Work Location</label>
                <input
                  value={txForm.issuedTo}
                  onChange={(e) => setTxForm({ ...txForm, issuedTo: e.target.value })}
                  placeholder="e.g. Tower A — 9th Floor Slab"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Remarks</label>
              <input
                value={txForm.remarks}
                onChange={(e) => setTxForm({ ...txForm, remarks: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#F6F7F9] px-4 py-2.5 flex items-center justify-between text-xs">
            <span className="font-medium text-[#1A120F]/65">Computed Transaction Value</span>
            <span className="text-base font-bold text-[#1A120F]">
              {formatINR(Number(txForm.quantity) * Number(txForm.unitPrice))}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTxModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm font-medium">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              {editingTx ? 'Update Entry' : 'Record Transaction'}
            </button>
          </div>
        </form>
      </Modal>

      {/* CATEGORY MODAL */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Material Category' : 'New Material Category'}
        maxWidth="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Category Name *</label>
            <input
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Description</label>
            <textarea
              rows={2}
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1A120F]/70 mb-1">Tag Color</label>
            <input
              type="color"
              value={catForm.colorTag}
              onChange={(e) => setCatForm({ ...catForm, colorTag: e.target.value })}
              className="h-10 w-20 rounded-xl border border-black/10 cursor-pointer"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCatModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      {/* VIEW MATERIAL DETAIL MODAL */}
      <Modal
        open={Boolean(viewingMaterial)}
        onClose={() => setViewingMaterial(null)}
        title={viewingMaterial?.name || ''}
        subtitle={viewingMaterial?.specification}
      >
        {viewingMaterial && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-[#F6F7F9]">
                <div className="text-[11px] text-[#1A120F]/55">Available</div>
                <div className="text-lg font-bold">{viewingMaterial.currentStock} {viewingMaterial.unit}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6F7F9]">
                <div className="text-[11px] text-[#1A120F]/55">Purchased</div>
                <div className="text-lg font-bold">{viewingMaterial.totalPurchased} {viewingMaterial.unit}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6F7F9]">
                <div className="text-[11px] text-[#1A120F]/55">Used / Issued</div>
                <div className="text-lg font-bold">{viewingMaterial.totalIssued} {viewingMaterial.unit}</div>
              </div>
              <div className="p-3 rounded-2xl bg-[#F6F7F9]">
                <div className="text-[11px] text-[#1A120F]/55">Size / Color</div>
                <div className="text-xs font-bold mt-1">{viewingMaterial.size} • {viewingMaterial.color}</div>
              </div>
            </div>
            <p className="text-xs text-[#1A120F]/70">{viewingMaterial.description}</p>
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#1A120F]/55 mb-2">
                Movement History
              </h4>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {state.stockTransactions
                  .filter((t) => t.materialId === viewingMaterial.id)
                  .map((t) => (
                    <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-[#F6F7F9] text-xs">
                      <div>
                        <span className="font-bold">{t.type}</span> • {formatDate(t.date)} • {t.invoiceOrChallanNo}
                        <div className="text-[#1A120F]/55">{t.remarks || t.issuedTo || '—'}</div>
                      </div>
                      <span className="font-bold">
                        {t.type === 'OUT' ? '-' : '+'}
                        {t.quantity} {viewingMaterial.unit}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* CONFIRM DELETE */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Confirm Deletion"
        message={`Are you sure you want to delete "${confirmDelete?.label}"? This action updates inventory records immediately.`}
        confirmLabel="Delete"
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'material') deleteMaterial(confirmDelete.id);
          if (confirmDelete.type === 'category') deleteCategory(confirmDelete.id);
          if (confirmDelete.type === 'tx') deleteStockTransaction(confirmDelete.id);
        }}
      />
    </div>
  );
};
