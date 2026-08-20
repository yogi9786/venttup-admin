import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  User as UserIcon,
  Check,
  X,
  Mail,
  Send,
  Lock,
  Edit2,
  Trash2,
  KeyRound,
  Shield,
  Layers,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Copy,
  Building2,
  Briefcase,
  Smartphone,
  ChevronRight,
  ShieldAlert,
  Sliders,
  ExternalLink,
  HelpCircle
} from 'lucide-react';
import { api } from '../../api/client';
import { User as UserType } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const UserManagement: React.FC = () => {
  const { user: currentUser, hasPermission } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<'users' | 'roles'>('users');
  const [users, setUsers] = useState<UserType[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissionGroups, setPermissionGroups] = useState<Record<string, any[]>>({});
  const [allPermissionsList, setAllPermissionsList] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [copiedPass, setCopiedPass] = useState(false);

  // Modals state
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isDeleteUserModalOpen, setIsDeleteUserModalOpen] = useState(false);
  const [isResendModalOpen, setIsResendModalOpen] = useState(false);
  const [isResending, setIsResending] = useState<number | null>(null);

  // Selected entities for edit/delete/resend
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [resendResult, setResendResult] = useState<{ password?: string; email?: string } | null>(null);

  // User Form Data
  const [userFormData, setUserFormData] = useState({
    email: '',
    full_name: '',
    phone: '',
    department: 'Sales & Commercial',
    designation: 'Executive',
    role_name: 'Sales',
    password: '',
    auto_generate_password: true,
    send_credentials_email: true,
    is_active: true,
    is_superuser: false,
  });

  // Edit User Form Data
  const [editFormData, setEditFormData] = useState({
    id: 0,
    email: '',
    full_name: '',
    phone: '',
    department: '',
    designation: '',
    role_name: '',
    new_password: '',
    send_credentials_email: false,
    is_active: true,
  });

  // Role Form Data
  const [roleFormData, setRoleFormData] = useState({
    id: 0,
    name: '',
    description: '',
    permissions: [] as string[],
    is_editing: false,
    is_system: false,
  });

  const isSuperAdmin = currentUser?.is_superuser || hasPermission('roles.manage');

  const getRoleName = (u: any): string => {
    if (u.role) return u.role;
    if (u.roles && u.roles.length > 0) {
      const first = u.roles[0];
      return typeof first === 'string' ? first : first.name || 'Staff';
    }
    return 'Staff';
  };

  const fetchUsersAndRoles = async () => {
    setIsLoading(true);
    try {
      const [uRes, rRes, pRes] = await Promise.all([
        api.getUsers(),
        api.getRoles(),
        api.getPermissions().catch(() => ({ data: { all_permissions: [], module_groups: {} } })),
      ]);
      setUsers(uRes.data || []);
      setRoles(rRes.data || []);
      if (pRes.data) {
        setPermissionGroups(pRes.data.module_groups || {});
        setAllPermissionsList(pRes.data.all_permissions || []);
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load user and role governance data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsersAndRoles();
  }, []);

  // Create User Handler
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        email: userFormData.email,
        full_name: userFormData.full_name,
        phone: userFormData.phone || undefined,
        department: userFormData.department,
        designation: userFormData.designation,
        role_name: userFormData.role_name,
        send_credentials_email: userFormData.send_credentials_email,
        is_active: userFormData.is_active,
        is_superuser: userFormData.is_superuser,
      };
      if (!userFormData.auto_generate_password && userFormData.password) {
        payload.password = userFormData.password;
      }

      const res = await api.createUser(payload);
      toast.success(
        `Staff member '${userFormData.full_name}' created.${
          res.data?.email_dispatched
            ? ' Credentials email dispatched via Brevo!'
            : ' Account is ready.'
        }`
      );
      setIsAddUserModalOpen(false);
      setUserFormData({
        email: '',
        full_name: '',
        phone: '',
        department: 'Sales & Commercial',
        designation: 'Executive',
        role_name: 'Sales',
        password: '',
        auto_generate_password: true,
        send_credentials_email: true,
        is_active: true,
        is_superuser: false,
      });
      fetchUsersAndRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to create user');
    }
  };

  // Open Edit User Modal
  const openEditModal = (u: any) => {
    setSelectedUser(u);
    const roleName = getRoleName(u);
    setEditFormData({
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      phone: u.phone || '',
      department: u.department || 'Operations',
      designation: u.designation || 'Staff',
      role_name: roleName,
      new_password: '',
      send_credentials_email: false,
      is_active: u.is_active ?? true,
    });
    setIsEditUserModalOpen(true);
  };

  // Update User Handler
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = {
        full_name: editFormData.full_name,
        email: editFormData.email,
        phone: editFormData.phone || undefined,
        department: editFormData.department,
        designation: editFormData.designation,
        role_name: editFormData.role_name,
        is_active: editFormData.is_active,
        send_credentials_email: editFormData.send_credentials_email,
      };
      if (editFormData.new_password.trim()) {
        payload.password = editFormData.new_password.trim();
      }

      await api.updateUser(editFormData.id, payload);
      toast.success('Staff account updated successfully');
      setIsEditUserModalOpen(false);
      fetchUsersAndRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update user');
    }
  };

  // Delete User Handler
  const handleDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      await api.deleteUser(selectedUser.id);
      toast.success(`User '${selectedUser.full_name}' removed from ERP`);
      setIsDeleteUserModalOpen(false);
      setSelectedUser(null);
      fetchUsersAndRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete user');
    }
  };

  // Resend Credentials Email Handler
  const handleResendCredentials = async (u: any) => {
    setSelectedUser(u);
    setIsResending(u.id);
    try {
      const res = await api.resendUserCredentials(u.id);
      setResendResult({
        email: u.email,
        password: res.data.temporary_password,
      });
      setIsResendModalOpen(true);
      toast.success(`Login credentials email dispatched to ${u.email} via Brevo`);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to resend credentials');
    } finally {
      setIsResending(null);
    }
  };

  // Open Role Modal (Create or Edit)
  const openRoleModal = (role?: any) => {
    if (role) {
      setRoleFormData({
        id: role.id,
        name: role.name,
        description: role.description || '',
        permissions: [...(role.permissions || [])],
        is_editing: true,
        is_system: role.is_system,
      });
    } else {
      setRoleFormData({
        id: 0,
        name: '',
        description: '',
        permissions: [],
        is_editing: false,
        is_system: false,
      });
    }
    setIsRoleModalOpen(true);
  };

  // Toggle permission in role modal
  const togglePermission = (permId: string) => {
    if (!isSuperAdmin && roleFormData.is_system) return;
    setRoleFormData((prev) => {
      const exists = prev.permissions.includes(permId);
      if (exists) {
        return { ...prev, permissions: prev.permissions.filter((p) => p !== permId) };
      } else {
        return { ...prev, permissions: [...prev.permissions, permId] };
      }
    });
  };

  // Toggle entire module permissions
  const toggleModulePermissions = (perms: any[]) => {
    if (!isSuperAdmin && roleFormData.is_system) return;
    const permIds = perms.map((p) => p.id);
    const allSelected = permIds.every((id) => roleFormData.permissions.includes(id));

    setRoleFormData((prev) => {
      if (allSelected) {
        return { ...prev, permissions: prev.permissions.filter((p) => !permIds.includes(p)) };
      } else {
        const combined = Array.from(new Set([...prev.permissions, ...permIds]));
        return { ...prev, permissions: combined };
      }
    });
  };

  // Save Role Handler
  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) {
      toast.error('Only Super Admin can modify system roles');
      return;
    }
    try {
      if (roleFormData.is_editing) {
        await api.updateRole(roleFormData.id, {
          name: roleFormData.name,
          description: roleFormData.description,
          permissions: roleFormData.permissions,
        });
        toast.success(`Role '${roleFormData.name}' updated successfully`);
      } else {
        await api.createRole({
          name: roleFormData.name,
          description: roleFormData.description,
          permissions: roleFormData.permissions,
        });
        toast.success(`Role '${roleFormData.name}' created successfully`);
      }
      setIsRoleModalOpen(false);
      fetchUsersAndRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save role');
    }
  };

  // Delete Role Handler
  const handleDeleteRole = async (roleId: number, roleName: string) => {
    if (!isSuperAdmin) {
      toast.error('Only Super Admin can delete roles');
      return;
    }
    if (!confirm(`Are you sure you want to delete role '${roleName}'?`)) return;

    try {
      await api.deleteRole(roleId);
      toast.success(`Role '${roleName}' deleted successfully`);
      fetchUsersAndRoles();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete role');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPass(true);
    setTimeout(() => setCopiedPass(false), 2000);
    toast.success('Password copied to clipboard');
  };

  // Extract unique departments for filter
  const departments = Array.from(
    new Set(users.map((u) => u.department).filter(Boolean))
  ) as string[];

  // Filtered users
  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.department?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.designation?.toLowerCase().includes(searchTerm.toLowerCase());

    const roleName = getRoleName(u);
    const matchesRole = roleFilter === 'all' || roleName.toLowerCase() === roleFilter.toLowerCase();
    const matchesDept = deptFilter === 'all' || u.department?.toLowerCase() === deptFilter.toLowerCase();

    return matchesSearch && matchesRole && matchesDept;
  });

  const getRoleBadgeStyle = (roleName: string) => {
    switch (roleName) {
      case 'Super Admin':
        return 'bg-purple-50 text-purple-700 border-purple-200/80 ring-1 ring-purple-500/10';
      case 'Sub Admin':
        return 'bg-blue-50 text-blue-700 border-blue-200/80 ring-1 ring-blue-500/10';
      case 'IT Department':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200/80 ring-1 ring-emerald-500/10';
      case 'Sales':
        return 'bg-amber-50 text-amber-800 border-amber-200/80 ring-1 ring-amber-500/10';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  // 4 Core Roles standard permission stats
  const coreRolesSummary = [
    {
      name: 'Super Admin',
      badge: 'Full Master Access',
      badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
      description: 'Master access across all ERP modules, company settings, and exclusive privilege to add & manage roles.',
      permissionsCount: '53 / 53 All Modules',
      roleEditing: 'Enabled (Exclusive)',
      highlight: 'border-purple-200 bg-purple-50/20'
    },
    {
      name: 'Sub Admin',
      badge: 'Operations & Management',
      badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
      description: 'Full operational access across ERP modules and staff management, except adding or modifying roles.',
      permissionsCount: '52 Permissions',
      roleEditing: 'Restricted (Hidden)',
      highlight: 'border-blue-200 bg-blue-50/20'
    },
    {
      name: 'Sales',
      badge: 'Restricted Commercial Scope',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
      description: 'Strictly restricted to managing Customers and viewing their own Profile. All other modules are locked.',
      permissionsCount: '4 Permissions (Customers Only)',
      roleEditing: 'Hidden',
      highlight: 'border-amber-200 bg-amber-50/20'
    },
    {
      name: 'IT Department',
      badge: 'Infrastructure & Audits',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      description: 'Full technical access across ERP infrastructure, integrations and audit logs, without role editing access.',
      permissionsCount: '52 Permissions',
      roleEditing: 'Restricted (Hidden)',
      highlight: 'border-emerald-200 bg-emerald-50/20'
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in max-w-[1600px] mx-auto pb-20 font-sans">
      {/* Executive Top Banner & Header */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-subtle p-6 sm:p-8 relative overflow-hidden">
        {/* Subtle decorative background gradients */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-brand-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute right-60 -bottom-20 w-60 h-60 bg-purple-500/5 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Enterprise RBAC Governance</span>
              <span className="text-slate-300">•</span>
              <span className="text-brand-600 font-mono">Brevo Engine Active</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-heading">
              Staff Directory & Role Permissions
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1.5 max-w-3xl leading-relaxed">
              Configure employee access across all ERP manufacturing modules, enforce the 4 primary role boundaries,
              and automate instant credential delivery via Brevo.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => fetchUsersAndRoles()}
              title="Refresh staff & role state"
              className="p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand-600' : ''}`} />
            </button>

            <button
              onClick={() => setIsAddUserModalOpen(true)}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-700 to-indigo-700 hover:from-brand-500 hover:to-indigo-600 text-white font-bold text-xs shadow-md shadow-brand-600/20 flex items-center space-x-2 transition-all cursor-pointer transform hover:-translate-y-0.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add Staff User</span>
            </button>
          </div>
        </div>

        {/* Live KPI Metric Cards Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100">
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Staff</div>
              <div className="text-xl font-extrabold text-slate-900 mt-0.5 font-heading">
                {users.filter((u) => u.is_active !== false).length}
                <span className="text-xs text-slate-400 font-normal font-sans ml-1">/ {users.length} total</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Configured Roles</div>
              <div className="text-xl font-extrabold text-slate-900 mt-0.5 font-heading">
                {roles.length}
                <span className="text-xs text-slate-400 font-normal font-sans ml-1">System & Custom</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Brevo Email Service</div>
              <div className="text-xs font-bold text-emerald-600 mt-1 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Operational (SMTP)</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/60 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Security Access</div>
              <div className="text-xs font-bold text-indigo-700 mt-1 font-mono">
                Level-4 Super Admin Locked
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Floating Pill Segmented Tab Navigation */}
      <div className="flex items-center justify-start">
        <div className="inline-flex p-1.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setActiveTab('users')}
            className={`px-5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'users'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <UserIcon className="w-3.5 h-3.5" />
            <span>Staff Directory & Access ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('roles')}
            className={`px-5 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer ${
              activeTab === 'roles'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Role Permissions Matrix ({roles.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: STAFF DIRECTORY & ACCESS */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search staff by name, email, department, designation..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center space-x-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Role:</span>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="all">All Roles ({users.length})</option>
                  <option value="Super Admin">Super Admin</option>
                  <option value="Sub Admin">Sub Admin</option>
                  <option value="Sales">Sales</option>
                  <option value="IT Department">IT Department</option>
                </select>
              </div>

              {departments.length > 0 && (
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dept:</span>
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Departments</option>
                    {departments.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-subtle overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-4 px-5">Staff Member</th>
                    <th className="py-4 px-5">Work Email & Contact</th>
                    <th className="py-4 px-5">Department & Title</th>
                    <th className="py-4 px-5">System Role</th>
                    <th className="py-4 px-5 text-center">Status</th>
                    <th className="py-4 px-5 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="py-20 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-brand-500" />
                        <span className="font-semibold text-xs">Loading enterprise staff directory...</span>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-20 text-center text-slate-400">
                        <UserIcon className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <div className="font-bold text-slate-700 text-sm">No staff members found</div>
                        <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search query or filters.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const roleName = getRoleName(u);
                      const isSuper = u.is_superuser || roleName === 'Super Admin';

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/80 transition-colors group">
                          {/* Name + Avatar */}
                          <td className="py-4 px-5">
                            <div className="flex items-center space-x-3.5">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white font-extrabold text-xs shadow-xs ring-2 ring-white">
                                {u.avatar_url ? (
                                  <img
                                    src={u.avatar_url}
                                    alt={u.full_name}
                                    className="w-full h-full rounded-full object-cover"
                                  />
                                ) : (
                                  u.full_name.charAt(0).toUpperCase()
                                )}
                              </div>
                              <div>
                                <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs sm:text-[13px]">
                                  <span>{u.full_name}</span>
                                  {isSuper && (
                                    <span className="px-1.5 py-0.2 rounded text-[9.5px] font-extrabold bg-purple-100 text-purple-800 border border-purple-300">
                                      SUPER
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono">ID: #{u.id}</div>
                              </div>
                            </div>
                          </td>

                          {/* Email & Phone */}
                          <td className="py-4 px-5">
                            <div className="font-medium text-slate-800 flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-slate-400" />
                              <span>{u.email}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                              <Smartphone className="w-3 h-3 text-slate-300" />
                              <span>{u.phone || 'No phone recorded'}</span>
                            </div>
                          </td>

                          {/* Department & Designation */}
                          <td className="py-4 px-5">
                            <div className="font-bold text-slate-800 flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                              <span>{u.department || 'Operations'}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                              <Briefcase className="w-3 h-3 text-slate-300" />
                              <span>{u.designation || 'Staff'}</span>
                            </div>
                          </td>

                          {/* Role Badge */}
                          <td className="py-4 px-5">
                            <span
                              className={`inline-flex items-center px-3 py-1 rounded-full font-bold text-[11px] border shadow-2xs ${getRoleBadgeStyle(
                                roleName
                              )}`}
                            >
                              <Shield className="w-3 h-3 mr-1.5 shrink-0" />
                              {roleName}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-4 px-5 text-center">
                            {u.is_active !== false ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                                Deactivated
                              </span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-5 text-right">
                            <div className="flex items-center justify-end space-x-2">
                              {/* Resend Credentials Email Button */}
                              <button
                                onClick={() => handleResendCredentials(u)}
                                disabled={isResending === u.id}
                                title="Resend Login Credentials Email via Brevo"
                                className="px-2.5 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200/80 font-bold text-[11px] flex items-center space-x-1.5 transition-all cursor-pointer shadow-2xs hover:shadow-xs disabled:opacity-50"
                              >
                                <Mail className={`w-3.5 h-3.5 ${isResending === u.id ? 'animate-spin' : ''}`} />
                                <span className="hidden sm:inline">Send Credentials</span>
                              </button>

                              {/* Edit Button */}
                              <button
                                onClick={() => openEditModal(u)}
                                title="Edit Staff Details"
                                className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all cursor-pointer hover:border-slate-300"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Button (disabled for root admin) */}
                              {u.email !== 'admin@venttup.com' && u.id !== currentUser?.id && (
                                <button
                                  onClick={() => {
                                    setSelectedUser(u);
                                    setIsDeleteUserModalOpen(true);
                                  }}
                                  title="Delete User"
                                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-all cursor-pointer hover:border-rose-300"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROLES & PERMISSIONS MATRIX */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          {/* Super Admin Privileges Header Banner */}
          {!isSuperAdmin ? (
            <div className="p-5 rounded-3xl bg-amber-50/80 border border-amber-200/80 text-amber-900 text-xs flex items-start space-x-3.5 shadow-2xs">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-sm block mb-0.5">Role Governance Security Notice</span>
                Role creation and permission tuning is restricted exclusively to <strong>Super Admin</strong>.
                As a Sub Admin or IT Department officer, you have full visibility into standard enterprise permissions below.
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-purple-900 via-slate-900 to-indigo-950 text-white p-6 rounded-3xl shadow-elevated border border-purple-800/40">
              <div className="flex items-center space-x-3.5">
                <div className="p-3 bg-purple-500/20 rounded-2xl border border-purple-400/30">
                  <ShieldCheck className="w-6 h-6 text-purple-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white font-heading">
                    Super Admin Master Role Architect Mode
                  </h3>
                  <p className="text-xs text-purple-200/80 mt-0.5">
                    You have executive privileges to create custom roles and adjust permissions across all ERP modules.
                  </p>
                </div>
              </div>

              <button
                onClick={() => openRoleModal()}
                className="px-5 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center space-x-2 transition-all shadow-md shadow-purple-600/30 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create Custom Role</span>
              </button>
            </div>
          )}

          {/* 4 Core Roles Architecture Overview Cards */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider font-heading">
                Standard Enterprise Role Architecture (4 Core Roles)
              </h2>
              <span className="text-xs text-slate-400 font-semibold">Pre-configured & System Enforced</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {coreRolesSummary.map((role) => (
                <div
                  key={role.name}
                  className={`p-5 rounded-3xl border shadow-2xs flex flex-col justify-between space-y-4 bg-white ${role.highlight}`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-slate-900 text-sm font-heading">{role.name}</h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${role.badgeColor}`}>
                        {role.badge}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{role.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-200/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-slate-400 font-medium">Active Modules:</span>
                      <span className="font-bold text-slate-900">{role.permissionsCount}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span className="text-slate-400 font-medium">Add Roles Privileges:</span>
                      <span className={`font-bold font-mono ${role.name === 'Super Admin' ? 'text-purple-700' : 'text-slate-400'}`}>
                        {role.roleEditing}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* All Configured Roles Grid (System + Custom) */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider font-heading">
                All Active System & Custom Roles ({roles.length})
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roles.map((r) => {
                const isProtected = ['Super Admin', 'Sub Admin', 'Sales', 'IT Department'].includes(r.name);

                return (
                  <div
                    key={r.id}
                    className="bg-white rounded-3xl border border-slate-200/90 shadow-subtle p-5 flex flex-col justify-between space-y-4 hover:border-slate-300 transition-all"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900 flex items-center gap-1.5 font-heading">
                          <Shield className="w-4 h-4 text-brand-600" />
                          {r.name}
                        </span>
                        {isProtected ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
                            CORE SYSTEM
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-brand-50 text-brand-700 border border-brand-200">
                            CUSTOM ROLE
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed min-h-[32px]">
                        {r.description || 'Standard business privileges role'}
                      </p>

                      <div className="pt-2 flex items-center justify-between text-xs text-slate-600 border-t border-slate-100">
                        <span className="font-medium text-slate-400">Granted Permissions:</span>
                        <span className="font-bold font-mono text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                          {r.permissions?.length || 0} permissions
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span className="font-medium text-slate-400">Active Staff Assigned:</span>
                        <span className="font-bold text-brand-600">{r.users_count || 0} users</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <button
                        onClick={() => openRoleModal(r)}
                        className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{isSuperAdmin && !r.is_system ? 'Edit Role' : 'Inspect Permissions'}</span>
                      </button>

                      {isSuperAdmin && !isProtected && (
                        <button
                          onClick={() => handleDeleteRole(r.id, r.name)}
                          className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center space-x-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD NEW STAFF USER (BREVO AUTOMATED CREDENTIAL EMAIL DISPATCH) */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-brand-50 text-brand-600">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading">Provision New Staff User</h2>
                  <p className="text-[11px] text-slate-500">
                    Assign role access and dispatch credentials email via Brevo
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAddUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={userFormData.full_name}
                    onChange={(e) => setUserFormData({ ...userFormData, full_name: e.target.value })}
                    placeholder="e.g. Sunil Patil"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={userFormData.email}
                    onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                    placeholder="s.patil@venttup.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    value={userFormData.phone}
                    onChange={(e) => setUserFormData({ ...userFormData, phone: e.target.value })}
                    placeholder="+91 98765 00000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    System Role *
                  </label>
                  <select
                    value={userFormData.role_name}
                    onChange={(e) => setUserFormData({ ...userFormData, role_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
                  >
                    <option value="Super Admin">Super Admin (Full Master Access)</option>
                    <option value="Sub Admin">Sub Admin (All Except Role Editing)</option>
                    <option value="Sales">Sales (Customers & Profile Only)</option>
                    <option value="IT Department">IT Department (All Except Role Editing)</option>
                    {roles
                      .filter((r) => !['Super Admin', 'Sub Admin', 'Sales', 'IT Department'].includes(r.name))
                      .map((r) => (
                        <option key={r.id} value={r.name}>
                          {r.name} (Custom)
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    Department
                  </label>
                  <input
                    type="text"
                    value={userFormData.department}
                    onChange={(e) => setUserFormData({ ...userFormData, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    Designation
                  </label>
                  <input
                    type="text"
                    value={userFormData.designation}
                    onChange={(e) => setUserFormData({ ...userFormData, designation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {/* Password Section */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <label className="font-bold text-slate-700 uppercase tracking-wider">Password Generation</label>
                  <label className="flex items-center space-x-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={userFormData.auto_generate_password}
                      onChange={(e) =>
                        setUserFormData({ ...userFormData, auto_generate_password: e.target.checked })
                      }
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    <span className="text-slate-600 font-medium">Auto-generate temporary password</span>
                  </label>
                </div>

                {!userFormData.auto_generate_password && (
                  <input
                    type="password"
                    required={!userFormData.auto_generate_password}
                    value={userFormData.password}
                    onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                    placeholder="Enter manual password (min 6 characters)"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none"
                  />
                )}
              </div>

              {/* Brevo Automated Email Delivery Box */}
              <div className="p-4 rounded-2xl bg-brand-50/80 border border-brand-200 flex items-start space-x-3">
                <input
                  id="send_email_chk"
                  type="checkbox"
                  checked={userFormData.send_credentials_email}
                  onChange={(e) =>
                    setUserFormData({ ...userFormData, send_credentials_email: e.target.checked })
                  }
                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 cursor-pointer h-4 w-4"
                />
                <label htmlFor="send_email_chk" className="cursor-pointer">
                  <span className="font-bold text-brand-900 block text-xs">
                    Dispatch Login Credentials Email via Brevo
                  </span>
                  <span className="text-[11px] text-brand-700 block mt-0.5 leading-relaxed">
                    Automatically sends a styled email to the user with their Work Email, Temporary Password, Role,
                    and direct link to sign in.
                  </span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold shadow-md shadow-brand-600/20 flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> Provision & Send Email
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT USER MODAL */}
      {isEditUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-lg w-full overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <h2 className="text-sm font-bold text-slate-900 font-heading">Edit Staff Account</h2>
              <button
                onClick={() => setIsEditUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateUser} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editFormData.full_name}
                    onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Work Email</label>
                  <input
                    type="email"
                    required
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Role Assignment</label>
                  <select
                    value={editFormData.role_name}
                    onChange={(e) => setEditFormData({ ...editFormData, role_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold cursor-pointer"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Sub Admin">Sub Admin</option>
                    <option value="Sales">Sales</option>
                    <option value="IT Department">IT Department</option>
                    {roles
                      .filter((r) => !['Super Admin', 'Sub Admin', 'Sales', 'IT Department'].includes(r.name))
                      .map((r) => (
                        <option key={r.id} value={r.name}>
                          {r.name} (Custom)
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Account Status</label>
                  <select
                    value={editFormData.is_active ? 'active' : 'inactive'}
                    onChange={(e) =>
                      setEditFormData({ ...editFormData, is_active: e.target.value === 'active' })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold cursor-pointer"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Deactivated</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={editFormData.department}
                    onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    value={editFormData.designation}
                    onChange={(e) => setEditFormData({ ...editFormData, designation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                  />
                </div>
              </div>

              {/* Optional Reset Password */}
              <div className="pt-3 border-t border-slate-100">
                <label className="block font-bold text-slate-700 mb-1">
                  Reset Password (Leave blank to keep unchanged)
                </label>
                <input
                  type="password"
                  value={editFormData.new_password}
                  onChange={(e) => setEditFormData({ ...editFormData, new_password: e.target.value })}
                  placeholder="New temporary password..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                />

                {editFormData.new_password && (
                  <label className="flex items-center space-x-2 mt-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editFormData.send_credentials_email}
                      onChange={(e) =>
                        setEditFormData({ ...editFormData, send_credentials_email: e.target.checked })
                      }
                      className="rounded text-brand-600 focus:ring-brand-500"
                    />
                    <span className="text-slate-700 font-semibold">
                      Email this new password to {editFormData.email} via Brevo
                    </span>
                  </label>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsEditUserModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RESEND CREDENTIALS EMAIL RESULT */}
      {isResendModalOpen && resendResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 sm:p-7 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl mx-auto flex items-center justify-center ring-4 ring-emerald-50">
              <Mail className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900 font-heading">Credentials Email Dispatched!</h2>
              <p className="text-xs text-slate-500 mt-1">
                A welcome email with login details has been sent via Brevo to <strong>{resendResult.email}</strong>.
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <span>Temporary Password</span>
                <span className="text-slate-400 font-normal lowercase">click to copy</span>
              </div>
              <div
                onClick={() => copyToClipboard(resendResult.password || '')}
                className="font-mono text-sm font-bold text-rose-600 bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between cursor-pointer hover:border-brand-300 transition-all"
              >
                <span>{resendResult.password}</span>
                <button
                  type="button"
                  className="text-xs font-semibold text-slate-500 flex items-center gap-1 hover:text-brand-600"
                >
                  {copiedPass ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPass ? 'Copied!' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <button
              onClick={() => {
                setIsResendModalOpen(false);
                setResendResult(null);
              }}
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-md"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* MODAL 4: DELETE USER MODAL */}
      {isDeleteUserModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-md w-full p-6 sm:p-7 text-center space-y-4">
            <div className="w-14 h-14 bg-rose-50 text-rose-600 rounded-2xl mx-auto flex items-center justify-center ring-4 ring-rose-50">
              <Trash2 className="w-7 h-7" />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900 font-heading">Delete Staff Account?</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Are you sure you want to delete <strong>{selectedUser.full_name}</strong> ({selectedUser.email})?
                This will immediately revoke all access and portal sessions.
              </p>
            </div>

            <div className="flex items-center justify-center space-x-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteUserModalOpen(false);
                  setSelectedUser(null);
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold shadow-sm cursor-pointer text-xs"
              >
                Yes, Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: ROLE PERMISSIONS INSPECT / EDIT MODAL */}
      {isRoleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-2xl bg-purple-50 text-purple-600">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading">
                    {roleFormData.is_editing
                      ? isSuperAdmin && !roleFormData.is_system
                        ? `Edit Role: ${roleFormData.name}`
                        : `Inspect Role Permissions: ${roleFormData.name}`
                      : 'Create Custom System Role'}
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    {roleFormData.permissions.length} total permissions enabled for this role
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsRoleModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="p-6 space-y-4 text-xs overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">Role Name</label>
                  <input
                    type="text"
                    required
                    disabled={!isSuperAdmin || roleFormData.is_system}
                    value={roleFormData.name}
                    onChange={(e) => setRoleFormData({ ...roleFormData, name: e.target.value })}
                    placeholder="e.g. Quality Auditor"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase tracking-wider">
                    Role Description
                  </label>
                  <input
                    type="text"
                    disabled={!isSuperAdmin}
                    value={roleFormData.description}
                    onChange={(e) => setRoleFormData({ ...roleFormData, description: e.target.value })}
                    placeholder="Role responsibilities..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold focus:outline-none disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Granular Permissions Matrix */}
              <div className="pt-3 border-t border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wider font-heading">
                    Module Permissions Matrix
                  </h3>
                  {isSuperAdmin && !roleFormData.is_system && (
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => setRoleFormData({ ...roleFormData, permissions: [...allPermissionsList] })}
                        className="text-[11px] font-bold text-brand-600 hover:underline cursor-pointer"
                      >
                        Select All
                      </button>
                      <span className="text-slate-300">•</span>
                      <button
                        type="button"
                        onClick={() => setRoleFormData({ ...roleFormData, permissions: [] })}
                        className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                      >
                        Clear All
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  {Object.entries(permissionGroups).map(([groupName, perms]) => {
                    const permIds = perms.map((p) => p.id);
                    const allInGroup = permIds.every((id) => roleFormData.permissions.includes(id));

                    return (
                      <div key={groupName} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="flex items-center space-x-2 cursor-pointer">
                            {isSuperAdmin && !roleFormData.is_system && (
                              <input
                                type="checkbox"
                                checked={allInGroup}
                                onChange={() => toggleModulePermissions(perms)}
                                className="rounded text-brand-600 focus:ring-brand-500"
                              />
                            )}
                            <span className="font-bold text-slate-900 text-xs">{groupName}</span>
                          </label>
                          <span className="text-[10.5px] font-semibold text-slate-400 font-mono">
                            {perms.filter((p) => roleFormData.permissions.includes(p.id)).length}/{perms.length} enabled
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-2">
                          {perms.map((p) => {
                            const isChecked = roleFormData.permissions.includes(p.id);
                            return (
                              <label
                                key={p.id}
                                className={`flex items-start space-x-2.5 p-2.5 rounded-xl border transition-all ${
                                  isChecked
                                    ? 'bg-white border-brand-300 shadow-2xs'
                                    : 'bg-white/50 border-slate-200 text-slate-500'
                                } ${isSuperAdmin && !roleFormData.is_system ? 'cursor-pointer' : 'cursor-default'}`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={!isSuperAdmin || roleFormData.is_system}
                                  checked={isChecked}
                                  onChange={() => togglePermission(p.id)}
                                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 disabled:opacity-50"
                                />
                                <div className="leading-snug">
                                  <div className="font-semibold text-slate-900 text-[11px]">{p.label}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">{p.id}</div>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsRoleModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
                {isSuperAdmin && !roleFormData.is_system && (
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold shadow-sm cursor-pointer"
                  >
                    Save Role & Permissions
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
