import React from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Legend,
  LabelList
} from 'recharts';
import { 
  LayoutDashboard, 
  AlertCircle, 
  CheckCircle2, 
  Ticket, 
  ShieldAlert, 
  Calendar, 
  Clock, 
  ChevronRight,
  TrendingUp,
  DollarSign,
  Link2
} from 'lucide-react';
import { 
  KPI_DATA, 
  BLOCKERS_CHART, 
  TICKETS_CHART, 
  PENDING_COLLECTIONS_CHART, 
  COSTING_CHART, 
  PROJECTS_ON_RISK, 
  DEPENDENCIES_TO_CLEAR,
  UPCOMING_ACTIVITIES, 
  DELAYED_ACTIVITIES 
} from './constants';
import { cn } from './lib/utils';

const StatCard = ({ title, value, icon: Icon, colorClass }: { title: string, value: number, icon: any, colorClass: string }) => (
  <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-100 flex items-center gap-3 transition-all hover:shadow-md">
    <div className={cn("p-2 rounded-lg", colorClass)}>
      <Icon className="w-4 h-4" />
    </div>
    <div>
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight">{title}</p>
      <h3 className="text-lg font-bold text-slate-900 leading-none mt-0.5">{value}</h3>
    </div>
  </div>
);

const ChartCard = ({ title, children, centerLabel }: { title: string, children: React.ReactNode, centerLabel?: { value: string | number, label: string } }) => (
  <div className="bg-white p-2.5 rounded-xl shadow-sm border border-slate-100 flex flex-col h-[260px] relative">
    <h4 className="text-[10px] font-bold text-slate-700 mb-2 flex items-center gap-1.5 uppercase tracking-wider">
      <TrendingUp className="w-3 h-3 text-slate-400" />
      {title}
    </h4>
    <div className="flex-1 min-h-0 relative">
      <ResponsiveContainer width="100%" height="100%">
        {children as any}
      </ResponsiveContainer>
      {centerLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-4">
          <span className="text-lg font-bold text-slate-900 leading-none">{centerLabel.value}</span>
          <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">{centerLabel.label}</span>
        </div>
      )}
    </div>
  </div>
);

export default function App() {
  const totalCosting = COSTING_CHART.reduce((acc, curr) => acc + curr.value, 0);
  const totalBlockers = BLOCKERS_CHART.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 text-[12px]">
      {/* Sidebar / Navigation */}
      <aside className="fixed left-0 top-0 h-full w-48 bg-white border-r border-slate-200 hidden lg:flex flex-col p-3 z-50">
        <div className="flex items-center gap-2 mb-6 px-1">
          <div className="w-6 h-6 bg-indigo-600 rounded flex items-center justify-center">
            <LayoutDashboard className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-base tracking-tight">PMO Core</span>
        </div>
        
        <nav className="space-y-0.5">
          <a href="#" className="flex items-center gap-2 px-2 py-1 bg-indigo-50 text-indigo-700 rounded-md font-bold text-[12px]">
            <LayoutDashboard className="w-3.5 h-3.5" />
            Dashboard
          </a>
          <a href="#" className="flex items-center gap-2 px-2 py-1 text-slate-600 hover:bg-slate-50 rounded-md transition-colors text-[12px]">
            <Calendar className="w-3.5 h-3.5" />
            Projects
          </a>
          <a href="#" className="flex items-center gap-2 px-2 py-1 text-slate-600 hover:bg-slate-50 rounded-md transition-colors text-[12px]">
            <Ticket className="w-3.5 h-3.5" />
            Tickets
          </a>
          <a href="#" className="flex items-center gap-2 px-2 py-1 text-slate-600 hover:bg-slate-50 rounded-md transition-colors text-[12px]">
            <DollarSign className="w-3.5 h-3.5" />
            Financials
          </a>
        </nav>

        <div className="mt-auto p-2 bg-slate-50 rounded-lg border border-slate-100">
          <p className="text-[8px] font-bold text-slate-400 uppercase mb-0.5">Status</p>
          <div className="flex items-center gap-1 text-[9px] text-emerald-600 font-bold">
            <div className="w-1 h-1 bg-emerald-500 rounded-full animate-pulse" />
            Active
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-48 p-3 lg:p-4 max-w-7xl mx-auto">
        <header className="mb-4 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">PMO Dashboard</h1>
            <p className="text-slate-500 text-[11px]">Real-time project oversight and performance metrics</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-2 py-1 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-600 shadow-sm">
              Updated: 09:45 AM
            </div>
            <button className="px-2 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold shadow-sm transition-all">
              Export
            </button>
          </div>
        </header>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 mb-4">
          <StatCard title="Total Projects" value={KPI_DATA.totalProjects} icon={LayoutDashboard} colorClass="bg-blue-50 text-blue-600" />
          <StatCard title="On-Track" value={KPI_DATA.onTrack} icon={CheckCircle2} colorClass="bg-emerald-50 text-emerald-600" />
          <StatCard title="At Risk" value={KPI_DATA.atRisk} icon={AlertCircle} colorClass="bg-amber-50 text-amber-600" />
          <StatCard title="Open Tickets" value={KPI_DATA.openTickets} icon={Ticket} colorClass="bg-indigo-50 text-indigo-600" />
          <StatCard title="Blockers" value={KPI_DATA.blockers} icon={ShieldAlert} colorClass="bg-rose-50 text-rose-600" />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2 mb-4">
          <ChartCard title="Blockers Distribution" centerLabel={{ value: totalBlockers, label: 'Total' }}>
            <PieChart>
              <Pie
                data={BLOCKERS_CHART}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={55}
                paddingAngle={4}
                dataKey="value"
                labelLine={false}
                label={({ value }) => `${value}`}
              >
                {BLOCKERS_CHART.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" height={20} iconSize={6} wrapperStyle={{ fontSize: '9px' }} />
            </PieChart>
          </ChartCard>

          <ChartCard title="Tickets by Priority">
            <BarChart data={TICKETS_CHART} margin={{ top: 15, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
              <Tooltip cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" radius={[2, 2, 0, 0]} barSize={20}>
                <LabelList dataKey="value" position="top" style={{ fontSize: '9px', fill: '#64748b', fontWeight: 'bold' }} />
              </Bar>
            </BarChart>
          </ChartCard>

          <ChartCard title="Pending Collections">
            <BarChart data={PENDING_COLLECTIONS_CHART} margin={{ top: 15, right: 5, left: -25, bottom: 0 }}>
              <CartesianGrid strokeDasharray="2 2" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: '#64748b' }} />
              <Tooltip cursor={{ fill: '#f8fafc' }} />
              <Bar dataKey="value" radius={[2, 2, 0, 0]} barSize={20}>
                <LabelList dataKey="value" position="top" style={{ fontSize: '9px', fill: '#64748b', fontWeight: 'bold' }} />
              </Bar>
            </BarChart>
          </ChartCard>

          <ChartCard title="Costing Overview" centerLabel={{ value: totalCosting, label: 'Total' }}>
            <PieChart>
              <Pie
                data={COSTING_CHART}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={55}
                dataKey="value"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
              >
                {COSTING_CHART.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ChartCard>
        </div>

        {/* Bottom Sections */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
          {/* Left Column: Risks & Dependencies */}
          <div className="xl:col-span-1 space-y-3">
            {/* Projects on Risk */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-2.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                  Projects on Risk
                </h3>
              </div>
              <div className="overflow-auto max-h-[180px] scrollbar-thin scrollbar-thumb-slate-200">
                <div className="divide-y divide-slate-50 min-w-[180px]">
                  {PROJECTS_ON_RISK.map((project) => (
                    <div key={project.id} className="p-2 hover:bg-slate-50 transition-colors flex items-center justify-between group cursor-pointer">
                      <div>
                        <h4 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors text-[11px] leading-tight">{project.name}</h4>
                        <div className="flex items-center gap-1.5 text-[9px] text-slate-500">
                          <span>Planned: {project.plannedDate}</span>
                          <span className="w-0.5 h-0.5 bg-slate-300 rounded-full" />
                          <span className="text-rose-600 font-bold">Delayed: {project.delayedDays}d</span>
                          <span className="w-0.5 h-0.5 bg-slate-300 rounded-full" />
                          <span>Owner: {project.owner}</span>
                        </div>
                      </div>
                      <div className={cn(
                        "px-1 py-0.5 rounded text-[8px] font-bold uppercase tracking-tight",
                        project.status === 'High' ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"
                      )}>
                        {project.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Dependencies to Clear */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-2.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                  <Link2 className="w-3.5 h-3.5 text-blue-500" />
                  Dependencies to Clear
                </h3>
              </div>
              <div className="overflow-auto max-h-[180px] scrollbar-thin scrollbar-thumb-slate-200">
                <div className="divide-y divide-slate-50 min-w-[180px]">
                  {DEPENDENCIES_TO_CLEAR.map((dep) => (
                    <div key={dep.id} className="p-2 hover:bg-slate-50 transition-colors flex items-center justify-between group cursor-pointer">
                      <div>
                        <h4 className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors text-[11px] leading-tight">{dep.item}</h4>
                        <div className="flex items-center gap-1.5 text-[9px] text-slate-500">
                          <span>Project: {dep.projectName}</span>
                          <span className="w-0.5 h-0.5 bg-slate-300 rounded-full" />
                          <span>Owner: {dep.owner}</span>
                        </div>
                      </div>
                      <div className={cn(
                        "px-1 py-0.5 rounded text-[8px] font-bold uppercase tracking-tight",
                        dep.status === 'Pending' ? "bg-slate-100 text-slate-600" : "bg-blue-50 text-blue-600"
                      )}>
                        {dep.status}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Activity Tables */}
          <div className="xl:col-span-2 space-y-3">
            {/* Upcoming Activities */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-2.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  Upcoming Activities
                </h3>
              </div>
              <div className="overflow-auto max-h-[250px] scrollbar-thin scrollbar-thumb-slate-200">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-100 sticky top-0 z-10">
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Project</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Client</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Activity</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Planned</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Assignee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {UPCOMING_ACTIVITIES.map((activity) => (
                      <tr key={activity.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-2 py-1">
                          <p className="text-[11px] font-bold text-slate-800 leading-none">{activity.projectName}</p>
                          <p className="text-[8px] text-slate-400 font-mono">{activity.projectId}</p>
                        </td>
                        <td className="px-2 py-1 text-[10px] text-slate-600">{activity.client}</td>
                        <td className="px-2 py-1">
                          <p className="text-[11px] font-bold text-slate-800 leading-none">{activity.name}</p>
                          <p className="text-[9px] text-slate-400 truncate max-w-[100px]">{activity.description}</p>
                        </td>
                        <td className="px-2 py-1 text-[10px] text-slate-600">{activity.plannedDate}</td>
                        <td className="px-2 py-1">
                          <div className="flex items-center gap-1">
                            <div className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-[8px] font-bold">
                              {activity.assignee?.split(' ').map(n => n[0]).join('')}
                            </div>
                            <span className="text-[10px] text-slate-600">{activity.assignee}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Delayed Activities */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              <div className="p-2.5 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 flex items-center gap-1.5 text-[10px] uppercase tracking-wider">
                  <Clock className="w-3.5 h-3.5 text-rose-500" />
                  Delayed Activities
                </h3>
              </div>
              <div className="overflow-auto max-h-[250px] scrollbar-thin scrollbar-thumb-slate-200">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-100 sticky top-0 z-10">
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Project</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Client</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Activity</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Planned</th>
                      <th className="px-2 py-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-wider">Delayed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {DELAYED_ACTIVITIES.map((activity) => (
                      <tr key={activity.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-2 py-1">
                          <p className="text-[11px] font-bold text-slate-800 leading-none">{activity.projectName}</p>
                          <p className="text-[8px] text-slate-400 font-mono">{activity.projectId}</p>
                        </td>
                        <td className="px-2 py-1 text-[10px] text-slate-600">{activity.client}</td>
                        <td className="px-2 py-1 text-[11px] font-bold text-slate-800 leading-none">{activity.name}</td>
                        <td className="px-2 py-1 text-[10px] text-slate-600">{activity.plannedDate}</td>
                        <td className="px-2 py-1">
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-800">
                            {activity.delayedDays}d
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
