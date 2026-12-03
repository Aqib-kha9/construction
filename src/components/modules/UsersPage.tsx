import React, { useState } from 'react';
import {
  CheckSquare,
  Edit3,
  Plus,
  RotateCcw,
  Shield,
  ShieldCheck,
  Square,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppUser, ModuleKey, ModulePermission, PermissionAction } from '../../types/domain';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';

const MODULES: Array<{ key: ModuleKey; label: string }> = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'inventory', label: 'Inventory & Stock' },
  { key: 'vendors', label: 'Vendors & Contractors' },
  { key: 'billing', label: 'Billing & Payments' },
  { key: 'projects', label: 'Projects & Flats' },
  { key: 'crm', label: 'Customer CRM' },
  { key: 'reports', label: 'Reports' },
  { key: 'users', label: 'Users & Access' },
];

const ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete'];

const defaultPerms = (preset: 'admin' | 'site' | 'accounts' | 'sales' | 'viewer'): Record<ModuleKey, ModulePermission> => {
  const full = { view: true, create: true, edit: true, delete: true };
  const view = { view: true, create: false, edit: false, delete: false };
  const none = { view: false, create: false, edit: false, delete: false };
  const std = { view: true, create: true, edit: true, delete: false };

  if (preset === 'admin') {
    return { dashboard: full, inventory: full, vendors: full, billing: full, projects: full, crm: full, reports: full, users: full };
  }
  if (preset === 'site') {
    return { dashboard: view, inventory: full, vendors: std, billing: view, projects: std, crm: none, reports: view, users: none };
  }
  if (preset === 'accounts') {
    return { dashboard: view, inventory: view, vendors: std, billing: full, projects: view, crm: none, reports: full, users: none };
  }
  if (preset === 'sales') {
    return { dashboard: view, inventory: none, vendors: none, billing: none, projects: std, crm: full, reports: view, users: none };
  }
  return { dashboard: view, inventory: view, vendors: view, billing: view, projects: view, crm: view, reports: view, users: none };
};

export const UsersPage: React.FC = () => {
  const { state, currentUser, can, addUser, updateUser, deleteUser, quickSwitchUser, resetDemoData } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: 'pass',
    roleTitle: 'Site Supervisor',
    phone: '',
    isAdmin: false,
    active: true,
    avatarBg: '#3592E8',
    permissions: defaultPerms('site'),
  });

  const openAddUser = () => {
    setEditingUser(null);
    setForm({
      name: '',
      email: '',
      password: 'user123',
      roleTitle: 'Site Engineer',
      phone: '+91 ',
      isAdmin: false,
      active: true,
      avatarBg: '#3592E8',
      permissions: defaultPerms('site'),
    });
    setModalOpen(true);
  };

  const openEditUser = (u: AppUser) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: u.password,
      roleTitle: u.roleTitle,
      phone: u.phone,
      isAdmin: u.isAdmin,
      active: u.active,
      avatarBg: u.avatarBg,
      permissions: JSON.parse(JSON.stringify(u.permissions)),
    });
    setModalOpen(true);
  };

  const togglePerm = (mod: ModuleKey, act: PermissionAction) => {
    setForm((prev) => {
      const current = prev.permissions[mod];
      const nextVal = !current[act];
      const updatedMod: ModulePermission = {
        ...current,
        [act]: nextVal,
      };
      // If granting create/edit/delete, ensure view is enabled
      if (act !== 'view' && nextVal) updatedMod.view = true;
      // If turning off view, turn off create/edit/delete
      if (act === 'view' && !nextVal) {
        updatedMod.create = false;
        updatedMod.edit = false;
        updatedMod.delete = false;
      }
      return {
        ...prev,
        permissions: {
          ...prev.permissions,
          [mod]: updatedMod,
        },
      };
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = form.name.trim().split(/\s+/);
    const initials = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : form.name.slice(0, 2).toUpperCase();

    if (editingUser) {
      updateUser({
        ...editingUser,
        ...form,
        initials,
      });
    } else {
      addUser({
        ...form,
        initials,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1A120F] tracking-tight">Users & Access Management</h1>
          <p className="text-xs text-[#1A120F]/55 mt-0.5">
            Manage 4–5+ team accounts, configure granular module permissions (View/Create/Edit/Delete) & switch sessions live.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="px-4 py-2 rounded-full bg-white border border-black/10 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
          {can('users', 'create') && (
            <button
              type="button"
              onClick={openAddUser}
              className="px-4 py-2.5 rounded-full bg-[#1A120F] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add User Account
            </button>
          )}
        </div>
      </div>

      {/* Users Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {state.users.map((u) => {
          const isMe = u.id === currentUser?.id;
          const accessibleModules = MODULES.filter((m) => u.isAdmin || u.permissions[m.key]?.view);
          return (
            <div
              key={u.id}
              className={`rounded-[24px] p-5 border shadow-card flex flex-col justify-between ${
                isMe ? 'bg-[#1A120F] text-white border-[#1A120F]' : 'bg-white text-[#1A120F] border-black/5'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
                      style={{ backgroundColor: u.avatarBg }}
                    >
                      {u.initials}
                    </div>
                    <div>
                      <div className="font-bold text-sm flex items-center gap-1.5">
                        {u.name}
                        {u.isAdmin && <ShieldCheck className="w-4 h-4 text-[#6DB6F4]" />}
                      </div>
                      <div className={`text-xs ${isMe ? 'text-white/65' : 'text-[#1A120F]/55'}`}>{u.roleTitle}</div>
                    </div>
                  </div>
                  <Badge tone={u.active ? (isMe ? 'sky' : 'success') : 'danger'}>
                    {isMe ? 'Current Session' : u.active ? 'Active' : 'Disabled'}
                  </Badge>
                </div>

                <div className={`mt-3 text-xs space-y-1 ${isMe ? 'text-white/70' : 'text-[#1A120F]/65'}`}>
                  <div>Email: {u.email}</div>
                  <div>Phone: {u.phone}</div>
                </div>

                <div className="mt-4">
                  <div className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${isMe ? 'text-white/50' : 'text-[#1A120F]/50'}`}>
                    Module Access ({accessibleModules.length}/{MODULES.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {accessibleModules.map((m) => (
                      <span
                        key={m.key}
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium ${
                          isMe ? 'bg-white/10 text-white/85' : 'bg-[#F6F7F9] text-[#1A120F]/75'
                        }`}
                      >
                        {m.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className={`mt-4 pt-3 border-t flex items-center justify-between gap-2 ${isMe ? 'border-white/10' : 'border-black/5'}`}>
                {!isMe && u.active ? (
                  <button
                    type="button"
                    onClick={() => quickSwitchUser(u.id)}
                    className="px-3 py-1.5 rounded-full bg-[#6DB6F4]/20 hover:bg-[#6DB6F4]/35 text-[#1E75C4] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Test as User
                  </button>
                ) : (
                  <span className="text-[11px] opacity-60">{isMe ? 'Logged in now' : 'Inactive'}</span>
                )}

                <div className="flex items-center gap-1">
                  {can('users', 'edit') && (
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className={`p-1.5 rounded-full ${isMe ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
                      title="Edit Permissions & Profile"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}
                  {can('users', 'delete') && !isMe && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(u.id)}
                      className="p-1.5 rounded-full hover:bg-red-50 text-red-600"
                      title="Delete User"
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

      {/* ADD / EDIT USER & PERMISSIONS MODAL */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit User & Permissions — ${editingUser.name}` : 'Create New User Account'}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Password *</label>
              <input
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Role Title *</label>
              <input
                required
                value={form.roleTitle}
                onChange={(e) => setForm({ ...form, roleTitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#F6F7F9] border border-black/10 text-sm"
              />
            </div>
            <div className="flex items-center gap-4 pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isAdmin}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      isAdmin: e.target.checked,
                      permissions: e.target.checked ? defaultPerms('admin') : form.permissions,
                    })
                  }
                  className="rounded"
                />
                Super Admin
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                  className="rounded"
                />
                Account Active
              </label>
            </div>
          </div>

          {/* Role Preset Buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-bold text-[#1A120F]/55">Quick Permission Presets:</span>
            {[
              { id: 'admin', label: 'Full Admin' },
              { id: 'site', label: 'Site Engineer' },
              { id: 'accounts', label: 'Accounts Lead' },
              { id: 'sales', label: 'Sales Executive' },
              { id: 'viewer', label: 'Read-Only Viewer' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    isAdmin: p.id === 'admin',
                    permissions: defaultPerms(p.id as 'admin' | 'site' | 'accounts' | 'sales' | 'viewer'),
                  })
                }
                className="px-3 py-1 rounded-full bg-[#F6F7F9] hover:bg-[#6DB6F4]/20 text-xs font-semibold"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Granular Permission Matrix */}
          <div className="rounded-2xl border border-black/10 overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F6F7F9] border-b border-black/5 font-bold uppercase text-[#1A120F]/60">
                  <th className="py-2.5 px-4">Module</th>
                  {ACTIONS.map((a) => (
                    <th key={a} className="py-2.5 px-4 text-center capitalize">{a}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5">
                {MODULES.map((m) => (
                  <tr key={m.key}>
                    <td className="py-2.5 px-4 font-semibold text-[#1A120F] flex items-center gap-2">
                      <Shield className="w-3.5 h-3.5 text-[#3592E8]" /> {m.label}
                    </td>
                    {ACTIONS.map((a) => {
                      const checked = form.isAdmin || form.permissions[m.key][a];
                      return (
                        <td key={a} className="py-2.5 px-4 text-center">
                          <button
                            type="button"
                            disabled={form.isAdmin}
                            onClick={() => togglePerm(m.key, a)}
                            className={`inline-flex items-center justify-center ${
                              checked ? 'text-[#1A120F]' : 'text-[#1A120F]/25'
                            }`}
                          >
                            {checked ? <CheckSquare className="w-4 h-4 text-[#3592E8]" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-full bg-[#F6F7F9] text-sm">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#1A120F] text-white text-sm font-semibold">
              {editingUser ? 'Save User & Permissions' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        title="Remove User Account"
        message="Are you sure you want to remove this user account?"
        confirmLabel="Remove User"
        onConfirm={() => {
          if (confirmDeleteId) deleteUser(confirmDeleteId);
        }}
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset All Demo Data"
        message="This will clear your local browser edits and restore the original sample construction dataset."
        confirmLabel="Reset Data"
        danger={false}
        onConfirm={resetDemoData}
      />
    </div>
  );
};
