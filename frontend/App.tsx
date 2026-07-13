
import React, { useState, useEffect } from 'react';
import {
  Bell, 
  Search, 
  Menu as MenuIcon, 
  X,
  Gauge,
  Settings,
  Maximize,
  Minimize,
  Calculator,
  UserRound,
  Send,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { AppNavigationIntent, MainMenu } from './types';
import { MENU_ICONS } from './constants';

// Modular Components
import { ControlModule } from './components/ControlModule';
import { DefineModule } from './components/DefineModule';
import { PlanModule } from './components/PlanModule';
import { ExecuteModule } from './components/ExecuteModule';
import { ConfigModule } from './components/ConfigModule';
import { AdminModule } from './components/AdminModule';
import { AIPolicies } from './components/AIPolicies';
import { LoginGate } from './components/LoginGate';
import { apiRequest, clearAuthToken, getAuthToken } from './services/executeApi';
import { canManageConfiguration, canManageUsers } from './utils/permissions';

interface AuthUser {
  id: string;
  fullName: string;
  role: string;
  emailMasked: string;
  firstName?: string;
  lastName?: string;
  employeeId?: string;
  department?: string;
  phone?: string;
}

type ThemeMode = 'system' | 'light' | 'dark';

const App: React.FC = () => {
  const [activeMenu, setActiveMenu] = useState<MainMenu>('Control');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => (localStorage.getItem('pm-theme-mode') as ThemeMode) || 'system');
  const [uiScale, setUiScale] = useState(() => Number(localStorage.getItem('pm-ui-scale') || 100));
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [profileDraft, setProfileDraft] = useState({ firstName: '', lastName: '', department: '', phone: '' });
  const [profileMessage, setProfileMessage] = useState('');
  const [calcExpression, setCalcExpression] = useState('');
  const [navigationIntent, setNavigationIntent] = useState<AppNavigationIntent>({
    id: Date.now(),
    menu: 'Control',
    controlTab: 'dashboard',
  });

  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const activeTheme = themeMode === 'system' ? (prefersDark ? 'dark' : 'light') : themeMode;
    document.documentElement.classList.toggle('pm-dark', activeTheme === 'dark');
    localStorage.setItem('pm-theme-mode', themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem('pm-ui-scale', String(uiScale));
  }, [uiScale]);

  // Sync fullscreen state with document events (e.g., if user hits Esc)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  useEffect(() => {
    const bootstrapSession = async () => {
      const token = getAuthToken();
      if (!token) {
        setAuthReady(true);
        return;
      }

      try {
        const user = await apiRequest<AuthUser>('/auth/me');
        setAuthUser(user);
      } catch (error) {
        clearAuthToken();
        setAuthUser(null);
      } finally {
        setAuthReady(true);
      }
    };

    bootstrapSession().catch(() => {
      clearAuthToken();
      setAuthReady(true);
    });
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((e) => {
        console.error(`Error attempting to enable full-screen mode: ${e.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const navigateWithinApp = (intent: Omit<AppNavigationIntent, 'id'>) => {
    const nextIntent: AppNavigationIntent = {
      id: Date.now(),
      ...intent,
    };

    setActiveMenu(intent.menu);
    setNavigationIntent(nextIntent);
  };

  const openProfile = async () => {
    setProfileMessage('');
    try {
      const data = await apiRequest<{ user: AuthUser }>('/auth/profile');
      setAuthUser(data.user);
      setProfileDraft({
        firstName: data.user.firstName || '',
        lastName: data.user.lastName || '',
        department: data.user.department || '',
        phone: data.user.phone || '',
      });
    } catch {
      setProfileDraft({
        firstName: authUser?.firstName || '',
        lastName: authUser?.lastName || '',
        department: authUser?.department || '',
        phone: authUser?.phone || '',
      });
    }
    setShowProfile(true);
  };

  const submitProfileRequest = async () => {
    await apiRequest('/auth/profile-change-requests', {
      method: 'POST',
      body: JSON.stringify(profileDraft),
    });
    setProfileMessage('Profile change request sent to Admin for approval.');
  };

  const calculateValue = () => {
    if (!/^[0-9+\-*/().\s]+$/.test(calcExpression)) return 'Invalid';
    try {
      return String(Function(`"use strict"; return (${calcExpression})`)());
    } catch {
      return 'Invalid';
    }
  };

  const renderModule = () => {
    switch (activeMenu) {
      case 'Control': return <ControlModule navigationIntent={navigationIntent} onNavigate={navigateWithinApp} />;
      case 'Define': return <DefineModule navigationIntent={navigationIntent} />;
      case 'Plan': return <PlanModule />;
      case 'Execute': return <ExecuteModule navigationIntent={navigationIntent} />;
      case 'Administration': return canManageUsers(authUser) ? <AdminModule /> : <ControlModule navigationIntent={navigationIntent} onNavigate={navigateWithinApp} />;
      case 'Configuration': return <ConfigModule />;
      case 'AI Policies': return <AIPolicies />;
      default: return <ControlModule navigationIntent={navigationIntent} onNavigate={navigateWithinApp} />;
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-500">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 shadow-sm">Loading workspace...</div>
      </div>
    );
  }

  if (!authUser) {
    return <LoginGate onAuthenticated={setAuthUser} />;
  }

  return (
    <div
      className={`min-h-screen flex selection:bg-indigo-100 ${themeMode === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}
      style={{ fontSize: `${uiScale}%` }}
    >
      {/* Sidebar - Solid Indigo Blue per UX principles */}
      <aside className={`bg-[#1F3A8A] text-white/70 w-72 fixed lg:static inset-y-0 left-0 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'} transition-transform duration-300 z-30 flex flex-col shadow-2xl`}>
        {/* Branding Section */}
        <div className="p-8 flex items-start gap-4 mb-4">
          <div className="bg-white/10 p-2.5 rounded-2xl backdrop-blur-sm border border-white/10 shadow-inner group transition-all hover:bg-white/20">
            <Gauge className="text-white" size={28} />
          </div>
          <div className="flex flex-col">
            <span className="text-2xl font-black text-white tracking-tighter leading-none">PM COCKPIT</span>
            <div className="mt-2 flex flex-col">
              <span className="text-[9px] font-bold text-white/40 uppercase tracking-[0.1em] leading-tight">Project Management System</span>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 space-y-2">
          <div className="px-4 mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Operations Console</span>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="hidden lg:inline-flex rounded-lg p-1.5 text-white/40 transition-all hover:bg-white/10 hover:text-white"
              title="Hide Operations Console"
            >
              <PanelLeftClose size={16} />
            </button>
          </div>
          {(Object.keys(MENU_ICONS) as MainMenu[])
            .filter((menuKey) => {
              if (menuKey === 'Administration') return canManageUsers(authUser);
              if (menuKey === 'Configuration') return canManageConfiguration(authUser);
              return true;
            })
            .map((menuKey) => {
            const isActive = activeMenu === menuKey;
            return (
              <button
                key={menuKey}
                onClick={() => navigateWithinApp({
                  menu: menuKey,
                  controlTab: menuKey === 'Control' ? 'dashboard' : undefined,
                })}
                className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl text-[13px] font-bold transition-all group relative ${
                  isActive 
                    ? 'bg-white/10 text-white shadow-lg border border-white/10' 
                    : 'hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className={`${isActive ? 'text-white' : 'text-white/40 group-hover:text-white/70'}`}>
                  {MENU_ICONS[menuKey]}
                </span>
                <span className="flex-1 text-left">{menuKey}</span>
                {isActive && (
                  <div className="w-1.5 h-1.5 rounded-full bg-teal-400 shadow-[0_0_10px_rgba(45,212,191,0.5)]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-6 border-t border-white/5 bg-black/10">
          <button
            type="button"
            onClick={openProfile}
            className="flex w-full items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/5 text-left transition-all hover:bg-white/10"
          >
            <div className="w-10 h-10 rounded-full bg-indigo-900 border border-white/10 flex items-center justify-center text-white font-bold text-sm shadow-sm">
              {(authUser.fullName || 'U').split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-white truncate">{authUser.fullName}</p>
              <p className="text-[10px] text-white/40 truncate font-semibold uppercase tracking-wider">{authUser.role}</p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden bg-[#F8FAFC]">
        {/* Header - Minimalist & Clean */}
        <header className="bg-white/80 backdrop-blur-md h-20 border-b border-slate-200 flex items-center justify-between px-10 sticky top-0 z-20 shadow-sm">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden p-2.5 hover:bg-slate-100 rounded-xl text-slate-600 transition-colors">
              {isSidebarOpen ? <X size={22} /> : <MenuIcon size={22} />}
            </button>
            {!isSidebarOpen && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="hidden lg:inline-flex p-2.5 hover:bg-slate-100 rounded-xl text-slate-600 transition-colors"
                title="Show Operations Console"
              >
                <PanelLeftOpen size={22} />
              </button>
            )}
            <div className="relative group hidden xl:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <input 
                type="text" 
                placeholder="Search Cockpit Resources..." 
                className="pl-12 pr-6 py-2.5 bg-slate-50 border border-slate-100 rounded-2xl text-sm w-96 focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all outline-none placeholder:text-slate-300 font-medium"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden lg:flex flex-col items-end border-r border-slate-200 pr-6">
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">System Status</span>
               <span className="text-sm font-bold text-[#1F3A8A] flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                 ALL SYSTEMS GO
               </span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={openProfile} className="hidden xl:flex flex-col items-end text-right">
                <span className="text-xs font-bold text-slate-700">{authUser.fullName}</span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{authUser.emailMasked}</span>
              </button>
              <button 
                onClick={toggleFullScreen}
                title={isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}
                className="p-2.5 text-slate-400 hover:text-[#1F3A8A] hover:bg-slate-50 rounded-xl transition-all"
              >
                {isFullscreen ? <Minimize size={22} /> : <Maximize size={22} />}
              </button>
              <button
                onClick={() => setShowCalculator((prev) => !prev)}
                className="p-2.5 text-slate-400 hover:text-[#1F3A8A] hover:bg-slate-50 rounded-xl transition-all"
                title="Calculator"
              >
                <Calculator size={22} />
              </button>
              <button onClick={() => setShowNotifications((prev) => !prev)} className="relative p-2.5 text-slate-400 hover:text-[#1F3A8A] hover:bg-slate-50 rounded-xl transition-all">
                <Bell size={22} />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
              </button>
              <button onClick={() => setShowSettings((prev) => !prev)} className="p-2.5 text-slate-400 hover:text-[#1F3A8A] hover:bg-slate-50 rounded-xl transition-all">
                <Settings size={22} />
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAuthToken();
                  setAuthUser(null);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-600 transition-all hover:bg-slate-50"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Modular Content */}
        <div className="flex-1 overflow-y-auto p-10">
          {renderModule()}
        </div>
      </main>

      {showNotifications && (
        <div className="fixed right-28 top-20 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
          <h3 className="text-sm font-bold text-slate-900">Notifications</h3>
          <div className="mt-3 space-y-2 text-xs text-slate-600">
            <div className="rounded-xl bg-indigo-50 p-3 font-semibold text-indigo-800">Pending approvals and blockers will appear here.</div>
            <div className="rounded-xl bg-slate-50 p-3">System status is healthy.</div>
          </div>
        </div>
      )}

      {showSettings && (
        <div className="fixed right-16 top-20 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
          <h3 className="text-sm font-bold text-slate-900">Settings</h3>
          <label className="mt-4 block text-xs font-bold uppercase tracking-widest text-slate-500">Theme</label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
              <button key={mode} onClick={() => setThemeMode(mode)} className={`rounded-xl border px-3 py-2 text-xs font-bold capitalize ${themeMode === mode ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 text-slate-600'}`}>
                {mode}
              </button>
            ))}
          </div>
          <label className="mt-4 block text-xs font-bold uppercase tracking-widest text-slate-500">Text and UI scale</label>
          <input type="range" min="85" max="115" value={uiScale} onChange={(event) => setUiScale(Number(event.target.value))} className="mt-3 w-full" />
          <p className="mt-1 text-xs font-semibold text-slate-500">{uiScale}%</p>
        </div>
      )}

      {showCalculator && (
        <div className="fixed right-40 top-20 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
          <h3 className="text-sm font-bold text-slate-900">Calculator</h3>
          <input value={calcExpression} onChange={(event) => setCalcExpression(event.target.value)} placeholder="1200*18/100" className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none" />
          <div className="mt-3 rounded-xl bg-slate-900 px-3 py-2 text-sm font-bold text-white">{calcExpression ? calculateValue() : '0'}</div>
        </div>
      )}

      {showProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 p-6">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><UserRound size={20} /> Profile</h2>
                <p className="mt-1 text-sm text-slate-500">{authUser.fullName} · {authUser.emailMasked}</p>
              </div>
              <button onClick={() => setShowProfile(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
              <input value={profileDraft.firstName} onChange={(event) => setProfileDraft((prev) => ({ ...prev, firstName: event.target.value }))} placeholder="First name" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none" />
              <input value={profileDraft.lastName} onChange={(event) => setProfileDraft((prev) => ({ ...prev, lastName: event.target.value }))} placeholder="Last name" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none" />
              <input value={profileDraft.department} onChange={(event) => setProfileDraft((prev) => ({ ...prev, department: event.target.value }))} placeholder="Department" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none" />
              <input value={profileDraft.phone} onChange={(event) => setProfileDraft((prev) => ({ ...prev, phone: event.target.value }))} placeholder="Phone" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none" />
            </div>
            <p className="mt-3 text-xs text-slate-500">Changes are sent to Admin and apply only after approval.</p>
            {profileMessage && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{profileMessage}</p>}
            <div className="mt-5 flex justify-end">
              <button onClick={submitProfileRequest} className="inline-flex items-center gap-2 rounded-xl bg-[#1F3A8A] px-4 py-2 text-xs font-bold uppercase tracking-widest text-white">
                <Send size={14} /> Request Admin Approval
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
