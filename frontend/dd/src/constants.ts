export interface ProjectRisk {
  id: string;
  name: string;
  status: 'High' | 'Medium' | 'Low';
  owner: string;
  plannedDate: string;
  delayedDays: number;
}

export interface Dependency {
  id: string;
  item: string;
  projectName: string;
  owner: string;
  status: 'Pending' | 'In Progress';
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  plannedDate: string;
  assignee?: string;
  delayedDays?: number;
  projectId: string;
  projectName: string;
  client: string;
}

export const KPI_DATA = {
  totalProjects: 10,
  onTrack: 6,
  atRisk: 4,
  openTickets: 10,
  blockers: 6,
};

export const BLOCKERS_CHART = [
  { name: 'Internal', value: 4, color: '#ef4444' },
  { name: 'External', value: 2, color: '#f97316' },
];

export const TICKETS_CHART = [
  { name: 'High', value: 3, fill: '#ef4444' },
  { name: 'Medium', value: 5, fill: '#f59e0b' },
  { name: 'Low', value: 2, fill: '#10b981' },
];

export const PENDING_COLLECTIONS_CHART = [
  { name: '0-30 Days', value: 15, fill: '#3b82f6' },
  { name: '30-60 Days', value: 8, fill: '#6366f1' },
  { name: '>60 Days', value: 5, fill: '#8b5cf6' },
];

export const COSTING_CHART = [
  { name: 'Collected', value: 65, color: '#10b981' },
  { name: 'Pending', value: 25, color: '#f59e0b' },
  { name: 'Raised', value: 10, color: '#3b82f6' },
];

export const PROJECTS_ON_RISK: ProjectRisk[] = [
  { id: 'P001', name: 'Cloud Migration Phase 2', status: 'High', owner: 'Sarah Chen', plannedDate: '2024-03-01', delayedDays: 15 },
  { id: 'P004', name: 'Security Audit 2024', status: 'Medium', owner: 'Mike Ross', plannedDate: '2024-03-10', delayedDays: 8 },
  { id: 'P007', name: 'Mobile App Redesign', status: 'High', owner: 'Elena Rodriguez', plannedDate: '2024-02-20', delayedDays: 22 },
  { id: 'P009', name: 'Data Warehouse Sync', status: 'Medium', owner: 'David Kim', plannedDate: '2024-03-15', delayedDays: 5 },
];

export const DEPENDENCIES_TO_CLEAR: Dependency[] = [
  { id: 'DEP-01', item: 'API Access Credentials', projectName: 'Fintech Portal', owner: 'IT Security', status: 'Pending' },
  { id: 'DEP-02', item: 'Third-party Audit Report', projectName: 'Security Audit 2024', owner: 'External Auditor', status: 'In Progress' },
  { id: 'DEP-03', item: 'Hardware Procurement', projectName: 'Cloud Migration Phase 2', owner: 'Logistics Dept', status: 'Pending' },
];

export const UPCOMING_ACTIVITIES: Activity[] = [
  { 
    id: 'ACT-101', 
    name: 'UAT Testing', 
    description: 'User acceptance testing for core modules', 
    plannedDate: '2024-04-15', 
    assignee: 'John Doe',
    projectId: 'PRJ-88',
    projectName: 'Fintech Portal',
    client: 'Global Bank'
  },
  { 
    id: 'ACT-102', 
    name: 'Production Deployment', 
    description: 'Final release to production environment', 
    plannedDate: '2024-04-20', 
    assignee: 'Jane Smith',
    projectId: 'PRJ-92',
    projectName: 'E-commerce App',
    client: 'Retail Corp'
  },
  { 
    id: 'ACT-103', 
    name: 'Stakeholder Review', 
    description: 'Monthly progress review with executives', 
    plannedDate: '2024-04-22', 
    assignee: 'Robert Brown',
    projectId: 'PRJ-45',
    projectName: 'Internal HR Tool',
    client: 'HR Solutions'
  },
];

export const DELAYED_ACTIVITIES: Activity[] = [
  { 
    id: 'ACT-095', 
    name: 'API Integration', 
    description: 'Third-party payment gateway sync', 
    plannedDate: '2024-03-10', 
    delayedDays: 12,
    projectId: 'PRJ-88',
    projectName: 'Fintech Portal',
    client: 'Global Bank'
  },
  { 
    id: 'ACT-098', 
    name: 'Documentation Update', 
    description: 'Technical specs for v2.1', 
    plannedDate: '2024-03-15', 
    delayedDays: 7,
    projectId: 'PRJ-12',
    projectName: 'Legacy Migration',
    client: 'Old Guard Inc'
  },
  { 
    id: 'ACT-099', 
    name: 'Load Testing', 
    description: 'Performance benchmarking for peak traffic', 
    plannedDate: '2024-03-18', 
    delayedDays: 4,
    projectId: 'PRJ-92',
    projectName: 'E-commerce App',
    client: 'Retail Corp'
  },
];
