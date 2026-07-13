import React, { useMemo, useState } from 'react';
import { BadgeCheck, BriefcaseBusiness, Eye, EyeOff, Gauge, IdCard, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import { apiRequest, setAuthToken } from '../services/executeApi';

interface AuthUser {
  id: string;
  fullName: string;
  role: string;
  employeeId?: string;
  accountStatus?: string;
  emailMasked: string;
}

interface LoginGateProps {
  onAuthenticated: (user: AuthUser) => void;
}

type Mode = 'login' | 'register' | 'forgot';

const passwordRules = [
  { label: 'Minimum 12 characters', test: (value: string) => value.length >= 12 },
  { label: 'One uppercase letter', test: (value: string) => /[A-Z]/.test(value) },
  { label: 'One lowercase letter', test: (value: string) => /[a-z]/.test(value) },
  { label: 'One number', test: (value: string) => /\d/.test(value) },
  { label: 'One special character', test: (value: string) => /[^A-Za-z0-9]/.test(value) },
];

const inputClass = 'w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition-all focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-50';

export const LoginGate: React.FC<LoginGateProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<Mode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({
    identifier: '',
    firstName: '',
    lastName: '',
    employeeId: '',
    department: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    designation: '',
    role: 'Employee',
    rememberMe: false,
    acceptedPolicies: false,
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordStatus = useMemo(
    () => passwordRules.map((rule) => ({ ...rule, met: rule.test(form.password) })),
    [form.password]
  );

  const handleChange = (field: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  const validateClient = () => {
    if (mode === 'login') {
      if (!form.identifier.trim() || !form.password) {
        return 'Email or employee ID and password are required';
      }
    }

    if (mode === 'register') {
      if (!form.firstName.trim() || !form.lastName.trim() || !form.employeeId.trim() || !form.department.trim() || !form.email.trim() || !form.phone.trim() || !form.designation.trim() || !form.password || !form.confirmPassword) {
        return 'Complete all required registration fields';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        return 'Enter a valid company email address';
      }
      if (form.password !== form.confirmPassword) {
        return 'Passwords do not match';
      }
      if (passwordStatus.some((rule) => !rule.met)) {
        return 'Password does not meet the security requirements';
      }
      if (!form.acceptedPolicies) {
        return 'Accept office policies to continue';
      }
    }

    if (mode === 'forgot' && !form.identifier.trim()) {
      return 'Email or employee ID is required';
    }

    return '';
  };

  const submit = async () => {
    const validationError = validateClient();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError('');
    setNotice('');

    try {
      if (mode === 'forgot') {
        const response = await apiRequest<{ message: string }>('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ identifier: form.identifier.trim() }),
        });
        setNotice(response.message);
        return;
      }

      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { identifier: form.identifier.trim(), password: form.password, rememberMe: form.rememberMe }
          : {
              firstName: form.firstName.trim(),
              lastName: form.lastName.trim(),
              employeeId: form.employeeId.trim(),
              department: form.department.trim(),
              email: form.email.trim(),
              password: form.password,
              confirmPassword: form.confirmPassword,
              phone: form.phone.trim(),
              designation: form.designation.trim(),
              role: form.role,
              acceptedPolicies: form.acceptedPolicies,
            };

      const response = await apiRequest<{ token?: string; user: AuthUser; message?: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (!response.token) {
        setNotice(response.message || 'Registration submitted. Wait for admin activation before login.');
        setMode('login');
        return;
      }

      setAuthToken(response.token);
      onAuthenticated(response.user);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderPasswordField = (label: string, value: string, field: 'password' | 'confirmPassword', visible: boolean, onToggle: () => void) => (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
        <LockKeyhole size={14} />
        {label}
      </span>
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => handleChange(field, e.target.value)}
          className={`${inputClass} pr-12`}
          placeholder="Enter password"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </label>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl shadow-slate-200/60">
        <div className="bg-[#1F3A8A] px-8 py-8 text-white">
          <div className="flex items-center gap-4">
            <div className="rounded-lg border border-white/10 bg-white/10 p-3">
              <Gauge size={28} />
            </div>
            <div>
              <p className="text-2xl font-black tracking-tight">PM COCKPIT</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/60">
                {mode === 'register' ? 'Create Employee Account' : mode === 'forgot' ? 'Password Recovery' : 'Employee Login'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {mode === 'register' ? 'Create Employee Account' : mode === 'forgot' ? 'Forgot Password' : 'Employee Login'}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              {mode === 'register'
                ? 'Registration is restricted to office employees and requires approval.'
                : mode === 'forgot'
                  ? 'Enter your company email or employee ID to start recovery.'
                  : 'Welcome back. Sign in with your company email or employee ID.'}
            </p>
          </div>

          {mode === 'login' && (
            <div className="space-y-5">
              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                  <Mail size={14} />
                  Email / Employee ID
                </span>
                <input
                  value={form.identifier}
                  onChange={(e) => handleChange('identifier', e.target.value)}
                  className={inputClass}
                  placeholder="name@company.com or EMP-001"
                />
              </label>
              {renderPasswordField('Password', form.password, 'password', showPassword, () => setShowPassword((prev) => !prev))}
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={form.rememberMe}
                  onChange={(e) => handleChange('rememberMe', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-500"
                />
                Remember Me
              </label>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    <UserRound size={14} />
                    First Name
                  </span>
                  <input value={form.firstName} onChange={(e) => handleChange('firstName', e.target.value)} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    <UserRound size={14} />
                    Last Name
                  </span>
                  <input value={form.lastName} onChange={(e) => handleChange('lastName', e.target.value)} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    <IdCard size={14} />
                    Employee ID
                  </span>
                  <input value={form.employeeId} onChange={(e) => handleChange('employeeId', e.target.value)} className={inputClass} placeholder="EMP-001" />
                </label>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    <BriefcaseBusiness size={14} />
                    Department
                  </span>
                  <input value={form.department} onChange={(e) => handleChange('department', e.target.value)} className={inputClass} placeholder="Engineering" />
                </label>
              </div>

              <label className="block">
                <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                  <Mail size={14} />
                  Company Email
                </span>
                <input type="email" value={form.email} onChange={(e) => handleChange('email', e.target.value)} className={inputClass} placeholder="name@company.com" />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {renderPasswordField('Password', form.password, 'password', showPassword, () => setShowPassword((prev) => !prev))}
                {renderPasswordField('Confirm Password', form.confirmPassword, 'confirmPassword', showConfirmPassword, () => setShowConfirmPassword((prev) => !prev))}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="grid gap-2 text-sm md:grid-cols-2">
                  {passwordStatus.map((rule) => (
                    <div key={rule.label} className={`flex items-center gap-2 font-semibold ${rule.met ? 'text-emerald-700' : 'text-slate-500'}`}>
                      <BadgeCheck size={16} />
                      {rule.label}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    <Phone size={14} />
                    Phone
                  </span>
                  <input value={form.phone} onChange={(e) => handleChange('phone', e.target.value)} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">Designation</span>
                  <input value={form.designation} onChange={(e) => handleChange('designation', e.target.value)} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">Role</span>
                  <select value={form.role} onChange={(e) => handleChange('role', e.target.value)} className={inputClass}>
                    <option>Employee</option>
                    <option>Manager</option>
                    <option>HR</option>
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                <input
                  type="checkbox"
                  checked={form.acceptedPolicies}
                  onChange={(e) => handleChange('acceptedPolicies', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-500"
                />
                Accept Office Policies
              </label>
            </div>
          )}

          {mode === 'forgot' && (
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                <Mail size={14} />
                Email / Employee ID
              </span>
              <input value={form.identifier} onChange={(e) => handleChange('identifier', e.target.value)} className={inputClass} placeholder="name@company.com or EMP-001" />
            </label>
          )}

          {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
          {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

          <button
            type="button"
            disabled={isSubmitting}
            onClick={submit}
            className="w-full rounded-lg bg-[#1F3A8A] px-5 py-3 text-sm font-bold text-white transition-all hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? 'Please wait...' : mode === 'register' ? 'Register' : mode === 'forgot' ? 'Send Verification Code' : 'Login'}
          </button>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
            <button type="button" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')} className="font-bold text-indigo-700 hover:text-indigo-900">
              {mode === 'login' ? 'Register' : 'Back to Login'}
            </button>
            {mode === 'login' && (
              <button type="button" onClick={() => switchMode('forgot')} className="font-bold text-indigo-700 hover:text-indigo-900">
                Forgot Password?
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
