import React, { useEffect, useMemo, useState } from 'react';
import { ModuleTabs } from './ModuleTabs';
import { DataTable } from './DataTable';
import { Pencil, X, Save, Plus, Trash2 } from 'lucide-react';
import { ClientRecord, EmployeeRecord, ItemMasterRecord, RoleRecord, ServiceMasterRecord, VendorRecord } from '../types';
import { apiRequest } from '../services/executeApi';

const CONFIG_TABS = [
  { id: 'roles', label: 'Roles' },
  { id: 'employees', label: 'Employees' },
  { id: 'vendors', label: 'Vendors' },
  { id: 'clients', label: 'Clients' },
  { id: 'item_master', label: 'Item Master' },
  { id: 'service_master', label: 'Service Master' }
];

type RowMap = {
  roles: RoleRecord[];
  employees: EmployeeRecord[];
  vendors: VendorRecord[];
  clients: ClientRecord[];
  item_master: ItemMasterRecord[];
  service_master: ServiceMasterRecord[];
};

type ConfigTab = keyof RowMap;

type DraftsState = {
  roles: {
    name: string;
    category: string;
    status: string;
    description: string;
  };
  employees: {
    employee_code: string;
    full_name: string;
    role_id: string;
    designation: string;
    department: string;
    employment_type: string;
    cost_per_hour: string;
    aadhar_card: string;
    join_date: string;
    highest_qualification: string;
    previous_organization: string;
    skills: string;
  };
  vendors: {
    name: string;
    category: string;
    contact_email: string;
    phone: string;
  };
  clients: {
    name: string;
    contact_email: string;
  };
  item_master: {
    code: string;
    name: string;
    category: string;
    unit: string;
    default_cost: string;
  };
  service_master: {
    code: string;
    name: string;
    category: string;
    billing_type: string;
    default_rate: string;
  };
};

const endpointMap = {
  roles: '/config/roles',
  employees: '/config/employees',
  vendors: '/config/vendors',
  clients: '/config/clients',
  item_master: '/config/item-master',
  service_master: '/config/service-master',
} as const;

const initialDrafts: DraftsState = {
  roles: { name: '', category: '', status: 'Active', description: '' },
  employees: {
    employee_code: '',
    full_name: '',
    role_id: '',
    designation: '',
    department: '',
    employment_type: 'Full Time',
    cost_per_hour: '0',
    aadhar_card: '',
    join_date: '',
    highest_qualification: '',
    previous_organization: '',
    skills: '',
  },
  vendors: { name: '', category: '', contact_email: '', phone: '' },
  clients: { name: '', contact_email: '' },
  item_master: { code: '', name: '', category: '', unit: '', default_cost: '0' },
  service_master: { code: '', name: '', category: '', billing_type: '', default_rate: '0' },
};

function inputClassName(spanClassName = '') {
  return `p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none ${spanClassName}`.trim();
}

function statusBadgeClass(status?: string | null) {
  if (status === 'Inactive') {
    return 'bg-slate-100 text-slate-600';
  }

  return 'bg-emerald-100 text-emerald-700';
}

function maskAadhar(value?: string | null) {
  if (!value) return 'N/A';
  const digits = value.replace(/\s+/g, '');
  if (digits.length <= 4) return digits;
  return `${'*'.repeat(Math.max(digits.length - 4, 0))}${digits.slice(-4)}`;
}

export const ConfigModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ConfigTab>('roles');
  const [rows, setRows] = useState<RowMap>({
    roles: [],
    employees: [],
    vendors: [],
    clients: [],
    item_master: [],
    service_master: [],
  });
  const [drafts, setDrafts] = useState<DraftsState>(initialDrafts);
  const [editing, setEditing] = useState<{ tab: ConfigTab | null; id: string | null }>({
    tab: null,
    id: null,
  });

  async function loadTabData(tab: ConfigTab) {
    const data = await apiRequest<RowMap[typeof tab]>(endpointMap[tab]);
    setRows((prev) => ({ ...prev, [tab]: data }));
  }

  async function loadAllData() {
    await Promise.all([
      loadTabData('roles'),
      loadTabData('employees'),
      loadTabData('vendors'),
      loadTabData('clients'),
      loadTabData('item_master'),
      loadTabData('service_master'),
    ]);
  }

  useEffect(() => {
    loadAllData().catch(console.error);
  }, []);

  const isEditingTab = (tab: ConfigTab) => editing.tab === tab && Boolean(editing.id);

  const updateDraftField = (tab: keyof DraftsState, field: string, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [tab]: {
        ...prev[tab],
        [field]: value,
      },
    }));
  };

  const resetTabDraft = (tab: ConfigTab) => {
    setDrafts((prev) => ({
      ...prev,
      [tab]: initialDrafts[tab],
    }));
  };

  const cancelEdit = (tab: ConfigTab) => {
    setEditing({ tab: null, id: null });
    resetTabDraft(tab);
  };

  const beginEdit = (tab: 'roles', item: RoleRecord) => {
    setEditing({ tab, id: item.id });
    setDrafts((prev) => ({
      ...prev,
      roles: {
        name: item.name || '',
        category: item.category || '',
        status: item.status || 'Active',
        description: item.description || '',
      },
    }));
  };

  const beginEditEmployee = (item: EmployeeRecord) => {
    setEditing({ tab: 'employees', id: item.id });
    setDrafts((prev) => ({
      ...prev,
      employees: {
        employee_code: item.employeeCode || '',
        full_name: item.fullName || '',
        role_id: item.roleId || '',
        designation: item.designation || '',
        department: item.department || '',
        employment_type: item.employmentType || 'Full Time',
        cost_per_hour: String(item.costPerHour ?? 0),
        aadhar_card: item.aadharCard || '',
        join_date: item.joinDate ? item.joinDate.split('T')[0] : '',
        highest_qualification: item.highestQualification || '',
        previous_organization: item.previousOrganization || '',
        skills: item.skills || '',
      },
    }));
  };

  const beginEditVendor = (item: VendorRecord) => {
    setEditing({ tab: 'vendors', id: item.id });
    setDrafts((prev) => ({
      ...prev,
      vendors: {
        name: item.name || '',
        category: item.category || '',
        contact_email: item.contactEmail || '',
        phone: item.phone || '',
      },
    }));
  };

  const beginEditClient = (item: ClientRecord) => {
    setEditing({ tab: 'clients', id: item.id });
    setDrafts((prev) => ({
      ...prev,
      clients: {
        name: item.name || '',
        contact_email: item.contactEmail || '',
      },
    }));
  };

  const beginEditItem = (item: ItemMasterRecord) => {
    setEditing({ tab: 'item_master', id: item.id });
    setDrafts((prev) => ({
      ...prev,
      item_master: {
        code: item.code || '',
        name: item.name || '',
        category: item.category || '',
        unit: item.unit || '',
        default_cost: String(item.defaultCost ?? 0),
      },
    }));
  };

  const beginEditService = (item: ServiceMasterRecord) => {
    setEditing({ tab: 'service_master', id: item.id });
    setDrafts((prev) => ({
      ...prev,
      service_master: {
        code: item.code || '',
        name: item.name || '',
        category: item.category || '',
        billing_type: item.billingType || '',
        default_rate: String(item.defaultRate ?? 0),
      },
    }));
  };

  const saveRecord = async (tab: ConfigTab) => {
    const isEdit = editing.tab === tab && Boolean(editing.id);
    const endpoint = isEdit ? `${endpointMap[tab]}/${editing.id}` : endpointMap[tab];
    const method = isEdit ? 'PUT' : 'POST';

    const payload =
      tab === 'roles'
        ? {
            name: drafts.roles.name,
            category: drafts.roles.category,
            status: drafts.roles.status,
            description: drafts.roles.description,
          }
        : tab === 'employees'
          ? {
              organization_id: null,
              employee_code: drafts.employees.employee_code,
              full_name: drafts.employees.full_name,
              role_id: drafts.employees.role_id || null,
              designation: drafts.employees.designation,
              department: drafts.employees.department,
              employment_type: drafts.employees.employment_type,
              cost_per_hour: Number(drafts.employees.cost_per_hour || 0),
              aadhar_card: drafts.employees.aadhar_card,
              join_date: drafts.employees.join_date || null,
              highest_qualification: drafts.employees.highest_qualification,
              previous_organization: drafts.employees.previous_organization,
              skills: drafts.employees.skills,
            }
          : tab === 'vendors'
            ? {
                name: drafts.vendors.name,
                category: drafts.vendors.category,
                contact_email: drafts.vendors.contact_email,
                phone: drafts.vendors.phone,
              }
            : tab === 'clients'
              ? {
                  organization_id: null,
                  name: drafts.clients.name,
                  contact_email: drafts.clients.contact_email,
                }
              : tab === 'item_master'
                ? {
                    code: drafts.item_master.code,
                    name: drafts.item_master.name,
                    category: drafts.item_master.category,
                    unit: drafts.item_master.unit,
                    default_cost: Number(drafts.item_master.default_cost || 0),
                  }
                : {
                    code: drafts.service_master.code,
                    name: drafts.service_master.name,
                    category: drafts.service_master.category,
                    billing_type: drafts.service_master.billing_type,
                    default_rate: Number(drafts.service_master.default_rate || 0),
                  };

    await apiRequest(endpoint, {
      method,
      body: JSON.stringify(payload),
    });

    await loadTabData(tab);

    if (tab === 'roles') {
      await loadTabData('employees');
    }

    cancelEdit(tab);
  };

  const deleteRecord = async (tab: ConfigTab, id: string, label = 'record') => {
    const confirmed = window.confirm(`Delete this ${label}? This action cannot be undone.`);
    if (!confirmed) return;

    await apiRequest(`${endpointMap[tab]}/${id}`, { method: 'DELETE' });
    await loadTabData(tab);

    if (editing.tab === tab && editing.id === id) {
      cancelEdit(tab);
    }
  };

  const renderFormActions = (tab: ConfigTab, addLabel: string, saveLabel: string) => (
    <div className="flex flex-wrap gap-3">
      <button
        onClick={() => saveRecord(tab)}
        className="inline-flex items-center gap-2 px-5 py-2 bg-[#1F3A8A] text-white rounded-xl text-sm font-semibold hover:bg-indigo-900 transition-all"
      >
        {isEditingTab(tab) ? <Save size={16} /> : <Plus size={16} />}
        {isEditingTab(tab) ? saveLabel : addLabel}
      </button>
      {isEditingTab(tab) && (
        <button
          onClick={() => cancelEdit(tab)}
          className="inline-flex items-center gap-2 px-5 py-2 border border-slate-200 bg-white text-slate-600 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all"
        >
          <X size={16} />
          Cancel
        </button>
      )}
    </div>
  );

  const renderEditButton = (onClick: () => void) => (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 transition-all hover:border-indigo-200 hover:bg-indigo-100"
    >
      <Pencil size={13} />
      Edit
    </button>
  );

  const renderRowActions = (onEdit: () => void, onDelete: () => void) => (
    <div className="flex flex-wrap items-center gap-2">
      {renderEditButton(onEdit)}
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-2 rounded-lg border border-rose-100 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 transition-all hover:border-rose-200 hover:bg-rose-100"
      >
        <Trash2 size={13} />
        Delete
      </button>
    </div>
  );

  const renderCrudTable = () => {
    if (activeTab === 'roles') {
      return (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                value={drafts.roles.name}
                onChange={(e) => updateDraftField('roles', 'name', e.target.value)}
                placeholder="Role name"
                className={inputClassName()}
              />
              <input
                value={drafts.roles.category}
                onChange={(e) => updateDraftField('roles', 'category', e.target.value)}
                placeholder="Category"
                className={inputClassName()}
              />
              <select
                value={drafts.roles.status}
                onChange={(e) => updateDraftField('roles', 'status', e.target.value)}
                className={inputClassName()}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
              <input
                value={drafts.roles.description}
                onChange={(e) => updateDraftField('roles', 'description', e.target.value)}
                placeholder="Description"
                className={inputClassName()}
              />
            </div>
            {renderFormActions('roles', 'Add Role', 'Save Role')}
          </div>

          <DataTable
            columns={[
              { header: 'Name', accessor: 'name' },
              { header: 'Category', accessor: 'category' },
              {
                header: 'Status',
                accessor: (item: RoleRecord) => (
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${statusBadgeClass(item.status)}`}>
                    {item.status || 'Active'}
                  </span>
                ),
              },
              { header: 'Description', accessor: 'description' },
              { header: 'Action', accessor: (item: RoleRecord) => renderRowActions(() => beginEdit('roles', item), () => deleteRecord('roles', item.id, 'role')) },
            ]}
            data={rows.roles}
          />
        </div>
      );
    }

    if (activeTab === 'employees') {
      return (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              <input
                value={drafts.employees.employee_code}
                onChange={(e) => updateDraftField('employees', 'employee_code', e.target.value)}
                placeholder="Employee ID"
                className={inputClassName()}
              />
              <input
                value={drafts.employees.full_name}
                onChange={(e) => updateDraftField('employees', 'full_name', e.target.value)}
                placeholder="Employee name"
                className={inputClassName()}
              />
              <select
                value={drafts.employees.role_id}
                onChange={(e) => updateDraftField('employees', 'role_id', e.target.value)}
                className={inputClassName()}
              >
                <option value="">Select role</option>
                {rows.roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name} {role.status === 'Inactive' ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
              <input
                value={drafts.employees.aadhar_card}
                onChange={(e) => updateDraftField('employees', 'aadhar_card', e.target.value)}
                placeholder="Aadhar card"
                className={inputClassName()}
              />
              <input
                type="date"
                value={drafts.employees.join_date}
                onChange={(e) => updateDraftField('employees', 'join_date', e.target.value)}
                className={inputClassName()}
              />
              <input
                value={drafts.employees.highest_qualification}
                onChange={(e) => updateDraftField('employees', 'highest_qualification', e.target.value)}
                placeholder="Highest qualification"
                className={inputClassName()}
              />
              <input
                value={drafts.employees.previous_organization}
                onChange={(e) => updateDraftField('employees', 'previous_organization', e.target.value)}
                placeholder="Previous organization"
                className={inputClassName()}
              />
              <input
                value={drafts.employees.skills}
                onChange={(e) => updateDraftField('employees', 'skills', e.target.value)}
                placeholder="Skills"
                className={inputClassName()}
              />
              <input
                value={drafts.employees.designation}
                onChange={(e) => updateDraftField('employees', 'designation', e.target.value)}
                placeholder="Designation"
                className={inputClassName()}
              />
              <input
                value={drafts.employees.department}
                onChange={(e) => updateDraftField('employees', 'department', e.target.value)}
                placeholder="Department"
                className={inputClassName()}
              />
              <input
                value={drafts.employees.employment_type}
                onChange={(e) => updateDraftField('employees', 'employment_type', e.target.value)}
                placeholder="Employment type"
                className={inputClassName()}
              />
              <input
                type="number"
                value={drafts.employees.cost_per_hour}
                onChange={(e) => updateDraftField('employees', 'cost_per_hour', e.target.value)}
                placeholder="Cost per hour"
                className={inputClassName()}
              />
            </div>
            {renderFormActions('employees', 'New Employee', 'Save Employee')}
          </div>

          <DataTable
            columns={[
              { header: 'Emp ID', accessor: (item: EmployeeRecord) => item.employeeCode || 'N/A' },
              {
                header: 'Name',
                accessor: (item: EmployeeRecord) => (
                  <div>
                    <div className="font-semibold text-slate-800">{item.fullName}</div>
                    <div className="text-xs text-slate-500">{item.designation || 'No designation'}</div>
                  </div>
                ),
              },
              { header: 'Role', accessor: (item: EmployeeRecord) => item.roleName || 'Unassigned' },
              { header: 'Join Date', accessor: (item: EmployeeRecord) => (item.joinDate ? new Date(item.joinDate).toLocaleDateString() : 'N/A') },
              { header: 'Aadhar', accessor: (item: EmployeeRecord) => maskAadhar(item.aadharCard) },
              { header: 'Qualification', accessor: (item: EmployeeRecord) => item.highestQualification || 'N/A' },
              { header: 'Previous Org', accessor: (item: EmployeeRecord) => item.previousOrganization || 'N/A' },
              { header: 'Skills', accessor: (item: EmployeeRecord) => item.skills || 'N/A' },
              { header: 'Action', accessor: (item: EmployeeRecord) => renderRowActions(() => beginEditEmployee(item), () => deleteRecord('employees', item.id, 'employee')) },
            ]}
            data={rows.employees}
          />
        </div>
      );
    }

    if (activeTab === 'vendors') {
      return (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input value={drafts.vendors.name} onChange={(e) => updateDraftField('vendors', 'name', e.target.value)} placeholder="Vendor name" className={inputClassName()} />
              <input value={drafts.vendors.category} onChange={(e) => updateDraftField('vendors', 'category', e.target.value)} placeholder="Category" className={inputClassName()} />
              <input value={drafts.vendors.contact_email} onChange={(e) => updateDraftField('vendors', 'contact_email', e.target.value)} placeholder="Email" className={inputClassName()} />
              <input value={drafts.vendors.phone} onChange={(e) => updateDraftField('vendors', 'phone', e.target.value)} placeholder="Phone" className={inputClassName()} />
            </div>
            {renderFormActions('vendors', 'Add Vendor', 'Save Vendor')}
          </div>

          <DataTable
            columns={[
              { header: 'Name', accessor: 'name' },
              { header: 'Category', accessor: 'category' },
              { header: 'Email', accessor: 'contactEmail' },
              { header: 'Phone', accessor: 'phone' },
              { header: 'Action', accessor: (item: VendorRecord) => renderRowActions(() => beginEditVendor(item), () => deleteRecord('vendors', item.id, 'vendor')) },
            ]}
            data={rows.vendors}
          />
        </div>
      );
    }

    if (activeTab === 'clients') {
      return (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input value={drafts.clients.name} onChange={(e) => updateDraftField('clients', 'name', e.target.value)} placeholder="Client name" className={inputClassName()} />
              <input value={drafts.clients.contact_email} onChange={(e) => updateDraftField('clients', 'contact_email', e.target.value)} placeholder="Contact email" className={inputClassName('md:col-span-2')} />
            </div>
            {renderFormActions('clients', 'Add Client', 'Save Client')}
          </div>

          <DataTable
            columns={[
              { header: 'Name', accessor: 'name' },
              { header: 'Email', accessor: 'contactEmail' },
              { header: 'Action', accessor: (item: ClientRecord) => renderRowActions(() => beginEditClient(item), () => deleteRecord('clients', item.id, 'client')) },
            ]}
            data={rows.clients}
          />
        </div>
      );
    }

    if (activeTab === 'item_master') {
      return (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <input value={drafts.item_master.code} onChange={(e) => updateDraftField('item_master', 'code', e.target.value)} placeholder="Code" className={inputClassName()} />
              <input value={drafts.item_master.name} onChange={(e) => updateDraftField('item_master', 'name', e.target.value)} placeholder="Name" className={inputClassName()} />
              <input value={drafts.item_master.category} onChange={(e) => updateDraftField('item_master', 'category', e.target.value)} placeholder="Category" className={inputClassName()} />
              <input value={drafts.item_master.unit} onChange={(e) => updateDraftField('item_master', 'unit', e.target.value)} placeholder="Unit" className={inputClassName()} />
              <input type="number" value={drafts.item_master.default_cost} onChange={(e) => updateDraftField('item_master', 'default_cost', e.target.value)} placeholder="Default cost" className={inputClassName()} />
            </div>
            {renderFormActions('item_master', 'Add Item', 'Save Item')}
          </div>

          <DataTable
            columns={[
              { header: 'Code', accessor: 'code' },
              { header: 'Name', accessor: 'name' },
              { header: 'Category', accessor: 'category' },
              { header: 'Unit', accessor: 'unit' },
              { header: 'Cost', accessor: (item: ItemMasterRecord) => String(item.defaultCost ?? 0) },
              { header: 'Action', accessor: (item: ItemMasterRecord) => renderRowActions(() => beginEditItem(item), () => deleteRecord('item_master', item.id, 'item')) },
            ]}
            data={rows.item_master}
          />
        </div>
      );
    }

    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <input value={drafts.service_master.code} onChange={(e) => updateDraftField('service_master', 'code', e.target.value)} placeholder="Code" className={inputClassName()} />
            <input value={drafts.service_master.name} onChange={(e) => updateDraftField('service_master', 'name', e.target.value)} placeholder="Name" className={inputClassName()} />
            <input value={drafts.service_master.category} onChange={(e) => updateDraftField('service_master', 'category', e.target.value)} placeholder="Category" className={inputClassName()} />
            <input value={drafts.service_master.billing_type} onChange={(e) => updateDraftField('service_master', 'billing_type', e.target.value)} placeholder="Billing type" className={inputClassName()} />
            <input type="number" value={drafts.service_master.default_rate} onChange={(e) => updateDraftField('service_master', 'default_rate', e.target.value)} placeholder="Default rate" className={inputClassName()} />
          </div>
          {renderFormActions('service_master', 'Add Service', 'Save Service')}
        </div>

        <DataTable
          columns={[
            { header: 'Code', accessor: 'code' },
            { header: 'Name', accessor: 'name' },
            { header: 'Category', accessor: 'category' },
            { header: 'Billing', accessor: 'billingType' },
            { header: 'Rate', accessor: (item: ServiceMasterRecord) => String(item.defaultRate ?? 0) },
            { header: 'Action', accessor: (item: ServiceMasterRecord) => renderRowActions(() => beginEditService(item), () => deleteRecord('service_master', item.id, 'service')) },
          ]}
          data={rows.service_master}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">System Configuration</h1>
          <p className="text-sm text-slate-500">Global master data and infrastructure management.</p>
        </div>
      </div>

      <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[600px]">
        <ModuleTabs tabs={CONFIG_TABS} activeTab={activeTab} onTabChange={(tab) => setActiveTab(tab as ConfigTab)} />

        <div className="p-8 flex-1">
          {renderCrudTable()}
        </div>
      </div>
    </div>
  );
};
