"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/contexts/AppContext';
import { api } from '@/lib/api';
import styles from './Login.module.css';

type Mode = 'signin' | 'signup';
type Role = 'patient' | 'hospital';

export default function LoginPage() {
  const { login } = useApp();
  const router    = useRouter();

  const [mode, setMode] = useState<Mode>('signin');

  // Sign-in fields
  const [siEmail, setSiEmail]     = useState('');
  const [siPassword, setSiPassword] = useState('');

  // Sign-up fields
  const [suName, setSuName]       = useState('');
  const [suEmail, setSuEmail]     = useState('');
  const [suPassword, setSuPassword] = useState('');
  const [suConfirm, setSuConfirm] = useState('');
  const [suRole, setSuRole]       = useState<Role>('patient');

  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');

  // ---- Sign In ----
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const user = await api.login({ email: siEmail, password: siPassword });
      login(user);
      router.push(user.role === 'hospital' ? '/dashboard' : '/search');
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally { setLoading(false); }
  };

  // ---- Sign Up ----
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (suPassword !== suConfirm) { setError('Passwords do not match.'); return; }
    if (suPassword.length < 6)    { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const user = await api.register({ name: suName, email: suEmail, password: suPassword, role: suRole });
      login(user);
      router.push(user.role === 'hospital' ? '/dashboard' : '/search');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  };

  const fillDemo = (role: Role) => {
    if (role === 'patient') { setSiEmail('priya@example.com'); setSiPassword('password'); }
    else                    { setSiEmail('admin@kemhospital.com'); setSiPassword('password'); }
  };

  const switchMode = (m: Mode) => { setMode(m); setError(''); };

  return (
    <div className={styles.pageWrapper}>
      <div className={styles.card}>
        {/* Branding */}
        <div className={styles.logoMark}>
          <div className={styles.logoIcon}>⚕️</div>
          <div className={styles.logoText}>
            <h1>MediRoute AI</h1>
            <p>Intelligent Health Platform</p>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className={styles.modeTabs}>
          <button
            className={`${styles.modeTab} ${mode === 'signin' ? styles.active : ''}`}
            onClick={() => switchMode('signin')}
          >
            Sign In
          </button>
          <button
            className={`${styles.modeTab} ${mode === 'signup' ? styles.active : ''}`}
            onClick={() => switchMode('signup')}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className={styles.error}>
            <span>⚠️</span> {error}
          </div>
        )}

        {/* =================== SIGN IN =================== */}
        {mode === 'signin' && (
          <>
            <h2 className={styles.formTitle}>Welcome back</h2>
            <p className={styles.formSubtitle}>Sign in to access your dashboard</p>

            <form onSubmit={handleSignIn}>
              <div className={styles.field}>
                <label htmlFor="si-email">Email address</label>
                <input id="si-email" type="email" className={styles.input}
                  placeholder="you@example.com"
                  value={siEmail} onChange={e => setSiEmail(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label htmlFor="si-password">Password</label>
                <input id="si-password" type="password" className={styles.input}
                  placeholder="••••••••"
                  value={siPassword} onChange={e => setSiPassword(e.target.value)} required />
              </div>
              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Signing in…' : 'Sign In →'}
              </button>
            </form>

            <div className={styles.divider}>
              <div className={styles.dividerLine} />
              <span className={styles.dividerText}>Quick Demo Access</span>
              <div className={styles.dividerLine} />
            </div>

            <div className={styles.demoGrid}>
              <button type="button" className={styles.demoBtn} onClick={() => fillDemo('patient')}>
                👤 Patient Demo
              </button>
              <button type="button" className={styles.demoBtn} onClick={() => fillDemo('hospital')}>
                🏥 Hospital Demo
              </button>
            </div>
          </>
        )}

        {/* =================== SIGN UP =================== */}
        {mode === 'signup' && (
          <>
            <h2 className={styles.formTitle}>Create an account</h2>
            <p className={styles.formSubtitle}>Choose your role below</p>

            {/* Role Picker */}
            <div className={styles.rolePicker}>
              <button
                type="button"
                className={`${styles.roleCard} ${suRole === 'patient' ? styles.selected : ''}`}
                onClick={() => setSuRole('patient')}
              >
                <span className={styles.roleIcon}>👤</span>
                <span className={styles.roleLabel}>Patient</span>
                <span className={styles.roleDesc}>Search hospitals & book appointments</span>
              </button>
              <button
                type="button"
                className={`${styles.roleCard} ${suRole === 'hospital' ? styles.selected : ''}`}
                onClick={() => setSuRole('hospital')}
              >
                <span className={styles.roleIcon}>🏥</span>
                <span className={styles.roleLabel}>Hospital Admin</span>
                <span className={styles.roleDesc}>Manage beds & appointments</span>
              </button>
            </div>

            <form onSubmit={handleSignUp}>
              <div className={styles.field}>
                <label htmlFor="su-name">Full Name</label>
                <input id="su-name" type="text" className={styles.input}
                  placeholder={suRole === 'hospital' ? 'Dr. Jane Smith' : 'Jane Smith'}
                  value={suName} onChange={e => setSuName(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label htmlFor="su-email">Email address</label>
                <input id="su-email" type="email" className={styles.input}
                  placeholder="you@example.com"
                  value={suEmail} onChange={e => setSuEmail(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label htmlFor="su-password">Password</label>
                <input id="su-password" type="password" className={styles.input}
                  placeholder="Min. 6 characters"
                  value={suPassword} onChange={e => setSuPassword(e.target.value)} required />
              </div>
              <div className={styles.field}>
                <label htmlFor="su-confirm">Confirm Password</label>
                <input id="su-confirm" type="password" className={styles.input}
                  placeholder="Re-enter your password"
                  value={suConfirm} onChange={e => setSuConfirm(e.target.value)} required />
              </div>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Creating account…' : `Create ${suRole === 'hospital' ? 'Hospital Admin' : 'Patient'} Account →`}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
