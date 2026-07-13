import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, KeyRound, Search, ShieldAlert, UserCog, XCircle } from 'lucide-react';
import { apiRequest } from '../services/executeApi';
import { ProfileChangeRequest } from '../types';

type UserRole = 'Employee' | 'Manager' | 'HR' | 'Admin';
type AccountStatus = 'Pending Approval' | 'Active' | 'Suspended' | 'Disabled';

interface AdminUser {
  id: string;
  fullName: string;
  emailMasked: string;
  employeeId: string | null;
  department: string | null;
  phone: string | null;
  role: UserRole;
  accountStatus: AccountStatus;
  isActive: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastLogin: string | null;
  passwordChangedAt: string | null;
  mustChangePassword: boolean;
  createdAt: string;
}

interface UserDetailResponse {
  user: AdminUser;
  recentLogins: Array<{
    id: string;
    loginTime: string;
    ipAddress: string;
    browser: string;
    success: boolean;
    failureReason: string | null;
  }>;
  recentActions: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
}

const roles: UserRole[] = ['Employee', 'Manager', 'HR', 'Admin'];
const statuses: AccountStatus[] = ['Pending Approval', 'Active', 'Suspended', 'Disabled'];

const formatDateTime = (value?: string | null) => (value ? new Date(value).toLocaleString() : 'Never');

const statusClass = (user: AdminUser) => {
  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) return 'bg-orange-100 text-orange-700 border-orange-200';
  if (user.accountStatus === 'Active') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  if (user.accountStatus === 'Pending Approval') return 'bg-amber-100 text-amber-700 border-amber-200';
  if (user.accountStatus === 'Suspended') return 'bg-rose-100 text-rose-700 border-rose-200';
  return 'bg-slate-200 text-slate-700 border-slate-300';
};

const statusLabel = (user: AdminUser) => {
  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) return 'Locked';
  return user.accountStatus;
};

export const AdminModule: React.FC = () => {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [details, setDetails] = useState<UserDetailResponse | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [profileRequests, setProfileRequests] = useState<ProfileChangeRequest[]>([]);

  const departments = useMemo(
    () => Array.from(new Set(users.map((user) => user.department).filter(Boolean))) as string[],
    [users]
  );

  const loadUsers = async () => {
    setIsLoading(true);
    const params = new URLSearchParams({ pageSize: '100' });
    if (search.trim()) params.set('search', search.trim());
    if (roleFilter) params.set('role', roleFilter);
    if (statusFilter) params.set('status', statusFilter);
    if (departmentFilter) params.set('department', departmentFilter);

    try {
      const response = await apiRequest<{ users: AdminUser[] }>(`/users?${params.toString()}`);
      setUsers(response.users);
    } finally {
      setIsLoading(false);
    }
  };

  const loadDetails = async (id: string) => {
    const response = await apiRequest<UserDetailResponse>(`/users/${id}`);
    setDetails(response);
    setTemporaryPassword('');
  };

  const loadProfileRequests = async () => {
    const response = await apiRequest<{ requests: ProfileChangeRequest[] }>('/users/profile-change-requests');
    setProfileRequests(response.requests);
  };

  useEffect(() => {
    loadUsers().catch(console.error);
    loadProfileRequests().catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      loadDetails(selectedUserId).catch(console.error);
    }
  }, [selectedUserId]);

  const runAction = async (path: string, options?: RequestInit) => {
    setMessage('');
    await apiRequest(path, options);
    await loadUsers();
    await loadProfileRequests();
    if (selectedUserId) await loadDetails(selectedUserId);
    setMessage('User action completed successfully.');
  };

  const handleProfileRequest = async (id: string, action: 'approve' | 'reject') => {
    setMessage('');
    await apiRequest(`/users/profile-change-requests/${id}/${action}`, { method: 'POST' });
    await loadUsers();
    await loadProfileRequests();
    if (selectedUserId) await loadDetails(selectedUserId);
    setMessage(`Profile change request ${action === 'approve' ? 'approved' : 'rejected'}.`);
  };

  const selectedUser = details?.user || null;

  return (
    <div className="max-w-[1500px] mx-auto space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Administration</h1>
          <p className="text-sm text-slate-500">Manage employee accounts, roles, and account lifecycle controls.</p>
        </div>
        <button onClick={() => loadUsers().catch(console.error)} className="rounded-lg bg-[#1F3A8A] px-4 py-2 text-xs font-bold uppercase tracking-widest text-white">
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-4">
        <label className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-300" size={16} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search users" className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-300 focus:bg-white" />
        </label>
        <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none">
          <option value="">All roles</option>
          {roles.map((role) => <option key={role}>{role}</option>)}
        </select>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none">
          <option value="">All statuses</option>
          {statuses.map((status) => <option key={status}>{status}</option>)}
        </select>
        <div className="flex gap-2">
          <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none">
            <option value="">All departments</option>
            {departments.map((department) => <option key={department}>{department}</option>)}
          </select>
          <button onClick={() => loadUsers().catch(console.error)} className="rounded-lg border border-slate-200 px-4 text-xs font-bold uppercase tracking-widest text-slate-600">Apply</button>
        </div>
      </div>

      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div>}

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-800">Profile Change Requests</h2>
            <p className="text-xs text-slate-500">Approve employee profile edits before they update account records.</p>
          </div>
          <button onClick={() => loadProfileRequests().catch(console.error)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold uppercase tracking-widest text-slate-600">Refresh</button>
        </div>
        <div className="space-y-3">
          {profileRequests.map((request) => {
            const requested = request.requestedValues || {};
            return (
              <div key={request.id} className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-bold text-slate-800">{request.fullName || 'Unnamed User'}</p>
                    <p className="text-xs text-slate-500">{request.employeeId || 'No employee ID'} · {formatDateTime(request.createdAt)}</p>
                    <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 md:grid-cols-2">
                      {Object.entries(requested).map(([key, value]) => (
                        <div key={key} className="rounded-md bg-white px-3 py-2">
                          <span className="font-bold uppercase tracking-wider text-slate-400">{key}</span>
                          <span className="ml-2 font-semibold text-slate-700">{String(value || '-')}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleProfileRequest(request.id, 'approve').catch(console.error)} className="rounded-md bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700">Approve</button>
                    <button onClick={() => handleProfileRequest(request.id, 'reject').catch(console.error)} className="rounded-md bg-rose-50 px-3 py-2 text-[11px] font-bold text-rose-700">Reject</button>
                  </div>
                </div>
              </div>
            );
          })}
          {profileRequests.length === 0 && <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm font-semibold text-slate-400">No pending profile change requests.</p>}
        </div>
      </section>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-widest text-slate-500">
              <tr>
                <th className="px-5 py-4">User</th>
                <th className="px-5 py-4">Employee ID</th>
                <th className="px-5 py-4">Department</th>
                <th className="px-5 py-4">Role</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Last Login</th>
                <th className="px-5 py-4">Failed</th>
                <th className="px-5 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <button onClick={() => setSelectedUserId(user.id)} className="text-left">
                      <span className="block font-bold text-slate-800">{user.fullName || 'Unnamed User'}</span>
                      <span className="text-xs text-slate-500">{user.emailMasked}</span>
                    </button>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{user.employeeId || '-'}</td>
                  <td className="px-5 py-4 text-slate-600">{user.department || '-'}</td>
                  <td className="px-5 py-4">
                    <select value={user.role} onChange={(event) => runAction(`/users/${user.id}`, { method: 'PATCH', body: JSON.stringify({ role: event.target.value }) }).catch(console.error)} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold">
                      {roles.map((role) => <option key={role}>{role}</option>)}
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusClass(user)}`}>{statusLabel(user)}</span>
                  </td>
                  <td className="px-5 py-4 text-xs text-slate-500">{formatDateTime(user.lastLogin)}</td>
                  <td className="px-5 py-4 text-slate-600">{user.failedLoginAttempts}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => runAction(`/users/${user.id}/activate`, { method: 'POST' }).catch(console.error)} className="rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">Activate</button>
                      <button onClick={() => runAction(`/users/${user.id}/suspend`, { method: 'POST' }).catch(console.error)} className="rounded-md bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">Suspend</button>
                      <button onClick={() => runAction(`/users/${user.id}/disable`, { method: 'POST' }).catch(console.error)} className="rounded-md bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700">Disable</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && users.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-sm font-semibold text-slate-400">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/25">
          <div className="h-full w-full max-w-2xl overflow-y-auto bg-white shadow-2xl">
            <div className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{selectedUser.fullName}</h2>
                <p className="text-sm text-slate-500">{selectedUser.emailMasked}</p>
              </div>
              <button onClick={() => { setSelectedUserId(null); setDetails(null); }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <XCircle size={22} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <section className="rounded-lg border border-slate-200 p-5">
                <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500"><UserCog size={16} /> Profile</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <Info label="Employee ID" value={selectedUser.employeeId} />
                  <Info label="Department" value={selectedUser.department} />
                  <Info label="Phone" value={selectedUser.phone} />
                  <Info label="Role" value={selectedUser.role} />
                  <Info label="Status" value={statusLabel(selectedUser)} />
                  <Info label="Created" value={formatDateTime(selectedUser.createdAt)} />
                </div>
              </section>

              <section className="rounded-lg border border-slate-200 p-5">
                <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500"><ShieldAlert size={16} /> Security</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <Info label="Last Login" value={formatDateTime(selectedUser.lastLogin)} />
                  <Info label="Failed Attempts" value={String(selectedUser.failedLoginAttempts)} />
                  <Info label="Locked Until" value={formatDateTime(selectedUser.lockedUntil)} />
                  <Info label="Password Changed" value={formatDateTime(selectedUser.passwordChangedAt)} />
                  <Info label="Must Change Password" value={selectedUser.mustChangePassword ? 'Yes' : 'No'} />
                </div>
                <div className="mt-5 flex gap-2">
                  <input value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} placeholder="Temporary password" type="password" className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none" />
                  <button onClick={() => runAction(`/users/${selectedUser.id}/reset-password`, { method: 'POST', body: JSON.stringify({ temporaryPassword }) }).catch(console.error)} className="flex items-center gap-2 rounded-lg bg-[#1F3A8A] px-4 py-2 text-xs font-bold uppercase tracking-widest text-white">
                    <KeyRound size={14} /> Reset
                  </button>
                </div>
              </section>

              <section className="rounded-lg border border-slate-200 p-5">
                <h3 className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500"><CheckCircle2 size={16} /> Recent Logins</h3>
                <div className="space-y-2">
                  {details?.recentLogins.map((login) => (
                    <div key={login.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      {formatDateTime(login.loginTime)} - {login.success ? 'Success' : login.failureReason || 'Failed'} - {login.ipAddress || 'unknown IP'}
                    </div>
                  ))}
                  {details?.recentLogins.length === 0 && <p className="text-sm text-slate-400">No login activity yet.</p>}
                </div>
              </section>

              <section className="rounded-lg border border-slate-200 p-5">
                <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-slate-500">Recent Admin Activity</h3>
                <div className="space-y-2">
                  {details?.recentActions.map((action) => (
                    <div key={action.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      {action.action} - {formatDateTime(action.createdAt)}
                    </div>
                  ))}
                  {details?.recentActions.length === 0 && <p className="text-sm text-slate-400">No audit activity yet.</p>}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Info: React.FC<{ label: string; value?: string | null }> = ({ label, value }) => (
  <div>
    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
    <p className="mt-1 font-semibold text-slate-700">{value || '-'}</p>
  </div>
);
