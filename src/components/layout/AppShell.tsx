import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  HardHat,
  ReceiptIndianRupee,
  Building2,
  UsersRound,
  BarChart3,
  ShieldCheck,
  Search,
  Plus,
  LogOut,
  Menu,
  X,
  ArrowUpDown,
  ChevronDown,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ModuleKey } from '../../types/domain';
import { formatCompactINR } from '../../utils/format';

export type NavTab = ModuleKey;

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab, contextProjectId?: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onQuickCreate: (type: 'material' | 'vendor' | 'bill' | 'project' | 'lead') => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  key: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'inventory', label: 'Inventory & Stock', icon: Package },
  { key: 'vendors', label: 'Vendors & Contractors', icon: HardHat },
  { key: 'billing', label: 'Billing & Payments', icon: ReceiptIndianRupee },
  { key: 'projects', label: 'Projects & Flats', icon: Building2 },
  { key: 'crm', label: 'Customer CRM', icon: UsersRound },
  { key: 'reports', label: 'Reports', icon: BarChart3 },
  { key: 'users', label: 'Users & Access', icon: ShieldCheck },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  searchQuery,
  onSearchChange,
  onQuickCreate,
  children,
}) => {
  const { state, currentUser, can, quickSwitchUser, logout } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userSwitchOpen, setUserSwitchOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const lowStockCount = useMemo(
    () => state.materials.filter((m) => m.currentStock <= m.minStockLevel).length,
    [state.materials]
  );

  const visibleNavItems = NAV_ITEMS.filter((item) => can(item.key, 'view'));

  // Global live search popover matches when searchQuery has 2+ chars
  const globalMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{ id: string; label: string; sub: string; tab: NavTab }> = [];

    if (can('inventory', 'view')) {
      state.materials
        .filter((m) => m.name.toLowerCase().includes(q) || m.specification.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((m) =>
          results.push({
            id: m.id,
            label: m.name,
            sub: `Material • ${m.currentStock} ${m.unit} left`,
            tab: 'inventory',
          })
        );
    }
    if (can('vendors', 'view')) {
      state.vendors
        .filter((v) => v.name.toLowerCase().includes(q) || v.trade.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((v) =>
          results.push({
            id: v.id,
            label: v.name,
            sub: `${v.partyType} • ${v.trade}`,
            tab: 'vendors',
          })
        );
    }
    if (can('projects', 'view')) {
      state.flats
        .filter(
          (f) =>
            f.flatNumber.toLowerCase().includes(q) ||
            f.booking?.customerName.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .forEach((f) => {
          const proj = state.projects.find((p) => p.id === f.projectId);
          results.push({
            id: f.id,
            label: `Flat ${f.flatNumber} (${f.category})`,
            sub: `${proj?.name ?? ''} • ${f.status} • ${formatCompactINR(f.totalPrice)}`,
            tab: 'projects',
          });
        });
    }
    if (can('crm', 'view')) {
      state.leads
        .filter((l) => l.customerName.toLowerCase().includes(q) || l.phone.includes(q))
        .slice(0, 3)
        .forEach((l) =>
          results.push({
            id: l.id,
            label: l.customerName,
            sub: `CRM Lead • ${l.status} • ${l.preferredCategory}`,
            tab: 'crm',
          })
        );
    }
    return results;
  }, [searchQuery, state, currentUser]);

  const primaryCtaConfig = useMemo(() => {
    switch (activeTab) {
      case 'inventory':
        return can('inventory', 'create') ? { label: 'Add material', type: 'material' as const } : null;
      case 'vendors':
        return can('vendors', 'create') ? { label: 'Add vendor / contractor', type: 'vendor' as const } : null;
      case 'billing':
        return can('billing', 'create') ? { label: 'Upload / add bill', type: 'bill' as const } : null;
      case 'projects':
        return can('projects', 'create') ? { label: 'Add project', type: 'project' as const } : null;
      case 'crm':
        return can('crm', 'create') ? { label: 'Add new enquiry', type: 'lead' as const } : null;
      default:
        return null;
    }
  }, [activeTab, currentUser]);

  const sidebarContent = (
    <div className="flex flex-col h-full text-white px-4 py-5 select-none overflow-hidden">
      {/* Brand */}
      <div className="flex items-center justify-between px-2 mb-6 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#6DB6F4] text-[#1A120F] flex items-center justify-center font-black shadow-sm">
            <Building2 className="w-4 h-4" />
          </div>
          <span className="text-[21px] font-bold tracking-tight">Softution</span>
        </div>
        <button
          type="button"
          className="lg:hidden text-white/60 hover:text-white"
          onClick={() => setMobileMenuOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Middle Sidebar Area */}
      <div className="flex-1 min-h-0 overflow-y-auto dark-scroll pr-1">
      {/* Main Nav */}
      <nav className="space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectTab(item.key);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
                active
                  ? 'bg-white/12 text-white shadow-sm'
                  : 'text-white/65 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className={`w-4 h-4 ${active ? 'text-[#6DB6F4]' : 'text-white/55'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.key === 'inventory' && lowStockCount > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-400/20 text-amber-300">
                  {lowStockCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Members Section (matching Elevio screenshot) */}
      <div className="mt-7 pt-5 border-t border-white/10">
        <div className="flex items-center justify-between px-2 mb-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-white/45">
            Team Members
          </span>
          {can('users', 'view') && (
            <button
              type="button"
              onClick={() => onSelectTab('users')}
              title="Manage Users & Access"
              className="w-5 h-5 rounded-full hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="space-y-2.5 px-1">
          {state.users
            .filter((u) => u.active)
            .slice(0, 3)
            .map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => quickSwitchUser(u.id)}
                title={`Click to switch session to ${u.name}`}
                className="w-full flex items-center gap-2.5 text-left group rounded-xl p-1 hover:bg-white/5 transition-colors"
              >
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 ring-1 ring-white/15"
                  style={{ backgroundColor: u.avatarBg }}
                >
                  {u.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white/90 truncate group-hover:text-[#6DB6F4]">
                    {u.name}
                  </div>
                  <div className="text-[10.5px] text-white/45 truncate">{u.roleTitle}</div>
                </div>
              </button>
            ))}
        </div>
      </div>

      {/* Projects Section (matching Elevio screenshot) */}
      {can('projects', 'view') && (
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center justify-between px-2 mb-3">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-white/45">
              Projects
            </span>
            {can('projects', 'create') && (
              <button
                type="button"
                onClick={() => onQuickCreate('project')}
                title="Add new society / project"
                className="w-5 h-5 rounded-full hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="space-y-2 px-1">
            {state.projects.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectTab('projects', p.id);
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 p-1 rounded-xl hover:bg-white/5 text-left transition-colors group"
              >
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 border border-white/15"
                  style={{ backgroundColor: '#261C18', color: p.accentColor || '#6DB6F4' }}
                >
                  {p.code.slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-white/85 truncate group-hover:text-white">
                    {p.name}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      </div>

      {/* Bottom Current User + Role Switcher + Logout */}
      <div className="mt-3 pt-4 border-t border-white/10 relative shrink-0">
        {userSwitchOpen && (
          <div className="absolute bottom-16 left-0 right-0 rounded-2xl bg-[#261C18] border border-white/10 shadow-elevated p-2 z-30">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-white/45 px-2 py-1">
              Switch Active User (Test RBAC)
            </div>
            {state.users
              .filter((u) => u.active)
              .map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    quickSwitchUser(u.id);
                    setUserSwitchOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left text-xs transition-colors ${
                    u.id === currentUser?.id ? 'bg-[#6DB6F4]/20 text-white' : 'text-white/75 hover:bg-white/5'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0"
                    style={{ backgroundColor: u.avatarBg }}
                  >
                    {u.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold truncate">{u.name}</div>
                    <div className="text-[10px] text-white/50 truncate">{u.roleTitle}</div>
                  </div>
                </button>
              ))}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => setUserSwitchOpen((v) => !v)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl p-1.5 hover:bg-white/5 transition-colors"
            title="Switch user role"
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: currentUser?.avatarBg || '#6DB6F4' }}
            >
              {currentUser?.initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate flex items-center gap-1">
                {currentUser?.name}
                <ChevronDown className="w-3 h-3 text-white/50 shrink-0" />
              </div>
              <div className="text-[10px] text-[#6DB6F4] truncate">{currentUser?.roleTitle}</div>
            </div>
          </button>
          <button
            type="button"
            onClick={logout}
            title="Sign Out"
            className="w-8 h-8 rounded-xl hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen overflow-hidden bg-[#1A120F] flex lg:p-3 lg:pl-0 print:h-auto print:overflow-visible">
      {/* Fixed Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 h-full shrink-0 no-print">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-68 bg-[#1A120F] h-full shadow-elevated">{sidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main White/Soft-Grey Floating Canvas (matching Elevio screenshot) */}
      <main className="flex-1 min-w-0 bg-[#F5F6F8] lg:rounded-[28px] h-full flex flex-col overflow-hidden print-full">
        {/* Top Bar */}
        <header className="px-5 md:px-7 pt-5 pb-3 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-2xl relative">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 rounded-full bg-white border border-black/5 flex items-center justify-center text-[#1A120F]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#1A120F]/45 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search materials, vendors, flats, customer enquiries..."
                className="w-full pl-11 pr-9 py-2.5 rounded-full bg-white border border-black/5 text-sm text-[#1A120F] placeholder:text-[#1A120F]/40 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#6DB6F4]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1A120F]/40 hover:text-[#1A120F]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Instant Global Search Results Popover */}
              {globalMatches.length > 0 && (
                <div className="absolute left-0 right-0 top-12 bg-white rounded-2xl shadow-elevated border border-black/10 p-2 z-40">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#1A120F]/45 px-3 py-1">
                    Quick Jump Results
                  </div>
                  {globalMatches.map((m) => (
                    <button
                      key={`${m.tab}-${m.id}`}
                      type="button"
                      onClick={() => {
                        onSelectTab(m.tab);
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-[#F5F6F8] text-left transition-colors"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#1A120F]">{m.label}</div>
                        <div className="text-[11px] text-[#1A120F]/55">{m.sub}</div>
                      </div>
                      <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#6DB6F4]/15 text-[#1E75C4]">
                        {m.tab}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Action Controls (matching screenshot circular icons + dark pill CTA) */}
          <div className="flex items-center gap-2.5 relative">
            {lowStockCount > 0 && can('inventory', 'view') && (
              <button
                type="button"
                onClick={() => onSelectTab('inventory')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {lowStockCount} Low Stock
              </button>
            )}

            <button
              type="button"
              onClick={() => onSelectTab('reports')}
              title="Open Analytics & Reports"
              className="w-10 h-10 rounded-full bg-white border border-black/5 hover:border-black/15 flex items-center justify-center text-[#1A120F]/75 transition-colors"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>

            {can('users', 'view') && (
              <button
                type="button"
                onClick={() => onSelectTab('users')}
                title="Permissions & Settings"
                className="w-10 h-10 rounded-full bg-white border border-black/5 hover:border-black/15 flex items-center justify-center text-[#1A120F]/75 transition-colors"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}

            {primaryCtaConfig ? (
              <button
                type="button"
                onClick={() => onQuickCreate(primaryCtaConfig.type)}
                className="px-5 py-2.5 rounded-full bg-[#1A120F] hover:bg-[#2d201b] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{primaryCtaConfig.label}</span>
              </button>
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setQuickAddOpen((v) => !v)}
                  className="px-5 py-2.5 rounded-full bg-[#1A120F] hover:bg-[#2d201b] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 shadow-sm transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Quick action</span>
                </button>
                {quickAddOpen && (
                  <div className="absolute right-0 top-12 w-56 rounded-2xl bg-white shadow-elevated border border-black/10 p-2 z-40">
                    {can('inventory', 'create') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddOpen(false);
                          onQuickCreate('material');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F5F6F8]"
                      >
                        + Add Construction Material
                      </button>
                    )}
                    {can('vendors', 'create') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddOpen(false);
                          onQuickCreate('vendor');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F5F6F8]"
                      >
                        + Add Vendor / Contractor
                      </button>
                    )}
                    {can('billing', 'create') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddOpen(false);
                          onQuickCreate('bill');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F5F6F8]"
                      >
                        + Upload / Add Bill
                      </button>
                    )}
                    {can('projects', 'create') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddOpen(false);
                          onQuickCreate('project');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F5F6F8]"
                      >
                        + Add Project / Society
                      </button>
                    )}
                    {can('crm', 'create') && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddOpen(false);
                          onQuickCreate('lead');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[#F5F6F8]"
                      >
                        + Add Customer Enquiry
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 px-5 md:px-7 pb-7 pt-2 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
};
