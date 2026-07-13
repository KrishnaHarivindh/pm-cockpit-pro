import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Clock3,
  Download,
  FileText,
  FolderKanban,
  RefreshCcw,
  ShieldAlert,
  TriangleAlert,
} from 'lucide-react';
import { Dashboard } from './Dashboard';
import { ModuleTabs } from './ModuleTabs';
import { DataTable } from './DataTable';
import { AppNavigationIntent, ControlRiskRecord, DashboardSummary } from '../types';
import { apiRequest } from '../services/executeApi';

const CONTROL_TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'blockers', label: 'Blockers' },
  { id: 'risks', label: 'Risks' },
  { id: 'reports', label: 'Reports' }
];

const EMPTY_DASHBOARD: DashboardSummary = {
  updatedAt: new Date().toISOString(),
  kpis: {
    totalProjects: 0,
    onTrack: 0,
    atRisk: 0,
    openTickets: 0,
    blockers: 0,
  },
  blockerDistribution: [],
  ticketsByPriority: [],
  taskDueWindows: [],
  riskSeverityMix: [],
  projectsOnRisk: [],
  dependenciesToClear: [],
  upcomingActivities: [],
  delayedActivities: [],
  blockerActivities: [],
};

interface ControlModuleProps {
  navigationIntent?: AppNavigationIntent | null;
  onNavigate: (intent: Omit<AppNavigationIntent, 'id'>) => void;
}

function downloadFile(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(objectUrl);
}

function buildRiskRegistryCsv(risks: ControlRiskRecord[]) {
  const rows = [
    ['Project Code', 'Project Name', 'Client', 'Risk', 'Severity', 'Impact', 'Probability', 'Owner', 'Status', 'Planned Date', 'Delayed Days'],
    ...risks.map((risk) => [
      risk.projectCode,
      risk.projectName,
      risk.client,
      risk.title,
      risk.severity,
      risk.impact || '',
      risk.probability || '',
      risk.owner,
      risk.status,
      risk.plannedDate || '',
      String(risk.delayedDays || 0),
    ]),
  ];

  return rows
    .map((row) =>
      row
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');
}

function buildExecutiveMarkdown(data: DashboardSummary, risks: ControlRiskRecord[]) {
  const lines = [
    '# Executive Control Report',
    '',
    `Generated on: ${new Date().toLocaleString()}`,
    '',
    '## Portfolio Snapshot',
    `- Total projects: ${data.kpis.totalProjects}`,
    `- On-track projects: ${data.kpis.onTrack}`,
    `- At-risk projects: ${data.kpis.atRisk}`,
    `- Open tickets: ${data.kpis.openTickets}`,
    `- Active blockers: ${data.kpis.blockers}`,
    '',
    '## Top Risk Projects',
    ...(data.projectsOnRisk.length > 0
      ? data.projectsOnRisk.map(
          (project) =>
            `- ${project.name} (${project.status}) | Planned: ${project.plannedDate || 'N/A'} | Delay: ${project.delayedDays || 0}d | Owner: ${project.owner}`
        )
      : ['- No active risk projects right now.']),
    '',
    '## Delayed Activities',
    ...(data.delayedActivities.length > 0
      ? data.delayedActivities.map(
          (activity) =>
            `- ${activity.projectName} | ${activity.name} | Planned: ${activity.plannedDate || 'N/A'} | Delay: ${activity.delayedDays || 0}d`
        )
      : ['- No delayed activities right now.']),
    '',
    '## Open Risk Register',
    ...(risks.length > 0
      ? risks.map(
          (risk) =>
            `- ${risk.projectCode} | ${risk.title} | ${risk.severity} | Owner: ${risk.owner} | Status: ${risk.status}`
        )
      : ['- No open risks in the register.']),
  ];

  return lines.join('\n');
}

export const ControlModule: React.FC<ControlModuleProps> = ({ navigationIntent, onNavigate }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState<DashboardSummary>(EMPTY_DASHBOARD);
  const [riskRegistry, setRiskRegistry] = useState<ControlRiskRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const handledNavigationId = useRef<number | null>(null);

  const loadControlData = async () => {
    setIsLoading(true);

    const [dashboardResult, riskResult] = await Promise.allSettled([
      apiRequest<DashboardSummary>('/reports/dashboard'),
      apiRequest<ControlRiskRecord[]>('/reports/risks'),
    ]);

    let nextError: string | null = null;

    if (dashboardResult.status === 'fulfilled') {
      setDashboardData(dashboardResult.value);
    } else {
      setDashboardData(EMPTY_DASHBOARD);
      nextError = dashboardResult.reason instanceof Error ? dashboardResult.reason.message : 'Failed to load dashboard data';
    }

    if (riskResult.status === 'fulfilled') {
      setRiskRegistry(riskResult.value);
    } else {
      setRiskRegistry([]);
      nextError = nextError || (riskResult.reason instanceof Error ? riskResult.reason.message : 'Failed to load risk registry');
    }

    setError(nextError);
    setIsLoading(false);
  };

  useEffect(() => {
    loadControlData().catch(console.error);
  }, []);

  useEffect(() => {
    if (activeTab === 'blockers' || activeTab === 'risks' || activeTab === 'reports') {
      loadControlData().catch(console.error);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!navigationIntent || navigationIntent.menu !== 'Control') return;
    if (handledNavigationId.current === navigationIntent.id) return;

    setActiveTab(navigationIntent.controlTab || 'dashboard');
    handledNavigationId.current = navigationIntent.id;
  }, [navigationIntent]);

  const highSeverityRisks = riskRegistry.filter((risk) => risk.severity === 'High').length;
  const delayedRiskProjects = riskRegistry.filter((risk) => risk.delayedDays > 0).length;

  const exportRiskRegister = () => {
    downloadFile(
      `risk-register-${new Date().toISOString().slice(0, 10)}.csv`,
      buildRiskRegistryCsv(riskRegistry),
      'text/csv;charset=utf-8'
    );
  };

  const exportExecutiveSnapshot = () => {
    downloadFile(
      `executive-control-report-${new Date().toISOString().slice(0, 10)}.md`,
      buildExecutiveMarkdown(dashboardData, riskRegistry),
      'text/markdown;charset=utf-8'
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 max-w-[1400px] mx-auto">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Executive Control</h1>
          <p className="text-sm text-slate-500">Real-time oversight and governance metrics.</p>
        </div>
        <button
          type="button"
          onClick={() => loadControlData()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50"
        >
          <RefreshCcw size={14} />
          Refresh Control Data
        </button>
      </div>
      
      <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[700px]">
        <ModuleTabs tabs={CONTROL_TABS} activeTab={activeTab} onTabChange={setActiveTab} />
        
        <div className="p-8 flex-1 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <Dashboard
              data={dashboardData}
              isLoading={isLoading}
              error={error}
              onNavigate={onNavigate}
              onExport={exportExecutiveSnapshot}
              onRefresh={loadControlData}
            />
          )}

          {activeTab === 'blockers' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-500">Active Blockers</p>
                  <p className="mt-2 text-3xl font-black text-slate-900">{dashboardData.kpis.blockers}</p>
                  <p className="mt-2 text-xs text-slate-500">Execution items with blocker notes.</p>
                </div>
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-500">Open Tickets</p>
                  <p className="mt-2 text-3xl font-black text-slate-900">{dashboardData.kpis.openTickets}</p>
                  <p className="mt-2 text-xs text-slate-500">Open tasks across active projects.</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-500">Delayed Activities</p>
                  <p className="mt-2 text-3xl font-black text-slate-900">{dashboardData.delayedActivities.length}</p>
                  <p className="mt-2 text-xs text-slate-500">Items already outside planned dates.</p>
                </div>
              </div>

              <DataTable
                title="Interactive Blocker Register"
                columns={[
                  { header: 'Project', accessor: (item) => <span className="font-bold text-slate-800">{item.projectName}</span> },
                  { header: 'Client', accessor: 'client' },
                  { header: 'Blocked Activity', accessor: (item) => <span className="font-semibold text-slate-700">{item.name}</span> },
                  { header: 'Blocker', accessor: 'description' },
                  { header: 'Owner', accessor: (item) => item.assignee || 'Unassigned' },
                  {
                    header: 'Action',
                    accessor: (item) => (
                      <button
                        type="button"
                        onClick={() => onNavigate({ menu: 'Execute', projectId: item.projectId, executeTab: 'tasks', taskId: item.id })}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 transition-all hover:bg-indigo-100"
                      >
                        Open Task <ArrowUpRight size={12} />
                      </button>
                    ),
                  },
                ]}
                data={dashboardData.blockerActivities}
              />
            </div>
          )}

          {activeTab === 'risks' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-rose-100 bg-rose-50/70 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-500">Open Risks</p>
                  <p className="mt-2 text-3xl font-black text-slate-900">{riskRegistry.length}</p>
                  <p className="mt-2 text-xs text-slate-500">Live register entries from the Define module.</p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-500">High Severity</p>
                  <p className="mt-2 text-3xl font-black text-slate-900">{highSeverityRisks}</p>
                  <p className="mt-2 text-xs text-slate-500">Immediate attention recommended for these items.</p>
                </div>
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-500">Delayed Risk Projects</p>
                  <p className="mt-2 text-3xl font-black text-slate-900">{delayedRiskProjects}</p>
                  <p className="mt-2 text-xs text-slate-500">Projects whose risk window is already slipping.</p>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold text-slate-900">Enterprise Risk Registry</h3>
                  <p className="text-xs text-slate-500 mt-1">Click a project or action to jump directly into its Define risk workspace.</p>
                </div>
                <button
                  type="button"
                  onClick={exportRiskRegister}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition-all hover:bg-slate-50"
                >
                  <Download size={14} />
                  Export Register
                </button>
              </div>

              {error && <p className="text-sm text-rose-500">{error}</p>}

              <DataTable
                columns={[
                  {
                    header: 'Project',
                    accessor: (item: ControlRiskRecord) => (
                      <button
                        type="button"
                        onClick={() => onNavigate({ menu: 'Define', projectId: item.projectId, defineTab: 'risks' })}
                        className="text-left"
                      >
                        <span className="block text-xs font-black uppercase tracking-wider text-indigo-600">{item.projectCode}</span>
                        <span className="block text-sm font-semibold text-slate-800 hover:text-indigo-700">{item.projectName}</span>
                      </button>
                    ),
                  },
                  {
                    header: 'Risk Description',
                    accessor: (item: ControlRiskRecord) => <span className="font-medium text-slate-800">{item.title}</span>,
                  },
                  {
                    header: 'Severity',
                    accessor: (item: ControlRiskRecord) => (
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          item.severity === 'High'
                            ? 'bg-rose-100 text-rose-700'
                            : item.severity === 'Medium'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-teal-100 text-teal-700'
                        }`}
                      >
                        {item.severity}
                      </span>
                    ),
                  },
                  {
                    header: 'Owner',
                    accessor: (item: ControlRiskRecord) => item.owner,
                  },
                  {
                    header: 'Planned Date',
                    accessor: (item: ControlRiskRecord) => item.plannedDate ? new Date(item.plannedDate).toLocaleDateString() : 'N/A',
                  },
                  {
                    header: 'Delay',
                    accessor: (item: ControlRiskRecord) => (
                      <span className={item.delayedDays > 0 ? 'font-bold text-rose-600' : 'font-semibold text-slate-500'}>
                        {item.delayedDays > 0 ? `${item.delayedDays}d` : 'On plan'}
                      </span>
                    ),
                  },
                  {
                    header: 'Actions',
                    accessor: (item: ControlRiskRecord) => (
                      <button
                        type="button"
                        onClick={() => onNavigate({ menu: 'Define', projectId: item.projectId, defineTab: 'risks' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 transition-all hover:border-indigo-200 hover:bg-indigo-100"
                      >
                        Open Project
                        <ArrowUpRight size={12} />
                      </button>
                    ),
                  },
                ]}
                data={riskRegistry}
              />

              {!isLoading && riskRegistry.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
                  <ShieldAlert className="mx-auto text-slate-300" size={28} />
                  <p className="mt-4 text-sm font-semibold text-slate-600">No open risks registered yet.</p>
                  <p className="mt-1 text-xs text-slate-400">Create risks inside Define to populate this registry.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Portfolio Snapshot</p>
                  <p className="mt-2 text-2xl font-black text-slate-900">{dashboardData.kpis.totalProjects} projects</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {dashboardData.kpis.onTrack} on-track and {dashboardData.kpis.atRisk} requiring attention.
                  </p>
                </div>
                <div className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-white p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-rose-500">Delivery Exceptions</p>
                  <p className="mt-2 text-2xl font-black text-slate-900">{dashboardData.delayedActivities.length} delayed items</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {dashboardData.kpis.blockers} active blockers and {dashboardData.kpis.openTickets} open execution tickets.
                  </p>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-500">Executive Action Queue</p>
                  <p className="mt-2 text-2xl font-black text-slate-900">{riskRegistry.length} live risks</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {highSeverityRisks} high-severity items should be reviewed first.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Report Center</h3>
                      <p className="mt-1 text-xs text-slate-500">Generate real exports from the live dashboard and risk register.</p>
                    </div>
                    <FileText size={22} className="text-indigo-400" />
                  </div>

                  <div className="mt-6 space-y-3">
                    <button
                      type="button"
                      onClick={exportExecutiveSnapshot}
                      className="flex w-full items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50 px-4 py-4 text-left transition-all hover:border-indigo-200 hover:bg-indigo-100"
                    >
                      <div>
                        <p className="text-sm font-bold text-indigo-900">Compile Monthly Status Report</p>
                        <p className="mt-1 text-xs text-indigo-700/80">Downloads a live markdown report with project, risk, and delay highlights.</p>
                      </div>
                      <Download size={16} className="text-indigo-700" />
                    </button>

                    <button
                      type="button"
                      onClick={exportRiskRegister}
                      className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-4 text-left transition-all hover:border-slate-300 hover:bg-slate-50"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">Export Risk Register</p>
                        <p className="mt-1 text-xs text-slate-500">Downloads the enterprise risk registry as CSV for sharing.</p>
                      </div>
                      <Download size={16} className="text-slate-500" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Fast Actions</h3>
                      <p className="mt-1 text-xs text-slate-500">Jump from control insights to the underlying workspace instantly.</p>
                    </div>
                    <FolderKanban size={22} className="text-teal-500" />
                  </div>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate({ menu: 'Define' })}
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition-all hover:border-indigo-200 hover:bg-white"
                    >
                      <p className="text-sm font-bold text-slate-900">Open Project Portfolio</p>
                      <p className="mt-1 text-xs text-slate-500">Review all projects and their definition details.</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ menu: 'Control', controlTab: 'risks' })}
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition-all hover:border-amber-200 hover:bg-white"
                    >
                      <p className="text-sm font-bold text-slate-900">Open Risk Registry</p>
                      <p className="mt-1 text-xs text-slate-500">Inspect high-severity and delayed risk records.</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ menu: 'Execute' })}
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition-all hover:border-rose-200 hover:bg-white"
                    >
                      <p className="text-sm font-bold text-slate-900">Open Delivery Workspace</p>
                      <p className="mt-1 text-xs text-slate-500">Dive into project tasks, blockers, and delayed activities.</p>
                    </button>
                    <button
                      type="button"
                      onClick={loadControlData}
                      className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 text-left transition-all hover:border-teal-200 hover:bg-white"
                    >
                      <p className="text-sm font-bold text-slate-900">Refresh Insights</p>
                      <p className="mt-1 text-xs text-slate-500">Pull the latest backend metrics into the control center.</p>
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Executive Follow-up Queue</h3>
                    <p className="mt-1 text-xs text-slate-500">Priority items collected from delays, blockers, and risk escalation.</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 xl:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="flex items-center gap-2 text-rose-600">
                      <TriangleAlert size={16} />
                      <p className="text-xs font-bold uppercase tracking-[0.18em]">Top Risk Project</p>
                    </div>
                    {dashboardData.projectsOnRisk[0] ? (
                      <button
                        type="button"
                        onClick={() => onNavigate({ menu: 'Define', projectId: dashboardData.projectsOnRisk[0].id, defineTab: 'risks' })}
                        className="mt-4 text-left"
                      >
                        <p className="text-sm font-bold text-slate-900 hover:text-indigo-700">{dashboardData.projectsOnRisk[0].name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {dashboardData.projectsOnRisk[0].status} severity • {dashboardData.projectsOnRisk[0].delayedDays} day delay
                        </p>
                      </button>
                    ) : (
                      <p className="mt-4 text-xs text-slate-400">No risk escalations at the moment.</p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="flex items-center gap-2 text-amber-600">
                      <Clock3 size={16} />
                      <p className="text-xs font-bold uppercase tracking-[0.18em]">Most Delayed Activity</p>
                    </div>
                    {dashboardData.delayedActivities[0] ? (
                      <button
                        type="button"
                        onClick={() => onNavigate({ menu: 'Execute', projectId: dashboardData.delayedActivities[0].projectId, executeTab: 'tasks' })}
                        className="mt-4 text-left"
                      >
                        <p className="text-sm font-bold text-slate-900 hover:text-indigo-700">{dashboardData.delayedActivities[0].name}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {dashboardData.delayedActivities[0].projectName} • {dashboardData.delayedActivities[0].delayedDays} days delayed
                        </p>
                      </button>
                    ) : (
                      <p className="mt-4 text-xs text-slate-400">No delayed activities right now.</p>
                    )}
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                    <div className="flex items-center gap-2 text-indigo-600">
                      <ShieldAlert size={16} />
                      <p className="text-xs font-bold uppercase tracking-[0.18em]">Blocker Load</p>
                    </div>
                    <p className="mt-4 text-sm font-bold text-slate-900">{dashboardData.kpis.blockers} blocker(s) currently active</p>
                    <p className="mt-1 text-xs text-slate-500">Use the Execute workspace to resolve blocked or overdue delivery items.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
