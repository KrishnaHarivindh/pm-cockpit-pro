import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Bar,
  LabelList,
} from 'recharts';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Link2,
  RefreshCcw,
  ShieldAlert,
  Ticket,
  TrendingUp,
} from 'lucide-react';
import {
  AppNavigationIntent,
  DashboardActivity,
  DashboardDependency,
  DashboardProjectRisk,
  DashboardSummary,
} from '../types';

interface DashboardProps {
  data: DashboardSummary;
  isLoading: boolean;
  error: string | null;
  onNavigate: (intent: Omit<AppNavigationIntent, 'id'>) => void;
  onExport: () => void;
  onRefresh: () => void;
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}

function formatDate(value?: string | null) {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString();
}

const BLOCKER_COLORS: Record<string, string> = {
  Pending: '#7C3AED',
  'In Progress': '#F97316',
  Review: '#0EA5E9',
  Completed: '#10B981',
  Other: '#64748B',
};

const TICKET_COLORS: Record<string, string> = {
  Critical: '#DC2626',
  High: '#F59E0B',
  Medium: '#2563EB',
  Low: '#14B8A6',
};

const DUE_WINDOW_COLORS: Record<string, string> = {
  Overdue: '#E11D48',
  'Next 7 Days': '#8B5CF6',
  Later: '#06B6D4',
};

const RISK_COLORS: Record<string, string> = {
  High: '#BE123C',
  Medium: '#D97706',
  Low: '#059669',
};

function resolveSeriesColor(name: string, fallback: string | undefined, palette: Record<string, string>) {
  return palette[name] || fallback || '#94A3B8';
}

const StatCard = ({
  title,
  value,
  helper,
  icon: Icon,
  colorClass,
  onClick,
}: {
  title: string;
  value: number;
  helper: string;
  icon: React.ComponentType<{ className?: string }>;
  colorClass: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-left shadow-[0_18px_30px_-26px_rgba(15,23,42,0.5)] transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_24px_34px_-24px_rgba(37,99,235,0.28)]"
  >
    <div className={cn("rounded-xl p-2.5", colorClass)}>
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0 flex-1">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{title}</p>
      <h3 className="mt-1 text-lg font-black leading-none text-slate-900">{value}</h3>
      <p className="mt-1 text-[10px] font-semibold text-slate-400">{helper}</p>
    </div>
    <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all group-hover:text-indigo-500" />
  </button>
);

const ChartCard = ({
  title,
  actionLabel,
  children,
  centerLabel,
  hasData,
  onClick,
  accentClass,
  headerClass,
  actionClass,
  iconClass,
  surfaceClass,
}: {
  title: string;
  actionLabel: string;
  children: React.ReactNode;
  centerLabel?: { value: string | number; label: string };
  hasData: boolean;
  onClick: () => void;
  accentClass: string;
  headerClass: string;
  actionClass: string;
  iconClass: string;
  surfaceClass: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="group relative flex h-[282px] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-[0_18px_30px_-26px_rgba(15,23,42,0.45)] transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_24px_36px_-24px_rgba(15,23,42,0.22)]"
  >
    <div className={cn("absolute inset-x-0 top-0 h-1 rounded-t-2xl", accentClass)} />

    <div className={cn("mb-3 flex items-center justify-between rounded-xl border px-3 py-2", headerClass)}>
      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-700">
        <TrendingUp className={cn("h-3 w-3", iconClass)} />
        {title}
      </h4>
      <span className={cn("flex items-center gap-1 text-[10px] font-semibold transition-colors", actionClass)}>
        {actionLabel}
        <ArrowUpRight className="h-3 w-3" />
      </span>
    </div>

    <div className={cn("relative min-h-0 flex-1 rounded-xl border px-1 py-2", surfaceClass)}>
      <ResponsiveContainer width="100%" height="100%">
        {children as React.ReactElement}
      </ResponsiveContainer>
      {centerLabel && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-3">
          <span className="text-lg font-black leading-none text-slate-900">{centerLabel.value}</span>
          <span className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.18em] text-slate-400">{centerLabel.label}</span>
        </div>
      )}
      {!hasData && (
        <div className="absolute inset-x-0 bottom-3 text-center text-[10px] font-semibold text-slate-400">
          No live data yet
        </div>
      )}
    </div>
  </button>
);

function ActivityTable({
  title,
  icon: Icon,
  iconClassName,
  emptyMessage,
  activities,
  showDelay,
  onRowClick,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClassName: string;
  emptyMessage: string;
  activities: DashboardActivity[];
  showDelay?: boolean;
  onRowClick: (activity: DashboardActivity) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_30px_-26px_rgba(15,23,42,0.45)]">
      <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h3 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
          <Icon className={iconClassName} />
          {title}
        </h3>
      </div>
      <div className="overflow-auto max-h-[270px]">
        {activities.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-400">{emptyMessage}</div>
        ) : (
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr className="border-y border-slate-100 bg-white sticky top-0 z-10">
                <th className="px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Project</th>
                <th className="px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Client</th>
                <th className="px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Activity</th>
                <th className="px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">Planned</th>
                <th className="px-3 py-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">{showDelay ? 'Delayed' : 'Assignee'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.map((activity) => (
                <tr
                  key={activity.id}
                  onClick={() => onRowClick(activity)}
                  className="cursor-pointer transition-colors hover:bg-indigo-50/50"
                >
                  <td className="px-3 py-2">
                    <p className="text-[11px] font-bold leading-none text-slate-800">{activity.projectName}</p>
                    <p className="mt-1 text-[8px] font-mono text-slate-400">{activity.projectCode || activity.projectId}</p>
                  </td>
                  <td className="px-3 py-2 text-[10px] text-slate-600">{activity.client}</td>
                  <td className="px-3 py-2">
                    <p className="text-[11px] font-bold leading-none text-slate-800">{activity.name}</p>
                    <p className="mt-1 max-w-[160px] truncate text-[9px] text-slate-400">{activity.description}</p>
                  </td>
                  <td className="px-3 py-2 text-[10px] text-slate-600">{formatDate(activity.plannedDate)}</td>
                  <td className="px-3 py-2">
                    {showDelay ? (
                      <span className="inline-flex items-center rounded-md bg-rose-100 px-2 py-1 text-[9px] font-bold text-rose-700">
                        {activity.delayedDays || 0}d
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[8px] font-bold text-indigo-700">
                          {(activity.assignee || 'NA')
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((name) => name[0])
                            .join('')}
                        </div>
                        <span className="text-[10px] text-slate-600">{activity.assignee || 'Unassigned'}</span>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return <div className="px-4 py-10 text-center text-xs text-slate-400">{message}</div>;
}

export const Dashboard: React.FC<DashboardProps> = ({
  data,
  isLoading,
  error,
  onNavigate,
  onExport,
  onRefresh,
}) => {
  const totalBlockers = data.kpis.blockers;
  const totalRisks = data.riskSeverityMix.reduce((sum, item) => sum + item.value, 0);
  const updatedAtLabel = new Date(data.updatedAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const openActivity = (activity: DashboardActivity) => {
    if (activity.activityType === 'milestone') {
      onNavigate({
        menu: 'Define',
        projectId: activity.projectId,
        defineTab: 'milestones',
        milestoneId: activity.id.replace(/^milestone-/, ''),
      });
      return;
    }

    onNavigate({
      menu: 'Execute',
      projectId: activity.projectId,
      executeTab: 'tasks',
      taskId: activity.id,
    });
  };

  return (
    <div className="space-y-5 text-[12px]">
      <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-xl font-black tracking-tight text-slate-900">PMO Dashboard</h2>
          <p className="text-[11px] text-slate-500">Real-time project oversight, guided navigation, and executive insights.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-bold text-slate-600 shadow-sm">
            Updated: {updatedAtLabel}
          </div>
          <button
            type="button"
            onClick={onExport}
            className="rounded-xl bg-indigo-600 px-3 py-2 text-[10px] font-bold text-white shadow-sm transition-all hover:bg-indigo-700"
          >
            Export
          </button>
        </div>
      </header>

      {isLoading && <p className="text-xs text-slate-400">Loading live dashboard data...</p>}
      {error && <p className="text-xs text-rose-500">{error}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          title="Total Projects"
          value={data.kpis.totalProjects}
          helper="Open Define portfolio"
          icon={LayoutDashboard}
          colorClass="bg-blue-50 text-blue-600"
          onClick={() => onNavigate({ menu: 'Define' })}
        />
        <StatCard
          title="On-Track"
          value={data.kpis.onTrack}
          helper="Review active definitions"
          icon={CheckCircle2}
          colorClass="bg-emerald-50 text-emerald-600"
          onClick={() => onNavigate({ menu: 'Define' })}
        />
        <StatCard
          title="At Risk"
          value={data.kpis.atRisk}
          helper="Open risk registry"
          icon={AlertCircle}
          colorClass="bg-amber-50 text-amber-600"
          onClick={() => onNavigate({ menu: 'Control', controlTab: 'risks' })}
        />
        <StatCard
          title="Open Tickets"
          value={data.kpis.openTickets}
          helper="Go to Execute workspace"
          icon={Ticket}
          colorClass="bg-indigo-50 text-indigo-600"
          onClick={() => onNavigate({ menu: 'Execute' })}
        />
        <StatCard
          title="Blockers"
          value={data.kpis.blockers}
          helper="Open blocked delivery items"
          icon={ShieldAlert}
          colorClass="bg-rose-50 text-rose-600"
          onClick={() => onNavigate({ menu: 'Execute' })}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <ChartCard
          title="Blockers Distribution"
          actionLabel="Open Execute"
          centerLabel={{ value: totalBlockers, label: 'Total' }}
          hasData={data.blockerDistribution.length > 0}
          onClick={() => onNavigate({ menu: 'Execute' })}
          accentClass="bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-500"
          headerClass="border-violet-100 bg-violet-50/80"
          actionClass="text-violet-400 group-hover:text-violet-600"
          iconClass="text-violet-500"
          surfaceClass="border-violet-100/70 bg-gradient-to-br from-violet-50/20 via-white to-fuchsia-50/30"
        >
          <PieChart>
            <Pie
              data={data.blockerDistribution}
              cx="50%"
              cy="50%"
              innerRadius={40}
              outerRadius={58}
              paddingAngle={5}
              dataKey="value"
              stroke="#ffffff"
              strokeWidth={4}
              labelLine={false}
              label={({ value }) => `${value}`}
            >
              {data.blockerDistribution.map((entry, index) => (
                <Cell
                  key={`blockers-${index}`}
                  fill={resolveSeriesColor(entry.name, entry.color, BLOCKER_COLORS)}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" height={22} iconSize={7} wrapperStyle={{ fontSize: '9px' }} />
          </PieChart>
        </ChartCard>

        <ChartCard
          title="Tickets by Priority"
          actionLabel="Open Execute"
          hasData={data.ticketsByPriority.some((entry) => entry.value > 0)}
          onClick={() => onNavigate({ menu: 'Execute' })}
          accentClass="bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-400"
          headerClass="border-sky-100 bg-sky-50/80"
          actionClass="text-sky-400 group-hover:text-sky-600"
          iconClass="text-sky-500"
          surfaceClass="border-sky-100/70 bg-gradient-to-br from-sky-50/20 via-white to-cyan-50/30"
        >
          <BarChart data={data.ticketsByPriority} margin={{ top: 16, right: 8, left: -26, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
            <Tooltip cursor={{ fill: '#eef2ff' }} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={22}>
              <LabelList dataKey="value" position="top" style={{ fontSize: '9px', fill: '#475569', fontWeight: 'bold' }} />
              {data.ticketsByPriority.map((entry, index) => (
                <Cell
                  key={`tickets-${index}`}
                  fill={resolveSeriesColor(entry.name, entry.fill, TICKET_COLORS)}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Task Due Windows"
          actionLabel="Open Execute"
          hasData={data.taskDueWindows.some((entry) => entry.value > 0)}
          onClick={() => onNavigate({ menu: 'Execute' })}
          accentClass="bg-gradient-to-r from-rose-500 via-fuchsia-500 to-violet-500"
          headerClass="border-rose-100 bg-rose-50/80"
          actionClass="text-rose-400 group-hover:text-rose-600"
          iconClass="text-rose-500"
          surfaceClass="border-rose-100/70 bg-gradient-to-br from-rose-50/20 via-white to-violet-50/30"
        >
          <BarChart data={data.taskDueWindows} margin={{ top: 16, right: 8, left: -26, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
            <Tooltip cursor={{ fill: '#fef2f2' }} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={22}>
              <LabelList dataKey="value" position="top" style={{ fontSize: '9px', fill: '#475569', fontWeight: 'bold' }} />
              {data.taskDueWindows.map((entry, index) => (
                <Cell
                  key={`due-window-${index}`}
                  fill={resolveSeriesColor(entry.name, entry.fill, DUE_WINDOW_COLORS)}
                />
              ))}
            </Bar>
          </BarChart>
        </ChartCard>

        <ChartCard
          title="Risk Severity Mix"
          actionLabel="Open Risks"
          centerLabel={{ value: totalRisks, label: 'Open Risks' }}
          hasData={data.riskSeverityMix.length > 0}
          onClick={() => onNavigate({ menu: 'Control', controlTab: 'risks' })}
          accentClass="bg-gradient-to-r from-rose-600 via-orange-500 to-emerald-500"
          headerClass="border-emerald-100 bg-emerald-50/70"
          actionClass="text-emerald-500 group-hover:text-emerald-700"
          iconClass="text-emerald-600"
          surfaceClass="border-emerald-100/70 bg-gradient-to-br from-emerald-50/20 via-white to-orange-50/25"
        >
          <PieChart>
            <Pie
              data={data.riskSeverityMix}
              cx="50%"
              cy="50%"
              innerRadius={40}
              outerRadius={58}
              dataKey="value"
              stroke="#ffffff"
              strokeWidth={4}
              labelLine={false}
              label={({ name, value }) => `${name}: ${value}`}
            >
              {data.riskSeverityMix.map((entry, index) => (
                <Cell
                  key={`risk-severity-${index}`}
                  fill={resolveSeriesColor(entry.name, entry.color, RISK_COLORS)}
                />
              ))}
            </Pie>
            <Tooltip />
            <Legend verticalAlign="bottom" height={22} iconSize={7} wrapperStyle={{ fontSize: '9px' }} />
          </PieChart>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-1">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_30px_-26px_rgba(15,23,42,0.45)]">
            <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
              <h3 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
                <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                Projects on Risk
              </h3>
            </div>
            <div className="max-h-[220px] overflow-auto">
              {data.projectsOnRisk.length === 0 ? (
                <EmptyPanel message="No risky projects detected right now." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.projectsOnRisk.map((project: DashboardProjectRisk) => (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => onNavigate({ menu: 'Define', projectId: project.id, defineTab: 'risks' })}
                      className="group flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-indigo-50/40"
                    >
                      <div className="min-w-0">
                        <h4 className="text-[11px] font-bold leading-tight text-slate-800 transition-colors group-hover:text-indigo-700">{project.name}</h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[9px] text-slate-500">
                          <span>{project.projectCode || 'Project'}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                          <span>Planned: {formatDate(project.plannedDate)}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                          <span className={project.delayedDays > 0 ? 'font-bold text-rose-600' : 'font-bold text-amber-600'}>
                            {project.delayedDays > 0 ? `Delayed: ${project.delayedDays}d` : 'Active Risk'}
                          </span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                          <span>Owner: {project.owner || 'Unassigned'}</span>
                        </div>
                      </div>
                      <div
                        className={cn(
                          "inline-flex rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-[0.14em]",
                          project.status === 'High'
                            ? 'bg-rose-100 text-rose-700'
                            : project.status === 'Medium'
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-teal-100 text-teal-700'
                        )}
                      >
                        {project.status}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_30px_-26px_rgba(15,23,42,0.45)]">
            <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
              <h3 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-900">
                <Link2 className="h-3.5 w-3.5 text-blue-500" />
                Dependencies to Clear
              </h3>
            </div>
            <div className="max-h-[220px] overflow-auto">
              {data.dependenciesToClear.length === 0 ? (
                <EmptyPanel message="No dependency items available yet." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.dependenciesToClear.map((dependency: DashboardDependency) => (
                    <button
                      key={dependency.id}
                      type="button"
                      onClick={() =>
                        onNavigate({
                          menu: 'Define',
                          projectId: dependency.projectId,
                          defineTab: 'bom',
                          bomItemId: dependency.id,
                        })
                      }
                      className="group flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-blue-50/40"
                    >
                      <div className="min-w-0">
                        <h4 className="text-[11px] font-bold leading-tight text-slate-800 transition-colors group-hover:text-blue-700">{dependency.item}</h4>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[9px] text-slate-500">
                          <span>{dependency.projectCode || dependency.projectName}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                          <span>Project: {dependency.projectName}</span>
                          <span className="h-0.5 w-0.5 rounded-full bg-slate-300" />
                          <span>Owner: {dependency.owner}</span>
                        </div>
                      </div>
                      <div
                        className={cn(
                          "inline-flex rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-[0.14em]",
                          dependency.status === 'Pending' ? 'bg-slate-100 text-slate-700' : 'bg-blue-100 text-blue-700'
                        )}
                      >
                        {dependency.status}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3 xl:col-span-2">
          <ActivityTable
            title="Upcoming Activities"
            icon={Calendar}
            iconClassName="h-3.5 w-3.5 text-indigo-500"
            emptyMessage="No future activities available yet."
            activities={data.upcomingActivities}
            onRowClick={openActivity}
          />
          <ActivityTable
            title="Delayed Activities"
            icon={Clock}
            iconClassName="h-3.5 w-3.5 text-rose-500"
            emptyMessage="No delayed activities available right now."
            activities={data.delayedActivities}
            showDelay
            onRowClick={openActivity}
          />
          <ActivityTable
            title="Blockers"
            icon={ShieldAlert}
            iconClassName="h-3.5 w-3.5 text-indigo-500"
            emptyMessage="No active blockers available right now."
            activities={data.blockerActivities}
            onRowClick={openActivity}
          />
        </div>
      </div>
    </div>
  );
};
