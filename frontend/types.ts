
export type MainMenu = 'Control' | 'Define' | 'Plan' | 'Execute' | 'Administration' | 'Configuration' | 'AI Policies';
export type ControlTabId = 'dashboard' | 'blockers' | 'risks' | 'reports';
export type DefineTabId = 'overview' | 'metadata' | 'scope' | 'milestones' | 'risks' | 'stakeholders' | 'bom';
export type ExecuteTabId = 'tasks' | 'documents' | 'updates' | 'recordings' | 'notebook';

export interface TabInfo {
  id: string;
  label: string;
}

export interface AppNavigationIntent {
  id: number;
  menu: MainMenu;
  controlTab?: ControlTabId;
  defineTab?: DefineTabId;
  executeTab?: ExecuteTabId;
  projectId?: string;
  taskId?: string;
  milestoneId?: string;
  bomItemId?: string;
}

export interface Project {
  id: string;
  name: string;
  code: string;
  status: 'Active' | 'On Hold' | 'Completed' | 'Planning';
  manager: string;
  description: string;
  health: 'On Track' | 'At Risk' | 'Off Track';
  client: string;
  startDate: string | null;
  endDate: string | null;
  tasksTotal: number;
  tasksPending: number;
}

export interface AIPolicy {
  id: string;
  name: string;
  rule: string;
  enabled: boolean;
}

export type TaskType = 'Documentation' | 'Build' | 'Infra' | 'Testing' | 'UAT' | 'Live';

export interface ExecutionTask {
  id: string;
  activity: string;
  assignee: string;
  dueDate: string;
  status: string;
  priority: string;
  blocker: string;
  blockerOwner: string;
  sprint: string;
  taskType: string;
  position?: number;
}

export interface Employee {
  id: string;
  full_name: string;
  designation?: string;
  department?: string;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  fileName: string;
  filePath: string;
  currentVersion: number;
  createdAt: string;
}

export interface ProjectRecording {
  id: string;
  projectId: string;
  meetingDate: string | null;
  title: string;
  recordingPath: string;
  transcript: string;
  summary: string;
  attendees?: string;
  participantsCount: number;
  createdAt: string;
}

export interface ProjectNote {
  id: string;
  projectId: string;
  title: string;
  content: string;
  createdBy?: string | null;
  createdAt: string;
}

export interface TaskHistoryItem {
  id: string;
  taskId: string;
  activity: string;
  oldStatus: string | null;
  newStatus: string | null;
  changedAt: string;
}

export interface DefineOverview {
  id: string;
  name: string;
  code: string;
  description: string;
  clientId?: string | null;
  status?: string | null;
  startDate: string | null;
  endDate: string | null;
  manager: string | null;
  industryVertical: string | null;
  priorityLevel: string | null;
  executiveSummary: string | null;
  plannedStart: string | null;
  plannedEnd: string | null;
  definitionStatus: string | null;
  client: string | null;
}

export interface ScopeItem {
  id: string;
  item: string;
  complexity: string | null;
  owner: string | null;
  notes: string | null;
  sortOrder?: number;
}

export interface MilestoneItem {
  id: string;
  title: string;
  targetDate: string | null;
  status: string | null;
  owner: string | null;
  notes: string | null;
}

export interface RiskItem {
  id: string;
  title: string;
  impact: string | null;
  probability: string | null;
  mitigation: string | null;
  owner: string | null;
  status: string | null;
}

export interface StakeholderItem {
  id: string;
  name: string;
  role: string | null;
  influence: string | null;
  contactEmail: string | null;
  organization: string | null;
}

export interface BomItem {
  id: string;
  itemName: string;
  category: string | null;
  quantity: number | null;
  unitCost: number | null;
  vendorId: string | null;
  vendorName?: string | null;
  notes: string | null;
}

export interface VendorOption {
  id: string;
  name: string;
}

export interface DefineBundle {
  overview: DefineOverview;
  scope: ScopeItem[];
  milestones: MilestoneItem[];
  risks: RiskItem[];
  stakeholders: StakeholderItem[];
  bom: BomItem[];
  vendors: VendorOption[];
  clients: VendorOption[];
}

export interface RoleRecord {
  id: string;
  name: string;
  category: string | null;
  status: string | null;
  description: string | null;
}

export interface EmployeeRecord {
  id: string;
  employeeCode: string | null;
  fullName: string;
  roleId: string | null;
  roleName: string | null;
  designation: string | null;
  department: string | null;
  employmentType: string | null;
  costPerHour: number | null;
  aadharCard: string | null;
  joinDate: string | null;
  highestQualification: string | null;
  previousOrganization: string | null;
  skills: string | null;
}

export interface VendorRecord {
  id: string;
  name: string;
  category: string | null;
  contactEmail: string | null;
  phone: string | null;
}

export interface ClientRecord {
  id: string;
  name: string;
  contactEmail: string | null;
  organizationId: string | null;
}

export interface ItemMasterRecord {
  id: string;
  code: string | null;
  name: string;
  category: string | null;
  unit: string | null;
  defaultCost: number | null;
}

export interface ServiceMasterRecord {
  id: string;
  code: string | null;
  name: string;
  category: string | null;
  billingType: string | null;
  defaultRate: number | null;
}

export interface DashboardKpis {
  totalProjects: number;
  onTrack: number;
  atRisk: number;
  openTickets: number;
  blockers: number;
}

export interface DashboardChartDatum {
  name: string;
  value: number;
  color?: string;
  fill?: string;
}

export interface DashboardProjectRisk {
  id: string;
  projectCode?: string | null;
  name: string;
  status: 'High' | 'Medium' | 'Low';
  owner: string;
  plannedDate: string | null;
  delayedDays: number;
}

export interface DashboardDependency {
  id: string;
  projectId: string;
  projectCode?: string | null;
  item: string;
  projectName: string;
  owner: string;
  status: 'Pending' | 'In Progress';
}

export interface DashboardActivity {
  id: string;
  activityType?: 'task' | 'milestone';
  name: string;
  description: string;
  plannedDate: string | null;
  assignee?: string | null;
  delayedDays?: number;
  projectId: string;
  projectCode?: string | null;
  projectName: string;
  client: string;
}

export interface DashboardSummary {
  updatedAt: string;
  kpis: DashboardKpis;
  blockerDistribution: DashboardChartDatum[];
  ticketsByPriority: DashboardChartDatum[];
  taskDueWindows: DashboardChartDatum[];
  riskSeverityMix: DashboardChartDatum[];
  projectsOnRisk: DashboardProjectRisk[];
  dependenciesToClear: DashboardDependency[];
  upcomingActivities: DashboardActivity[];
  delayedActivities: DashboardActivity[];
  blockerActivities: DashboardActivity[];
}

export interface ProfileChangeRequest {
  id: string;
  userId?: string;
  fullName?: string;
  employeeId?: string | null;
  requestedValues: Record<string, string>;
  status: string;
  adminComment?: string | null;
  createdAt: string;
}

export interface ControlRiskRecord {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  client: string;
  title: string;
  impact: string | null;
  probability: string | null;
  severity: 'High' | 'Medium' | 'Low';
  owner: string;
  status: string;
  plannedDate: string | null;
  delayedDays: number;
}
