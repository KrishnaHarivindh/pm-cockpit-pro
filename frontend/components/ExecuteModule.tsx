import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ModuleTabs } from './ModuleTabs';
import { DataTable } from './DataTable';
import { 
  FileText, 
  Plus, 
  CheckCircle2, 
  History, 
  ArrowLeft, 
  ChevronRight, 
  Trash2, 
  GripVertical, 
  Save, 
  LayoutGrid, 
  List,
  Rows3,
  Table2,
  ShieldAlert,
  Mic,
  Play,
  NotebookPen,
  StickyNote,
  Clock,
  Users,
} from 'lucide-react';
import { COLORS } from '../constants';
import { AppNavigationIntent, Employee, Project, ExecutionTask, ProjectDocument, ProjectRecording, ProjectNote, TaskHistoryItem } from '../types';
import { apiRequest, getAuthToken } from '../services/executeApi';

const EXECUTE_TABS = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'documents', label: 'Documents' },
  { id: 'updates', label: 'Updates' },
  { id: 'recordings', label: 'Call Recordings' },
  { id: 'notebook', label: 'Note book' }
];

const TASK_TYPES = ['Documentation', 'Build', 'Infra', 'Testing', 'UAT', 'Live'];
const DEFAULT_SPRINTS = ['Sprint 22', 'Sprint 23', 'Sprint 24', 'Sprint 25', 'Sprint 26'];
const DEFAULT_TEAM_MEMBERS = ['Sarah Chen', 'Alex Rivera', 'Michael Scott', 'Jim Halpert', 'Pam Beesly', 'Dwight Schrute'];
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const formatDate = (value?: string | null) => {
  if (!value) return 'N/A';
  return new Date(value).toLocaleDateString();
};

interface ExecuteModuleProps {
  navigationIntent?: AppNavigationIntent | null;
}

export const ExecuteModule: React.FC<ExecuteModuleProps> = ({ navigationIntent }) => {
const [selectedProject, setSelectedProject] = useState<Project | null>(null);
const [activeTab, setActiveTab] = useState('tasks');
const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null);
const [tasks, setTasks] = useState<ExecutionTask[]>([]);
const [employees, setEmployees] = useState<Employee[]>([]);
const [projects, setProjects] = useState<Project[]>([]);
const [portfolioView, setPortfolioView] = useState<'table' | 'list' | 'cards' | 'grid'>('table');
const [documents, setDocuments] = useState<ProjectDocument[]>([]);
const [recordings, setRecordings] = useState<ProjectRecording[]>([]);
const [notes, setNotes] = useState<ProjectNote[]>([]);
const [historyItems, setHistoryItems] = useState<TaskHistoryItem[]>([]);
const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
const [noteDraft, setNoteDraft] = useState({ title: '', content: '' });
const [isLoadingProjects, setIsLoadingProjects] = useState(true);
const [recordingForm, setRecordingForm] = useState({
  title: '',
  meetingDate: new Date().toISOString().split('T')[0],
  attendees: '',
  summary: '',
});
const [selectedRecordingFile, setSelectedRecordingFile] = useState<File | null>(null);
const [showRecordingForm, setShowRecordingForm] = useState(false);
const documentInputRef = useRef<HTMLInputElement | null>(null);
const recordingInputRef = useRef<HTMLInputElement | null>(null);
const handledNavigationId = useRef<number | null>(null);

const employeeNames = useMemo(() => {
  if (employees.length > 0) {
    return employees.map((employee) => employee.full_name);
  }

  return DEFAULT_TEAM_MEMBERS;
}, [employees]);

const sprintOptions = useMemo(() => {
  const dynamicSprints = tasks
    .map((task) => task.sprint)
    .filter((value): value is string => Boolean(value));

  return Array.from(new Set([...DEFAULT_SPRINTS, ...dynamicSprints]));
}, [tasks]);

const selectedNote = notes.find((note) => note.id === selectedNoteId) || null;

const loadProjects = async () => {
  try {
    setIsLoadingProjects(true);
    const data = await apiRequest<Project[]>('/projects');
    setProjects(data);
  } catch (err) {
    console.error("Error loading projects:", err);
  } finally {
    setIsLoadingProjects(false);
  }
};

const loadEmployees = async () => {
  try {
    const data = await apiRequest<Employee[]>('/employees');
    setEmployees(data);
  } catch (err) {
    console.error("Error loading employees:", err);
  }
};

const loadTasks = async (projectId: string) => {
  try {
    const data = await apiRequest<ExecutionTask[]>(`/tasks/${projectId}`);

    const formatted = data.map((t, index) => ({
      ...t,
      dueDate: t.dueDate ? t.dueDate.split("T")[0] : "",
      assignee: t.assignee || employeeNames[0],
      sprint: t.sprint || DEFAULT_SPRINTS[0],
      position: t.position ?? index,
    }));

    setTasks(formatted);

  } catch (err) {
    console.error("Error loading tasks:", err);
  }
};

const loadDocuments = async (projectId: string) => {
  try {
    const data = await apiRequest<ProjectDocument[]>(`/documents/${projectId}`);
    setDocuments(data);
  } catch (err) {
    console.error("Error loading documents:", err);
  }
};

const loadRecordings = async (projectId: string) => {
  try {
    const data = await apiRequest<ProjectRecording[]>(`/recordings/${projectId}`);
    setRecordings(data);
  } catch (err) {
    console.error("Error loading recordings:", err);
  }
};

const loadNotes = async (projectId: string) => {
  try {
    const data = await apiRequest<ProjectNote[]>(`/notes/${projectId}`);
    setNotes(data);

    if (data.length === 0) {
      setSelectedNoteId(null);
      setNoteDraft({ title: '', content: '' });
      return;
    }

    const currentNote = data.find((note) => note.id === selectedNoteId) || data[0];
    setSelectedNoteId(currentNote.id);
    setNoteDraft({ title: currentNote.title, content: currentNote.content });
  } catch (err) {
    console.error("Error loading notes:", err);
  }
};

const loadHistory = async (projectId: string) => {
  try {
    const data = await apiRequest<TaskHistoryItem[]>(`/tasks/${projectId}/history`);
    setHistoryItems(data);
  } catch (err) {
    console.error("Error loading history:", err);
  }
};

useEffect(() => {
  loadProjects();
  loadEmployees();
}, []);

useEffect(() => {
  if (selectedProject) {
    loadTasks(selectedProject.id);
    loadDocuments(selectedProject.id);
    loadRecordings(selectedProject.id);
    loadNotes(selectedProject.id);
    loadHistory(selectedProject.id);
  }
}, [selectedProject]);

useEffect(() => {
  if (!navigationIntent || navigationIntent.menu !== 'Execute') return;
  if (handledNavigationId.current === navigationIntent.id) return;

  const targetTab = navigationIntent.executeTab || 'tasks';
  setFocusedTaskId(targetTab === 'tasks' ? navigationIntent.taskId || null : null);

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
  if (activeTab !== 'tasks' || !focusedTaskId || tasks.length === 0) return;

  const row = document.querySelector(`[data-execute-task-id="${focusedTaskId}"]`);
  if (row instanceof HTMLElement) {
    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}, [activeTab, focusedTaskId, tasks]);

  const addTask = () => {
    const newTask: ExecutionTask = {
      id: crypto.randomUUID(),
      activity: '',
      assignee: employeeNames[0],
      dueDate: new Date().toISOString().split('T')[0],
      status: 'Pending',
      priority: 'Medium',
      blocker: '',
      blockerOwner: '',
      sprint: sprintOptions[0] || DEFAULT_SPRINTS[0],
      taskType: 'Build',
      position: tasks.length,
    };
    setTasks(prev => [...prev, newTask]);
  };

  const updateTask = (id: string, field: keyof ExecutionTask, value: string) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

const moveTask = (fromIndex: number, toIndex: number) => {

  const updated = [...tasks];

  const [moved] = updated.splice(fromIndex, 1);

  updated.splice(toIndex, 0, moved);

  const withPosition = updated.map((task, index) => ({
    ...task,
    position: index
  }));

  setTasks(withPosition);
};

const removeTask = async (id: string) => {
  try {
    await apiRequest(`/tasks/${id}`, {
      method: "DELETE"
    });

    setTasks(tasks.filter(t => t.id !== id));
    if (selectedProject) {
      await loadProjects();
      await loadHistory(selectedProject.id);
    }
  } catch (err) {
    console.error("Error deleting task:", err);
  }
};

const commitChanges = async () => {

  if (!selectedProject) return;

  try {
    const orderedTasks = tasks.map((task, index) => ({ ...task, position: index }));
    const data = await apiRequest<{ message: string }>('/tasks/bulk-save', {
      method: "POST",
      body: JSON.stringify({
        project_id: selectedProject.id,
        tasks: orderedTasks
      })
    });

alert(data.message || "Tasks saved successfully");

await loadTasks(selectedProject.id);
await loadProjects();
await loadHistory(selectedProject.id);

  } catch (err) {
    console.error(err);
  }

};

const createDocument = async () => {
  if (!selectedProject) return;
  documentInputRef.current?.click();
};

const handleDocumentSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
  if (!selectedProject) return;

  const file = event.target.files?.[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('project_id', selectedProject.id);
  formData.append('file', file);

  try {
    await fetch(`${API_BASE}/documents`, {
      method: 'POST',
      headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : undefined,
      body: formData,
    });

    await loadDocuments(selectedProject.id);
  } catch (err) {
    console.error('Error creating document:', err);
  } finally {
    event.target.value = '';
  }
};

const deleteDocument = async (id: string) => {
  if (!selectedProject) return;

  try {
    await apiRequest(`/documents/${id}`, { method: 'DELETE' });
    await loadDocuments(selectedProject.id);
  } catch (err) {
    console.error('Error deleting document:', err);
  }
};

const downloadProtectedFile = async (path: string, fileName?: string, openInNewTab = false) => {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : undefined,
  });

  if (!response.ok) {
    throw new Error('Download failed');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);

  if (openInNewTab) {
    window.open(url, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return;
  }

  const link = document.createElement('a');
  link.href = url;
  link.download = fileName || 'download';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

const createRecording = async () => {
  setShowRecordingForm(true);
};

const submitRecording = async () => {
  if (!selectedProject) return;
  if (!recordingForm.title.trim() || !selectedRecordingFile) return;

  const formData = new FormData();
  formData.append('project_id', selectedProject.id);
  formData.append('title', recordingForm.title);
  formData.append('meeting_date', recordingForm.meetingDate);
  formData.append('attendees', recordingForm.attendees);
  formData.append('summary', recordingForm.summary);
  formData.append('file', selectedRecordingFile);

  try {
    await fetch(`${API_BASE}/recordings`, {
      method: 'POST',
      headers: getAuthToken() ? { Authorization: `Bearer ${getAuthToken()}` } : undefined,
      body: formData,
    });

    await loadRecordings(selectedProject.id);
    setRecordingForm({
      title: '',
      meetingDate: new Date().toISOString().split('T')[0],
      attendees: '',
      summary: '',
    });
    setSelectedRecordingFile(null);
    setShowRecordingForm(false);
    if (recordingInputRef.current) {
      recordingInputRef.current.value = '';
    }
  } catch (err) {
    console.error('Error creating recording:', err);
  }
};

const cancelRecordingCreate = () => {
  setShowRecordingForm(false);
  setRecordingForm({
    title: '',
    meetingDate: new Date().toISOString().split('T')[0],
    attendees: '',
    summary: '',
  });
  setSelectedRecordingFile(null);
  if (recordingInputRef.current) {
    recordingInputRef.current.value = '';
  }
};

const openProject = (project: Project) => {
  setFocusedTaskId(null);
  setActiveTab('tasks');
  setSelectedProject(project);
};

const renderPortfolioAction = (project: Project) => (
  <button 
    onClick={() => openProject(project)}
    className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-[#1F3A8A] hover:text-white text-[#1F3A8A] rounded-xl text-xs font-bold transition-all border border-indigo-100 shadow-sm hover:shadow-indigo-100"
  >
    Preview / Edit <ChevronRight size={14} />
  </button>
);

const deleteRecording = async (id: string) => {
  if (!selectedProject) return;

  try {
    await apiRequest(`/recordings/${id}`, { method: 'DELETE' });
    await loadRecordings(selectedProject.id);
  } catch (err) {
    console.error('Error deleting recording:', err);
  }
};

const createNote = async () => {
  if (!selectedProject) return;

  try {
    const created = await apiRequest<ProjectNote>('/notes', {
      method: 'POST',
      body: JSON.stringify({
        project_id: selectedProject.id,
        title: `New Note ${notes.length + 1}`,
        content: '',
      }),
    });

    await loadNotes(selectedProject.id);
    setSelectedNoteId(created.id);
    setNoteDraft({ title: created.title, content: created.content });
  } catch (err) {
    console.error('Error creating note:', err);
  }
};

const saveNote = async () => {
  if (!selectedProject || !selectedNoteId || !noteDraft.title.trim()) return;

  try {
    await apiRequest(`/notes/${selectedNoteId}`, {
      method: 'PUT',
      body: JSON.stringify(noteDraft),
    });
    await loadNotes(selectedProject.id);
  } catch (err) {
    console.error('Error saving note:', err);
  }
};

const deleteNote = async () => {
  if (!selectedProject || !selectedNoteId) return;

  try {
    await apiRequest(`/notes/${selectedNoteId}`, { method: 'DELETE' });
    await loadNotes(selectedProject.id);
  } catch (err) {
    console.error('Error deleting note:', err);
  }
};

  if (!selectedProject) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500 max-w-[1400px] mx-auto">
        <div className="flex justify-between items-end gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Execution Workspace</h1>
            <p className="text-sm text-slate-500 mt-1">Select any engagement to manage delivery and tasks.</p>
          </div>
          <div className="flex rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
            {[
              { id: 'table', icon: Table2, label: 'Table' },
              { id: 'grid', icon: LayoutGrid, label: 'Grid' },
              { id: 'cards', icon: Rows3, label: 'Cards' },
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
        </div>

        {portfolioView === 'table' && (
          <DataTable 
            title="Project Portfolio"
            columns={[
              { header: 'Client', accessor: 'client' },
              { header: 'Project ID', accessor: (item: Project) => <span className="font-mono text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{item.code}</span> },
              { header: 'Project Name', accessor: (item: Project) => <span className="font-semibold text-slate-800">{item.name}</span> },
              { header: 'Status', accessor: (item: Project) => <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-600">{item.status || 'Active'}</span> },
              { header: 'Start Date', accessor: (item: Project) => formatDate(item.startDate) },
              { header: 'End Date', accessor: (item: Project) => formatDate(item.endDate) },
              { header: 'Tasks (P/T)', accessor: (item: Project) => (
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-700 min-w-[40px]">{item.tasksPending} / {item.tasksTotal}</span>
                  <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                     <div 
                      className="h-full bg-indigo-500 transition-all duration-700" 
                      style={{ width: `${item.tasksTotal > 0 ? ((item.tasksTotal - item.tasksPending) / item.tasksTotal) * 100 : 0}%` }}
                     />
                  </div>
                </div>
              )},
              { header: 'RAG', accessor: (item: Project) => (
                <div className="flex items-center gap-2">
                  <div 
                    className="w-2.5 h-2.5 rounded-full shadow-sm animate-pulse" 
                    style={{ backgroundColor: 
                      item.health === 'On Track' ? COLORS.onTrack : 
                      item.health === 'At Risk' ? COLORS.atRisk : COLORS.offTrack 
                    }} 
                  />
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{item.health}</span>
                </div>
              )},
              { header: 'Actions', accessor: renderPortfolioAction }
            ]}
            data={projects}
          />
        )}
        {portfolioView !== 'table' && (
          <div className={portfolioView === 'cards' ? 'grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3' : portfolioView === 'grid' ? 'grid grid-cols-1 gap-4 md:grid-cols-2' : 'space-y-3'}>
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => openProject(project)}
                className={`group rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-xl ${portfolioView === 'list' ? 'flex items-center justify-between gap-4 p-4' : 'p-5'}`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-indigo-600">{project.code}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">{project.status || 'Active'}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 group-hover:text-[#1F3A8A]">{project.name}</h3>
                  <p className="mt-1 text-xs font-semibold text-slate-500">{project.client || 'Internal'} · {project.tasksPending} / {project.tasksTotal} tasks pending</p>
                </div>
                <ChevronRight className="mt-4 text-indigo-500 group-hover:translate-x-1 transition-transform" size={18} />
              </button>
            ))}
          </div>
        )}
        {isLoadingProjects && <p className="text-sm text-slate-400">Loading projects...</p>}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-300 max-w-[1400px] mx-auto">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => {
            setFocusedTaskId(null);
            setSelectedProject(null);
            setActiveTab('tasks');
          }}
          className="p-2.5 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all text-slate-400 hover:text-indigo-600 shadow-sm"
          title="Back to Portfolio"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">
            <LayoutGrid size={10} />
            <span>Execution Workspace</span>
            <ChevronRight size={10} className="opacity-50" />
            <span className="text-indigo-600">{selectedProject.client}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 leading-none">{selectedProject.name}</h1>
        </div>
        <div className="flex gap-3">
           <button className="flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all shadow-sm">
            <History size={16} /> History
          </button>
          <button 
            onClick={addTask}
            className="bg-[#1F3A8A] hover:bg-indigo-900 text-white px-6 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-indigo-200"
          >
            <Plus size={18} /> New Activity
          </button>
        </div>
      </div>
      
      <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[700px]">
        <ModuleTabs tabs={EXECUTE_TABS} activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="p-8 flex-1">
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center px-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-indigo-600" /> Task Activity Ledger
                  </h3>
                  <p className="text-[10px] text-slate-400 font-medium mt-0.5">Compact View Mode • Inline Editing Active</p>
                </div>
                <div className="flex gap-2">
                   <button className="px-3 py-1.5 text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-all">Export XLSX</button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-x-auto shadow-sm bg-white">
                <table className="w-full text-left border-collapse table-auto min-w-[1200px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-[0.1em]">
                      <th className="px-3 py-3 w-10 text-center">#</th>
                      <th className="px-3 py-3 min-w-[180px]">Activity Name</th>
                      <th className="px-3 py-3 w-32">Type</th>
                      <th className="px-3 py-3 w-32">Sprint</th>
                      <th className="px-3 py-3 w-36">Assignee</th>
                      <th className="px-3 py-3 w-28">Due Date</th>
                      <th className="px-3 py-3 w-24">Priority</th>
                      <th className="px-3 py-3 w-32">Status</th>
                      <th className="px-3 py-3 min-w-[150px]">Blocker</th>
                      <th className="px-3 py-3 w-32">Blocker Owner</th>
                      <th className="px-3 py-3 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {tasks.map((task, idx) => (
                      <tr
                        key={task.id}
                        data-execute-task-id={task.id}
                        className={`${focusedTaskId === task.id ? 'bg-indigo-50/80' : 'hover:bg-slate-50'} transition-all group`}
                      >
                        <td className="px-2 py-1.5 text-center border-r border-slate-100">
                          <span className="text-[10px] font-bold text-slate-300 group-hover:hidden">{idx + 1}</span>
                          <GripVertical size={12} className="cursor-move text-slate-300 mx-auto hidden group-hover:block" />
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <input 
                            type="text" 
                            value={task.activity} 
                            onChange={(e) => updateTask(task.id, 'activity', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-xs font-semibold text-slate-800 placeholder:text-slate-300 placeholder:font-normal"
                            placeholder="Activity detail..."
                          />
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <select 
                            value={task.taskType} 
                            onChange={(e) => updateTask(task.id, 'taskType', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-xs text-indigo-600 font-bold"
                          >
                            {TASK_TYPES.map(type => (
                              <option key={type} value={type}>{type}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <select 
                            value={task.sprint} 
                            onChange={(e) => updateTask(task.id, 'sprint', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-xs text-slate-600 font-bold"
                          >
                            {sprintOptions.map(sprint => (
                              <option key={sprint} value={sprint}>{sprint}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <select 
                            value={task.assignee} 
                            onChange={(e) => updateTask(task.id, 'assignee', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-xs text-slate-600 font-bold"
                          >
                            {employeeNames.map(name => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <input 
                            type="date" 
                            value={task.dueDate} 
                            onChange={(e) => updateTask(task.id, 'dueDate', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-[11px] text-slate-500 font-semibold"
                          />
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <select 
                            value={task.priority} 
                            onChange={(e) => updateTask(task.id, 'priority', e.target.value as any)}
                            className={`w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1 py-1 text-[10px] font-bold uppercase tracking-tight ${
                              task.priority === 'Critical' ? 'text-red-600' : 
                              task.priority === 'High' ? 'text-amber-600' : 'text-slate-500'
                            }`}
                          >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                          </select>
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <select 
                            value={task.status} 
                            onChange={(e) => updateTask(task.id, 'status', e.target.value as any)}
                            className={`w-full border-none rounded-lg px-2 py-1 text-[10px] font-bold uppercase transition-colors ${
                              task.status === 'Completed' ? 'bg-green-50 text-green-700' :
                              task.status === 'In Progress' ? 'bg-blue-50 text-blue-700' :
                              task.status === 'Blocked' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="Blocked">Blocked</option>
                          </select>
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <div className="flex items-center gap-1.5">
                            {task.blocker && <ShieldAlert size={10} className="text-red-400 shrink-0" />}
                            <input 
                              type="text" 
                              value={task.blocker} 
                              onChange={(e) => updateTask(task.id, 'blocker', e.target.value)}
                              className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-[11px] text-slate-600 placeholder:text-slate-300 italic"
                              placeholder="Any impediments?"
                            />
                          </div>
                        </td>
                        <td className="px-2 py-1.5 border-r border-slate-100">
                          <input 
                            type="text" 
                            value={task.blockerOwner} 
                            onChange={(e) => updateTask(task.id, 'blockerOwner', e.target.value)}
                            className="w-full bg-transparent border-none focus:ring-1 focus:ring-indigo-200 rounded px-1.5 py-1 text-[11px] text-slate-500"
                            placeholder="Owner"
                          />
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          <button 
                            onClick={() => removeTask(task.id)}
                            className="text-slate-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100 p-1 hover:bg-red-50 rounded"
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="flex justify-between items-center mt-6">
                <button 
                  onClick={addTask}
                  className="text-indigo-600 hover:text-indigo-800 text-[11px] font-bold uppercase tracking-widest flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-indigo-50 transition-all border border-transparent hover:border-indigo-100"
                >
                  <Plus size={14} /> Insert New Task Row
                </button>
                <div className="flex gap-3">
                  <button className="px-6 py-2 bg-white text-slate-600 border border-slate-200 rounded-xl text-[11px] font-bold hover:bg-slate-50 transition-all">Preview Report</button>
                  <button
  onClick={commitChanges}
  className="flex items-center gap-2 px-8 py-2 bg-[#1F3A8A] text-white rounded-xl text-[11px] font-bold hover:bg-indigo-900 transition-all shadow-lg shadow-indigo-100">
  <Save size={14} /> Commit Changes
</button>
                </div>
              </div>
            </div>
          )}
          
          {activeTab === 'documents' && (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
              <input
                ref={documentInputRef}
                type="file"
                className="hidden"
                onChange={handleDocumentSelected}
              />
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                  <FileText size={16} className="text-indigo-600" /> Document Register
                </h3>
                <button onClick={createDocument} className="bg-[#1F3A8A] text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-indigo-900 transition-all">
                  <Plus size={14} className="inline mr-2" /> Add Document
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {documents.map((doc) => (
                <div key={doc.id} className="bg-white p-6 rounded-[24px] border border-slate-100 flex flex-col items-start gap-6 hover:border-indigo-50 hover:shadow-2xl transition-all group shadow-sm">
                  <div className="p-4 bg-indigo-50 rounded-2xl text-indigo-600 group-hover:bg-[#1F3A8A] group-hover:text-white transition-all shadow-sm">
                    <FileText size={28} />
                  </div>
                  <div className="w-full">
                    <span className="text-sm font-bold text-slate-800 block truncate w-full mb-1">{doc.fileName}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest block">v{doc.currentVersion} • {formatDate(doc.createdAt)}</span>
                  </div>
                  <div className="w-full pt-4 border-t border-slate-50 flex justify-between items-center">
                    <div className="flex gap-3 items-center">
                      <button onClick={() => downloadProtectedFile(`/documents/${doc.id}/download`, doc.fileName, true)} className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest hover:underline">
                        Open
                      </button>
                      <button onClick={() => downloadProtectedFile(`/documents/${doc.id}/download`, doc.fileName)} className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:underline">
                        Download
                      </button>
                    </div>
                    <button onClick={() => deleteDocument(doc.id)} className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:underline">Delete</button>
                  </div>
                </div>
              ))}
              {documents.length === 0 && (
                <div className="border-2 border-dashed border-slate-100 rounded-[24px] p-6 flex flex-col items-center justify-center gap-3 text-slate-300 col-span-full">
                  <div className="p-3 bg-slate-50 rounded-2xl">
                    <Plus size={24} />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest">No Documents Added Yet</span>
                </div>
              )}
              </div>
            </div>
          )}

          {activeTab === 'updates' && (
            <div className="space-y-8 max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest">Real-time Feed</h3>
                 <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full">{historyItems.length} Recorded Update(s)</span>
              </div>
              {historyItems.map((update, idx) => (
                <div key={update.id} className="flex gap-6 relative group">
                  <div className="relative z-10">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-slate-200 border-2 border-white group-hover:scale-110 transition-transform">
                      {update.newStatus?.slice(0, 2).toUpperCase() || 'TS'}
                    </div>
                    {idx !== historyItems.length - 1 && <div className="absolute top-12 bottom-[-40px] left-1/2 w-px bg-slate-100 -translate-x-1/2 group-hover:bg-indigo-100 transition-colors" />}
                  </div>
                  <div className="pt-1.5 flex-1">
                    <div className="bg-white p-5 rounded-[20px] border border-slate-100 shadow-sm group-hover:shadow-md transition-all group-hover:border-indigo-100">
                      <p className="text-sm text-slate-800 leading-relaxed">
                        <span className="font-extrabold text-[#1F3A8A]">{update.activity}</span> moved from <span className="font-semibold">{update.oldStatus || 'New'}</span> to <span className="font-semibold">{update.newStatus || 'Unknown'}</span>
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase mt-2 flex items-center gap-1.5 tracking-widest">
                        <History size={12} className="text-indigo-300" /> {new Date(update.changedAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {historyItems.length === 0 && <p className="text-sm text-slate-400">No task status history exists for this project yet.</p>}
            </div>
          )}

          {activeTab === 'recordings' && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <input
                ref={recordingInputRef}
                type="file"
                accept="audio/*,video/*"
                className="hidden"
                onChange={(event) => setSelectedRecordingFile(event.target.files?.[0] || null)}
              />
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                  <Mic size={16} className="text-indigo-600" /> Project Call Archive
                </h3>
                <div className="flex gap-3">
                  <button onClick={createRecording} className="bg-[#1F3A8A] text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-indigo-900 transition-all">
                    <Plus size={14} className="inline mr-2" /> New Recording
                  </button>
                </div>
              </div>

              {showRecordingForm && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 rounded-2xl border border-slate-200 bg-slate-50">
                  <input
                    value={recordingForm.title}
                    onChange={(e) => setRecordingForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder="Meeting title"
                    className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                  />
                  <input
                    type="date"
                    value={recordingForm.meetingDate}
                    onChange={(e) => setRecordingForm((prev) => ({ ...prev, meetingDate: e.target.value }))}
                    className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none"
                  />
                  <input
                    value={recordingForm.attendees}
                    onChange={(e) => setRecordingForm((prev) => ({ ...prev, attendees: e.target.value }))}
                    placeholder="Attendees separated by commas"
                    className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none md:col-span-2"
                  />
                  <textarea
                    value={recordingForm.summary}
                    onChange={(e) => setRecordingForm((prev) => ({ ...prev, summary: e.target.value }))}
                    placeholder="Description / summary"
                    className="px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none md:col-span-2 min-h-[96px]"
                  />
                  <div className="flex gap-3 md:col-span-2">
                    <button onClick={() => recordingInputRef.current?.click()} className="bg-white text-slate-700 px-5 py-2 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 transition-all">
                      Choose File
                    </button>
                    <button onClick={submitRecording} className="bg-[#1F3A8A] text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-indigo-900 transition-all">
                      Save Recording
                    </button>
                    <button onClick={cancelRecordingCreate} className="bg-white text-slate-600 px-5 py-2 rounded-xl text-xs font-bold border border-slate-200 hover:bg-slate-50 transition-all">
                      Cancel
                    </button>
                  </div>
                  <div className="text-xs font-semibold text-slate-500 md:col-span-2">
                    Selected file: {selectedRecordingFile?.name || 'No file selected'}
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recordings.map((call) => (
                  <div key={call.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600 group-hover:bg-[#1F3A8A] group-hover:text-white transition-all shadow-sm">
                        <Play size={20} fill="currentColor" />
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{formatDate(call.meetingDate)}</span>
                        <div className="flex items-center gap-1 mt-1 text-slate-500">
                          <Clock size={10} />
                          <span className="text-[10px] font-bold">Captured</span>
                        </div>
                      </div>
                    </div>
                    <h4 className="text-sm font-bold text-slate-800 mb-1 group-hover:text-indigo-600 transition-colors">{call.title}</h4>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">{call.summary || 'No summary available yet.'}</p>
                    <div className="flex justify-between items-center pt-4 border-t border-slate-50">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <Users size={12} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">{call.participantsCount} Attendee(s)</span>
                      </div>
                      <div className="flex gap-3 items-center">
                        <button onClick={() => downloadProtectedFile(`/recordings/${call.id}/download`, call.title, true)} className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest hover:underline">
                          Open
                        </button>
                        <button onClick={() => downloadProtectedFile(`/recordings/${call.id}/download`, call.title)} className="text-[10px] font-bold text-slate-500 uppercase tracking-widest hover:underline">
                          Download
                        </button>
                        <button onClick={() => deleteRecording(call.id)} className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:underline">Delete</button>
                      </div>
                    </div>
                    <div className="mt-3 text-[11px] text-slate-500">
                      {call.attendees || 'Attendees not listed'}
                    </div>
                  </div>
                ))}
                {recordings.length === 0 && <p className="text-sm text-slate-400 col-span-full">No call recordings added for this project yet.</p>}
              </div>
            </div>
          )}

          {activeTab === 'notebook' && (
            <div className="flex flex-col h-[600px] animate-in fade-in duration-500">
              <div className="flex gap-8 h-full">
                {/* Sidebar List - 3D Tactile Grid Shape */}
                <div className="w-1/3 border-r border-slate-100 pr-6 overflow-y-auto custom-scrollbar flex flex-col gap-4">
                  <button onClick={createNote} className="w-full flex items-center justify-center gap-2 p-3.5 bg-indigo-600 text-white rounded-2xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 border-b-4 border-indigo-800 active:border-b-0 active:translate-y-1">
                    <Plus size={16} /> New Project Note
                  </button>
                  
                  <div className="space-y-4 py-2">
                    {notes.map((note) => (
                      <div 
                        key={note.id}
                        onClick={() => {
                          setSelectedNoteId(note.id);
                          setNoteDraft({ title: note.title, content: note.content });
                        }}
                        className={`
                          group relative p-4 rounded-2xl cursor-pointer transition-all duration-300
                          bg-white border border-slate-200
                          shadow-[0_4px_0_0_rgba(226,232,240,1)] hover:shadow-[0_6px_0_0_rgba(226,232,240,1)]
                          active:shadow-none active:translate-y-1
                          ${selectedNoteId === note.id ? 'border-indigo-400 shadow-[0_4px_0_0_rgba(99,102,241,0.2)]' : 'hover:border-slate-300'}
                        `}
                      >
                        <div className="flex justify-between items-start mb-2">
                          <h4 className={`text-xs font-bold ${selectedNoteId === note.id ? 'text-indigo-700' : 'text-slate-700'} group-hover:text-indigo-600 truncate transition-colors`}>
                            {note.title}
                          </h4>
                          {selectedNoteId === note.id && <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                          {note.content || 'Empty note'}
                        </p>
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-50">
                          <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">{formatDate(note.createdAt)}</span>
                          <ChevronRight size={10} className="text-slate-300 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                        </div>
                      </div>
                    ))}
                    {notes.length === 0 && <p className="text-sm text-slate-400">No notes created for this project yet.</p>}
                  </div>
                </div>

                {/* Editor Area */}
                <div className="flex-1 flex flex-col bg-slate-50/30 rounded-[32px] p-8 border border-slate-100 shadow-inner">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100 text-indigo-600">
                        <NotebookPen size={22} />
                      </div>
                      <div>
                        <input value={noteDraft.title} onChange={(e) => setNoteDraft(prev => ({ ...prev, title: e.target.value }))} className="text-lg font-extrabold text-slate-900 bg-transparent outline-none w-full" placeholder="Note title" />
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{selectedNote ? `Created ${new Date(selectedNote.createdAt).toLocaleString()}` : 'Create a note to start editing'}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                       <button onClick={deleteNote} className="p-2.5 bg-white text-slate-400 hover:text-red-500 border border-slate-100 rounded-xl transition-all shadow-sm"><Trash2 size={18} /></button>
                       <button className="p-2.5 bg-white text-slate-400 hover:text-indigo-600 border border-slate-100 rounded-xl transition-all shadow-sm"><StickyNote size={18} /></button>
                    </div>
                  </div>
                  
                  <div className="relative flex-1 group">
                    <textarea 
                      className="w-full h-full bg-white rounded-[24px] border border-slate-100 p-8 text-sm text-slate-700 leading-relaxed outline-none focus:ring-4 focus:ring-indigo-50 transition-all placeholder:text-slate-300 shadow-sm resize-none"
                      placeholder="Start typing your project notes here..."
                      value={noteDraft.content}
                      onChange={(e) => setNoteDraft(prev => ({ ...prev, content: e.target.value }))}
                    />
                    <div className="absolute bottom-6 right-8 flex items-center gap-2">
                       <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 border border-slate-100 rounded-full">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Live Cloud Sync</span>
                       </div>
                    </div>
                  </div>
                  
                  <div className="mt-6 flex justify-end gap-3">
                    <button className="px-6 py-3 bg-white text-slate-600 border border-slate-200 rounded-2xl text-xs font-bold hover:bg-slate-50 transition-all shadow-sm">
                      Export Markdown
                    </button>
                    <button onClick={saveNote} className="px-8 py-3 bg-[#1F3A8A] text-white rounded-2xl text-xs font-bold hover:bg-indigo-900 transition-all shadow-xl shadow-indigo-100 border-b-4 border-indigo-950">
                      Commit Final Draft
                    </button>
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
