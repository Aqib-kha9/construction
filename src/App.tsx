import React, { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { LoginScreen } from './components/auth/LoginScreen';
import { AppShell, NavTab } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { DashboardPage } from './components/modules/DashboardPage';
import { InventoryPage } from './components/modules/InventoryPage';
import { VendorsPage } from './components/modules/VendorsPage';
import { BillingPage } from './components/modules/BillingPage';
import { ProjectsPage } from './components/modules/ProjectsPage';
import { CrmPage } from './components/modules/CrmPage';
import { ReportsPage } from './components/modules/ReportsPage';
import { UsersPage } from './components/modules/UsersPage';

const MainWorkspace: React.FC = () => {
  const { currentUser, can } = useApp();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);
  const [preselectedLeadForBooking, setPreselectedLeadForBooking] = useState<string | null>(null);

  const [createSignals, setCreateSignals] = useState({
    material: 0,
    vendor: 0,
    bill: 0,
    project: 0,
    lead: 0,
  });

  // Ensure active tab is always permitted for current user
  useEffect(() => {
    if (!currentUser) return;
    if (!can(activeTab, 'view')) {
      const order: NavTab[] = ['dashboard', 'inventory', 'vendors', 'billing', 'projects', 'crm', 'reports', 'users'];
      const firstAllowed = order.find((t) => can(t, 'view'));
      if (firstAllowed) setActiveTab(firstAllowed);
    }
  }, [currentUser, activeTab]);

  if (!currentUser) {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  const handleNavigate = (tab: NavTab, projectId?: string) => {
    if (!can(tab, 'view')) return;
    if (projectId) setSelectedProjectId(projectId);
    setActiveTab(tab);
  };

  const handleQuickCreate = (type: 'material' | 'vendor' | 'bill' | 'project' | 'lead') => {
    const tabMap: Record<typeof type, NavTab> = {
      material: 'inventory',
      vendor: 'vendors',
      bill: 'billing',
      project: 'projects',
      lead: 'crm',
    };
    const targetTab = tabMap[type];
    if (!can(targetTab, 'create')) return;
    setActiveTab(targetTab);
    setCreateSignals((prev) => ({ ...prev, [type]: prev[type] + 1 }));
  };

  const handleBookFlatForLead = (leadId: string) => {
    if (!can('projects', 'edit')) return;
    setPreselectedLeadForBooking(leadId);
    setActiveTab('projects');
  };

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onQuickCreate={handleQuickCreate}
      >
        {activeTab === 'dashboard' && can('dashboard', 'view') && (
          <DashboardPage onNavigate={handleNavigate} />
        )}
        {activeTab === 'inventory' && can('inventory', 'view') && (
          <InventoryPage searchQuery={searchQuery} openCreateSignal={createSignals.material} />
        )}
        {activeTab === 'vendors' && can('vendors', 'view') && (
          <VendorsPage searchQuery={searchQuery} openCreateSignal={createSignals.vendor} />
        )}
        {activeTab === 'billing' && can('billing', 'view') && (
          <BillingPage searchQuery={searchQuery} openCreateSignal={createSignals.bill} />
        )}
        {activeTab === 'projects' && can('projects', 'view') && (
          <ProjectsPage
            searchQuery={searchQuery}
            selectedProjectIdProp={selectedProjectId}
            openCreateSignal={createSignals.project}
            preselectedLeadForBooking={preselectedLeadForBooking}
            onClearPreselectedLead={() => setPreselectedLeadForBooking(null)}
          />
        )}
        {activeTab === 'crm' && can('crm', 'view') && (
          <CrmPage
            searchQuery={searchQuery}
            openCreateSignal={createSignals.lead}
            onBookFlatForLead={handleBookFlatForLead}
          />
        )}
        {activeTab === 'reports' && can('reports', 'view') && <ReportsPage />}
        {activeTab === 'users' && can('users', 'view') && <UsersPage />}
      </AppShell>
      <ToastContainer />
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainWorkspace />
    </AppProvider>
  );
}

export default App;
