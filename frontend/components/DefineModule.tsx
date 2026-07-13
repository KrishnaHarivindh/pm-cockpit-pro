import React, { useEffect, useRef, useState } from 'react';
import { Plus, ChevronRight, Briefcase, Info, Layers, ArrowLeft, FileText, Trash2, LayoutGrid, List, Rows3, Table2 } from 'lucide-react';
import { COLORS } from '../constants';
import { AppNavigationIntent, BomItem, DefineBundle, DefineOverview, MilestoneItem, Project, RiskItem, ScopeItem, StakeholderItem } from '../types';
import { ModuleTabs } from './ModuleTabs';
import { DataTable } from './DataTable';
import { apiRequest } from '../services/executeApi';

const DEFINE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'metadata', label: 'Metadata' },
  { id: 'scope', label: 'Scope' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'risks', label: 'Risks' },
  { id: 'stakeholders', label: 'Stakeholders' },
  { id: 'bom', label: 'BOM' }
];

const emptyOverview: DefineOverview = {
  id: '',
  name: '',
  code: '',
  description: '',
  startDate: null,
  endDate: null,
  manager: '',
  industryVertical: '',
  priorityLevel: '',
  executiveSummary: '',
  plannedStart: null,
  plannedEnd: null,
  definitionStatus: 'Draft',
  status: 'Active',
  clientId: '',
  client: '',
};

function formatDate(value?: string | null) {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString();
}

interface DefineModuleProps {
  navigationIntent?: AppNavigationIntent | null;
}

export const DefineModule: React.FC<DefineModuleProps> = ({ navigationIntent }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [focusedMilestoneId, setFocusedMilestoneId] = useState<string | null>(null);
  const [focusedBomItemId, setFocusedBomItemId] = useState<string | null>(null);
  const [overview, setOverview] = useState<DefineOverview>(emptyOverview);
  const [scope, setScope] = useState<ScopeItem[]>([]);
  const [milestones, setMilestones] = useState<MilestoneItem[]>([]);
  const [risks, setRisks] = useState<RiskItem[]>([]);
  const [stakeholders, setStakeholders] = useState<StakeholderItem[]>([]);
  const [bom, setBom] = useState<BomItem[]>([]);
  const [vendors, setVendors] = useState<{ id: string; name: string }[]>([]);
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  const [portfolioView, setPortfolioView] = useState<'cards' | 'grid' | 'table' | 'list'>('cards');
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: '', description: '', clientId: '', status: 'Active' });

  const [scopeForm, setScopeForm] = useState({ item: '', complexity: 'Medium', owner: '', notes: '' });
  const [milestoneForm, setMilestoneForm] = useState({ title: '', targetDate: '', status: 'Planned', owner: '', notes: '' });
  const [riskForm, setRiskForm] = useState({ title: '', impact: 'Medium', probability: 'Medium', mitigation: '', owner: '', status: 'Open' });
  const [stakeholderForm, setStakeholderForm] = useState({ name: '', role: '', influence: 'Medium', contactEmail: '', organization: '' });
  const [bomForm, setBomForm] = useState({ itemName: '', category: '', quantity: '1', unitCost: '0', vendorId: '', notes: '' });
  const handledNavigationId = useRef<number | null>(null);

  async function loadProjects() {
    const data = await apiRequest<Project[]>('/projects');
    setProjects(data);
  }

  async function loadDefinition(projectId: string) {
    const data = await apiRequest<DefineBundle>(`/define/${projectId}`);
    setOverview(data.overview);
    setScope(data.scope);
    setMilestones(data.milestones);
    setRisks(data.risks);
    setStakeholders(data.stakeholders);
    setBom(data.bom);
    setVendors(data.vendors);
    setClients(data.clients || []);
  }

  async function loadClients() {
    const data = await apiRequest<{ id: string; name: string }[]>('/projects/clients/options');
    setClients(data);
  }

  useEffect(() => {
    loadProjects().catch(console.error);
    loadClients().catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedProject) {
      loadDefinition(selectedProject.id).catch(console.error);
    }
  }, [selectedProject]);

  useEffect(() => {
    if (!navigationIntent || navigationIntent.menu !== 'Define') return;
    if (handledNavigationId.current === navigationIntent.id) return;

    const targetTab = navigationIntent.defineTab || 'overview';
    setFocusedMilestoneId(targetTab === 'milestones' ? navigationIntent.milestoneId || null : null);
    setFocusedBomItemId(targetTab === 'bom' ? navigationIntent.bomItemId || null : null);

    if (!navigationIntent.projectId) {
      setSelectedProject(null);
      setActiveTab(targetTab);
      handledNavigationId.current = navigationIntent.id;
      return;
    }

    if (!projects.length) return;

    const targetProject = projects.find((project) => project.id === navigationIntent.projectId);
    if (!targetProject) return;

    setSelectedProject(targetProject);
    setActiveTab(targetTab);
    handledNavigationId.current = navigationIntent.id;
  }, [navigationIntent, projects]);

  useEffect(() => {
    if (activeTab !== 'milestones' || !focusedMilestoneId || milestones.length === 0) return;

    const row = document.querySelector(`[data-define-milestone-id="${focusedMilestoneId}"]`);
    if (row instanceof HTMLElement) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeTab, focusedMilestoneId, milestones]);

  useEffect(() => {
    if (activeTab !== 'bom' || !focusedBomItemId || bom.length === 0) return;

    const row = document.querySelector(`[data-define-bom-id="${focusedBomItemId}"]`);
    if (row instanceof HTMLElement) {
      row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeTab, focusedBomItemId, bom]);

  const createProject = async () => {
    if (!projectForm.name.trim()) return;

    const created = await apiRequest<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify({
        name: projectForm.name,
        description: projectForm.description,
        client_id: projectForm.clientId || null,
        project_status: projectForm.status,
      }),
    });

    await loadProjects();
    setProjectForm({ name: '', description: '', clientId: '', status: 'Active' });
    setShowCreateProject(false);
  };

  const deleteProject = async (project: Project, event?: React.MouseEvent) => {
    event?.stopPropagation();
    const confirmed = window.confirm(`Delete project "${project.name}"? This also removes its definition, tasks, documents, notes, and related records.`);
    if (!confirmed) return;
    await apiRequest(`/projects/${project.id}`, { method: 'DELETE' });
    if (selectedProject?.id === project.id) {
      setSelectedProject(null);
    }
    await loadProjects();
  };

  const saveOverview = async (definitionStatus = overview.definitionStatus || 'Draft') => {
    if (!selectedProject) return;

    const payload = { ...overview, definitionStatus };
    const saved = await apiRequest<DefineOverview>(`/define/${selectedProject.id}/overview`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });

    setOverview(saved);
    await loadProjects();
  };

  const addScopeItem = async () => {
    if (!selectedProject || !scopeForm.item.trim()) return;
    await apiRequest(`/define/${selectedProject.id}/scope`, {
      method: 'POST',
      body: JSON.stringify({
        item: scopeForm.item,
        complexity: scopeForm.complexity,
        owner: scopeForm.owner,
        notes: scopeForm.notes,
        sort_order: scope.length,
      }),
    });
    setScopeForm({ item: '', complexity: 'Medium', owner: '', notes: '' });
    await loadDefinition(selectedProject.id);
  };

  const addMilestone = async () => {
    if (!selectedProject || !milestoneForm.title.trim()) return;
    await apiRequest(`/define/${selectedProject.id}/milestones`, {
      method: 'POST',
      body: JSON.stringify({
        title: milestoneForm.title,
        target_date: milestoneForm.targetDate || null,
        status: milestoneForm.status,
        owner: milestoneForm.owner,
        notes: milestoneForm.notes,
      }),
    });
    setMilestoneForm({ title: '', targetDate: '', status: 'Planned', owner: '', notes: '' });
    await loadDefinition(selectedProject.id);
  };

  const addRisk = async () => {
    if (!selectedProject || !riskForm.title.trim()) return;
    await apiRequest(`/define/${selectedProject.id}/risks`, {
      method: 'POST',
      body: JSON.stringify({
        title: riskForm.title,
        impact: riskForm.impact,
        probability: riskForm.probability,
        mitigation: riskForm.mitigation,
        owner: riskForm.owner,
        status: riskForm.status,
      }),
    });
    setRiskForm({ title: '', impact: 'Medium', probability: 'Medium', mitigation: '', owner: '', status: 'Open' });
    await loadDefinition(selectedProject.id);
  };

  const addStakeholder = async () => {
    if (!selectedProject || !stakeholderForm.name.trim()) return;
    await apiRequest(`/define/${selectedProject.id}/stakeholders`, {
      method: 'POST',
      body: JSON.stringify({
        name: stakeholderForm.name,
        role: stakeholderForm.role,
        influence: stakeholderForm.influence,
        contact_email: stakeholderForm.contactEmail,
        organization: stakeholderForm.organization,
      }),
    });
    setStakeholderForm({ name: '', role: '', influence: 'Medium', contactEmail: '', organization: '' });
    await loadDefinition(selectedProject.id);
  };

  const addBomItem = async () => {
    if (!selectedProject || !bomForm.itemName.trim()) return;
    await apiRequest(`/define/${selectedProject.id}/bom`, {
      method: 'POST',
      body: JSON.stringify({
        item_name: bomForm.itemName,
        category: bomForm.category,
        quantity: Number(bomForm.quantity || 0),
        unit_cost: Number(bomForm.unitCost || 0),
        vendor_id: bomForm.vendorId || null,
        notes: bomForm.notes,
      }),
    });
    setBomForm({ itemName: '', category: '', quantity: '1', unitCost: '0', vendorId: '', notes: '' });
    await loadDefinition(selectedProject.id);
  };

  const removeRecord = async (path: string) => {
    if (!selectedProject) return;
    await apiRequest(path, { method: 'DELETE' });
    await loadDefinition(selectedProject.id);
  };

  if (!selectedProject) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Project Definition</h2>
            <p className="text-sm text-slate-500 mt-1">Select a project to configure charter and scope details.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
              {[
                { id: 'cards', icon: LayoutGrid, label: 'Cards' },
                { id: 'grid', icon: Rows3, label: 'Grid' },
                { id: 'table', icon: Table2, label: 'Table' },
                { id: 'list', icon: List, label: 'List' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPortfolioView(item.id as typeof portfolioView)}
                    title={item.label}
                    className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all ${portfolioView === item.id ? 'bg-[#1F3A8A] text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
                  >
                    <Icon size={16} />
                    <span className="hidden xl:inline">{item.label}</span>
                  </button>
                );
              })}
            </div>
          <button onClick={() => setShowCreateProject(true)} className="bg-[#1F3A8A] hover:bg-indigo-900 text-white px-6 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-sm">
            <Plus size={18} /> Add Project
          </button>
          </div>
        </div>

        {showCreateProject && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <input value={projectForm.name} onChange={(e) => setProjectForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Project name" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none md:col-span-2" />
              <select value={projectForm.clientId} onChange={(e) => setProjectForm((prev) => ({ ...prev, clientId: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none">
                <option value="">Internal / No client</option>
                {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
              </select>
              <select value={projectForm.status} onChange={(e) => setProjectForm((prev) => ({ ...prev, status: e.target.value }))} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none">
                <option>Active</option>
                <option>Planning</option>
                <option>On Hold</option>
                <option>Completed</option>
              </select>
              <input value={projectForm.description} onChange={(e) => setProjectForm((prev) => ({ ...prev, description: e.target.value }))} placeholder="Description" className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none md:col-span-3" />
              <button onClick={createProject} className="rounded-xl bg-[#1F3A8A] px-4 py-3 text-sm font-semibold text-white">Create Project</button>
            </div>
          </div>
        )}

        {portfolioView === 'table' && (
          <DataTable
            title="Project Definition Portfolio"
            columns={[
              { header: 'Project', accessor: (project: Project) => <div><p className="font-bold text-slate-900">{project.name}</p><p className="text-xs text-slate-500">{project.description || 'No description'}</p></div> },
              { header: 'Code', accessor: (project: Project) => <span className="font-mono text-[11px] font-bold text-indigo-700">{project.code}</span> },
              { header: 'Client', accessor: 'client' },
              { header: 'Status', accessor: (project: Project) => <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700">{project.status || 'Active'}</span> },
              { header: 'Health', accessor: (project: Project) => project.health },
              { header: 'Actions', accessor: (project: Project) => (
                <div className="flex gap-2">
                  <button onClick={() => setSelectedProject(project)} className="rounded-lg bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700">Open</button>
                  <button onClick={(event) => deleteProject(project, event)} className="rounded-lg bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700">Delete</button>
                </div>
              ) },
            ]}
            data={projects}
          />
        )}

        {portfolioView !== 'table' && (
        <div className={`${portfolioView === 'cards' ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6' : portfolioView === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-4' : 'space-y-3'} mt-8`}>
          {projects.map((project) => (
            <div
              key={project.id}
              onClick={() => {
                setFocusedMilestoneId(null);
                setFocusedBomItemId(null);
                setActiveTab('overview');
                setSelectedProject(project);
              }}
              className={`relative overflow-hidden bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-0.5 hover:border-indigo-300 transition-all cursor-pointer group ${portfolioView === 'list' ? 'flex items-center gap-4 p-4' : 'flex flex-col h-full p-6'}`}
            >
              <button
                type="button"
                onClick={(event) => deleteProject(project, event)}
                className="absolute right-4 top-4 z-10 rounded-xl border border-rose-100 bg-white/90 p-2 text-rose-500 opacity-0 shadow-sm transition-all hover:bg-rose-50 group-hover:opacity-100"
                title="Delete project"
              >
                <Trash2 size={15} />
              </button>
              <div className={`${portfolioView === 'list' ? 'flex-shrink-0' : 'flex justify-between items-start mb-4'}`}>
                <div className="bg-slate-50 p-2.5 rounded-xl text-[#1F3A8A] border border-slate-100 group-hover:bg-[#1F3A8A] group-hover:text-white transition-all">
                  <Briefcase size={22} />
                </div>
              </div>
              <div className="min-w-0 flex-1">
              <div className={`${portfolioView === 'list' ? 'hidden' : 'flex justify-end -mt-12 mb-4'}`}>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Health</span>
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: project.health === 'On Track' ? COLORS.onTrack : project.health === 'At Risk' ? COLORS.atRisk : COLORS.offTrack }} />
                </div>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1 group-hover:text-[#1F3A8A] transition-colors">{project.name}</h3>
              <p className="text-sm text-slate-500 mb-6 line-clamp-2 leading-relaxed flex-grow">{project.description}</p>
              <div className="flex justify-between items-center pt-4 border-t border-slate-50">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">ID Code</span>
                  <span className="text-sm font-semibold text-slate-700">{project.code} · {project.status}</span>
                </div>
                <span className="text-indigo-600 flex items-center text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                  Define Project <ChevronRight size={16} className="ml-1" />
                </span>
              </div>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center gap-4">
        <button
          onClick={() => {
            setFocusedMilestoneId(null);
            setFocusedBomItemId(null);
            setSelectedProject(null);
            setActiveTab('overview');
          }}
          className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors text-slate-400 hover:text-slate-600"
          title="Back to Project List"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">
            <span>Define</span>
            <ChevronRight size={10} />
            <span>{overview.code}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">{overview.name}</h1>
        </div>
        <div className="flex gap-3">
          <button onClick={() => loadDefinition(selectedProject.id)} className="px-5 py-2 text-sm font-semibold text-slate-600 border border-slate-200 rounded-xl bg-white hover:bg-slate-50 transition-all">Discard Changes</button>
          <button onClick={() => saveOverview('Finalized')} className="px-5 py-2 text-sm font-semibold text-white bg-[#1F3A8A] rounded-xl hover:bg-indigo-900 shadow-md shadow-indigo-100 transition-all">Finalize Setup</button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col">
        <ModuleTabs tabs={DEFINE_TABS} activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="p-8 flex-1">
          {activeTab === 'overview' && (
            <div className="max-w-4xl space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Info size={14} className="text-indigo-500" /> Core Details
                  </h4>
                  <input value={overview.name || ''} onChange={(e) => setOverview((prev) => ({ ...prev, name: e.target.value }))} placeholder="Project name" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                  <input value={overview.manager || ''} onChange={(e) => setOverview((prev) => ({ ...prev, manager: e.target.value }))} placeholder="Project manager" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                  <input
                    type="date"
                    value={overview.plannedStart?.split('T')[0] || ''}
                    onChange={(e) => setOverview((prev) => ({ ...prev, plannedStart: e.target.value, startDate: e.target.value }))}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none"
                  />
                  <input
                    type="date"
                    value={overview.plannedEnd?.split('T')[0] || ''}
                    onChange={(e) => setOverview((prev) => ({ ...prev, plannedEnd: e.target.value, endDate: e.target.value }))}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none"
                  />
                </div>
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                    <Layers size={14} className="text-teal-500" /> Metadata
                  </h4>
                  <select value={overview.clientId || ''} onChange={(e) => setOverview((prev) => ({ ...prev, clientId: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                    <option value="">Internal / No client</option>
                    {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                  </select>
                  <select value={overview.status || 'Active'} onChange={(e) => setOverview((prev) => ({ ...prev, status: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                    <option>Active</option>
                    <option>Planning</option>
                    <option>On Hold</option>
                    <option>Completed</option>
                  </select>
                  <input value={overview.industryVertical || ''} onChange={(e) => setOverview((prev) => ({ ...prev, industryVertical: e.target.value }))} placeholder="Industry vertical" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                  <select value={overview.priorityLevel || 'Standard'} onChange={(e) => setOverview((prev) => ({ ...prev, priorityLevel: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                    <option>Standard</option>
                    <option>High Priority</option>
                    <option>Critical / Strategic</option>
                  </select>
                  <select value={overview.definitionStatus || 'Draft'} onChange={(e) => setOverview((prev) => ({ ...prev, definitionStatus: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                    <option>Draft</option>
                    <option>In Review</option>
                    <option>Finalized</option>
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <FileText size={14} className="text-amber-500" /> Executive Summary
                </h4>
                <textarea value={overview.description || ''} onChange={(e) => setOverview((prev) => ({ ...prev, description: e.target.value }))} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm min-h-[120px] outline-none" placeholder="Project description" />
                <textarea value={overview.executiveSummary || ''} onChange={(e) => setOverview((prev) => ({ ...prev, executiveSummary: e.target.value }))} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm min-h-[150px] outline-none" placeholder="Executive summary" />
              </div>

              <div className="flex justify-end">
                <button onClick={() => saveOverview()} className="px-5 py-2 text-sm font-semibold text-white bg-[#1F3A8A] rounded-xl hover:bg-indigo-900 transition-all">Save Overview</button>
              </div>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="max-w-3xl space-y-5">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Layers size={14} className="text-teal-500" /> Project Metadata
              </h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <select value={overview.clientId || ''} onChange={(e) => setOverview((prev) => ({ ...prev, clientId: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                  <option value="">Internal / No client</option>
                  {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                </select>
                <select value={overview.status || 'Active'} onChange={(e) => setOverview((prev) => ({ ...prev, status: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                  <option>Active</option>
                  <option>Planning</option>
                  <option>On Hold</option>
                  <option>Completed</option>
                </select>
                <input value={overview.industryVertical || ''} onChange={(e) => setOverview((prev) => ({ ...prev, industryVertical: e.target.value }))} placeholder="Industry vertical" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none" />
                <select value={overview.priorityLevel || 'Standard'} onChange={(e) => setOverview((prev) => ({ ...prev, priorityLevel: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                  <option>Standard</option>
                  <option>High Priority</option>
                  <option>Critical / Strategic</option>
                </select>
                <select value={overview.definitionStatus || 'Draft'} onChange={(e) => setOverview((prev) => ({ ...prev, definitionStatus: e.target.value }))} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none">
                  <option>Draft</option>
                  <option>In Review</option>
                  <option>Finalized</option>
                </select>
              </div>
              <button onClick={() => saveOverview()} className="px-5 py-2 text-sm font-semibold text-white bg-[#1F3A8A] rounded-xl hover:bg-indigo-900 transition-all">Save Metadata</button>
            </div>
          )}

          {activeTab === 'scope' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <input value={scopeForm.item} onChange={(e) => setScopeForm((prev) => ({ ...prev, item: e.target.value }))} placeholder="Deliverable" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-2" />
                <select value={scopeForm.complexity} onChange={(e) => setScopeForm((prev) => ({ ...prev, complexity: e.target.value }))} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none">
                  <option>Low</option><option>Medium</option><option>High</option>
                </select>
                <input value={scopeForm.owner} onChange={(e) => setScopeForm((prev) => ({ ...prev, owner: e.target.value }))} placeholder="Owner" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input value={scopeForm.notes} onChange={(e) => setScopeForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="Notes" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-3" />
                <button onClick={addScopeItem} className="bg-[#1F3A8A] text-white rounded-xl text-sm font-semibold">Add Deliverable</button>
              </div>
              <DataTable columns={[
                { header: 'Deliverable', accessor: 'item' },
                { header: 'Complexity', accessor: 'complexity' },
                { header: 'Owner', accessor: 'owner' },
                { header: 'Notes', accessor: 'notes' },
                { header: 'Action', accessor: (item: ScopeItem) => <button onClick={() => removeRecord(`/define/scope/${item.id}`)} className="text-red-500"><Trash2 size={16} /></button> },
              ]} data={scope} />
            </div>
          )}

          {activeTab === 'milestones' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input value={milestoneForm.title} onChange={(e) => setMilestoneForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Milestone title" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-2" />
                <input type="date" value={milestoneForm.targetDate} onChange={(e) => setMilestoneForm((prev) => ({ ...prev, targetDate: e.target.value }))} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input value={milestoneForm.owner} onChange={(e) => setMilestoneForm((prev) => ({ ...prev, owner: e.target.value }))} placeholder="Owner" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <button onClick={addMilestone} className="bg-[#1F3A8A] text-white rounded-xl text-sm font-semibold">Add Milestone</button>
              </div>
              <DataTable columns={[
                { header: 'Title', accessor: 'title' },
                { header: 'Target Date', accessor: (item: MilestoneItem) => formatDate(item.targetDate) },
                { header: 'Status', accessor: 'status' },
                { header: 'Owner', accessor: 'owner' },
                { header: 'Action', accessor: (item: MilestoneItem) => <button onClick={() => removeRecord(`/define/milestones/${item.id}`)} className="text-red-500"><Trash2 size={16} /></button> },
              ]} data={milestones}
                rowClassName={(item: MilestoneItem) =>
                  focusedMilestoneId === item.id ? 'bg-indigo-50/80 hover:!bg-indigo-50/80' : ''
                }
                rowProps={(item: MilestoneItem) => ({
                  'data-define-milestone-id': item.id,
                })}
              />
            </div>
          )}

          {activeTab === 'risks' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input value={riskForm.title} onChange={(e) => setRiskForm((prev) => ({ ...prev, title: e.target.value }))} placeholder="Risk title" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-2" />
                <select value={riskForm.impact} onChange={(e) => setRiskForm((prev) => ({ ...prev, impact: e.target.value }))} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"><option>Low</option><option>Medium</option><option>High</option></select>
                <select value={riskForm.probability} onChange={(e) => setRiskForm((prev) => ({ ...prev, probability: e.target.value }))} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none"><option>Low</option><option>Medium</option><option>High</option></select>
                <button onClick={addRisk} className="bg-[#1F3A8A] text-white rounded-xl text-sm font-semibold">Add Risk</button>
                <input value={riskForm.owner} onChange={(e) => setRiskForm((prev) => ({ ...prev, owner: e.target.value }))} placeholder="Owner" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input value={riskForm.mitigation} onChange={(e) => setRiskForm((prev) => ({ ...prev, mitigation: e.target.value }))} placeholder="Mitigation" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-3" />
              </div>
              <DataTable columns={[
                { header: 'Risk', accessor: 'title' },
                { header: 'Impact', accessor: 'impact' },
                { header: 'Probability', accessor: 'probability' },
                { header: 'Owner', accessor: 'owner' },
                { header: 'Mitigation', accessor: 'mitigation' },
                { header: 'Action', accessor: (item: RiskItem) => <button onClick={() => removeRecord(`/define/risks/${item.id}`)} className="text-red-500"><Trash2 size={16} /></button> },
              ]} data={risks} />
            </div>
          )}

          {activeTab === 'stakeholders' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <input value={stakeholderForm.name} onChange={(e) => setStakeholderForm((prev) => ({ ...prev, name: e.target.value }))} placeholder="Name" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input value={stakeholderForm.role} onChange={(e) => setStakeholderForm((prev) => ({ ...prev, role: e.target.value }))} placeholder="Role" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input value={stakeholderForm.organization} onChange={(e) => setStakeholderForm((prev) => ({ ...prev, organization: e.target.value }))} placeholder="Organization" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input value={stakeholderForm.contactEmail} onChange={(e) => setStakeholderForm((prev) => ({ ...prev, contactEmail: e.target.value }))} placeholder="Email" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <button onClick={addStakeholder} className="bg-[#1F3A8A] text-white rounded-xl text-sm font-semibold">Add Stakeholder</button>
              </div>
              <DataTable columns={[
                { header: 'Name', accessor: 'name' },
                { header: 'Role', accessor: 'role' },
                { header: 'Influence', accessor: 'influence' },
                { header: 'Email', accessor: 'contactEmail' },
                { header: 'Organization', accessor: 'organization' },
                { header: 'Action', accessor: (item: StakeholderItem) => <button onClick={() => removeRecord(`/define/stakeholders/${item.id}`)} className="text-red-500"><Trash2 size={16} /></button> },
              ]} data={stakeholders} />
            </div>
          )}

          {activeTab === 'bom' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <input value={bomForm.itemName} onChange={(e) => setBomForm((prev) => ({ ...prev, itemName: e.target.value }))} placeholder="Item name" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-2" />
                <input value={bomForm.category} onChange={(e) => setBomForm((prev) => ({ ...prev, category: e.target.value }))} placeholder="Category" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input type="number" value={bomForm.quantity} onChange={(e) => setBomForm((prev) => ({ ...prev, quantity: e.target.value }))} placeholder="Quantity count (number of units)" title="Quantity count means how many units/items are required" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <input type="number" value={bomForm.unitCost} onChange={(e) => setBomForm((prev) => ({ ...prev, unitCost: e.target.value }))} placeholder="Unit cost" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none" />
                <button onClick={addBomItem} className="bg-[#1F3A8A] text-white rounded-xl text-sm font-semibold">Add Item</button>
                <select value={bomForm.vendorId} onChange={(e) => setBomForm((prev) => ({ ...prev, vendorId: e.target.value }))} className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-2">
                  <option value="">Select vendor</option>
                  {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
                </select>
                <input value={bomForm.notes} onChange={(e) => setBomForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="Notes" className="p-3 rounded-xl border border-slate-200 bg-slate-50 text-sm outline-none md:col-span-4" />
              </div>
              <DataTable columns={[
                { header: 'Item', accessor: 'itemName' },
                { header: 'Category', accessor: 'category' },
                { header: 'Qty', accessor: (item: BomItem) => String(item.quantity ?? 0) },
                { header: 'Unit Cost', accessor: (item: BomItem) => String(item.unitCost ?? 0) },
                { header: 'Vendor', accessor: (item: BomItem) => item.vendorName || 'Unassigned' },
                { header: 'Action', accessor: (item: BomItem) => <button onClick={() => removeRecord(`/define/bom/${item.id}`)} className="text-red-500"><Trash2 size={16} /></button> },
              ]} data={bom}
                rowClassName={(item: BomItem) =>
                  focusedBomItemId === item.id ? 'bg-blue-50/80 hover:!bg-blue-50/80' : ''
                }
                rowProps={(item: BomItem) => ({
                  'data-define-bom-id': item.id,
                })}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
