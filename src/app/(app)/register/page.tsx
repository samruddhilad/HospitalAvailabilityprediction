"use client";

import { useState } from 'react';
import styles from './Register.module.css';

const STEPS = ['Facility Info', 'Contact & Auth', 'Capacity'];

const STEP_ICONS = ['🏥', '🔐', '🛏️'];

interface FormData {
  name: string; type: string; location: string; specialties: string;
  adminName: string; email: string; password: string;
  icuTotal: string; generalTotal: string;
}

const INITIAL: FormData = {
  name: '', type: 'General Hospital', location: '', specialties: '',
  adminName: '', email: '', password: '',
  icuTotal: '20', generalTotal: '100',
};

export default function RegisterPage() {
  const [step, setStep]       = useState(0);
  const [form, setForm]       = useState<FormData>(INITIAL);
  const [done, setDone]       = useState(false);
  const [submitting, setSub]  = useState(false);

  const set = (k: keyof FormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  const next = () => setStep(s => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep(s => Math.max(s - 1, 0));

  const handleSubmit = async () => {
    setSub(true);
    // Simulate API call — in production, POST to /api/hospitals/register
    await new Promise(r => setTimeout(r, 1800));
    setSub(false);
    setDone(true);
  };

  if (done) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <div className={styles.successPage}>
            <div className={styles.successCircle}>✓</div>
            <h2 className={styles.successTitle}>Application Received!</h2>
            <p className={styles.successText}>
              Your registration for <strong>{form.name}</strong> has been submitted.
              Our team will review and activate your account within 24-48 hours.
            </p>
            <button className={styles.startOverBtn} onClick={() => { setDone(false); setStep(0); setForm(INITIAL); }}>
              Register another facility
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroLabel}>🏥 Hospital Onboarding</div>
        <h1 className={styles.heroTitle}>Register Your Facility</h1>
        <p className={styles.heroSubtitle}>Join the MediRoute network in 3 quick steps.</p>
      </div>

      <div className={styles.card}>
        {/* Progress */}
        <div className={styles.progress}>
          {STEPS.map((label, i) => (
            <div key={i} className={`${styles.progressStep} ${i < step ? styles.done : ''} ${i === step ? styles.active : ''}`}>
              <div className={styles.stepDot}>{i < step ? '✓' : STEP_ICONS[i]}</div>
              <span className={styles.stepLabel}>{label}</span>
            </div>
          ))}
        </div>

        {/* Step 0 — Facility Info */}
        {step === 0 && (
          <div className={styles.formBody}>
            <div className={styles.field}>
              <label>Facility Name *</label>
              <input className={styles.input} placeholder="e.g. City General Hospital"
                value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Facility Type</label>
              <select className={styles.select} value={form.type} onChange={e => set('type', e.target.value)}>
                <option>General Hospital</option>
                <option>Specialty Clinic</option>
                <option>Urgent Care Center</option>
                <option>Trauma Center</option>
                <option>Children's Hospital</option>
              </select>
            </div>
            <div className={styles.field}>
              <label>Address / Location *</label>
              <input className={styles.input} placeholder="Street address, City, ZIP"
                value={form.location} onChange={e => set('location', e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Specialties (comma-separated)</label>
              <input className={styles.input} placeholder="e.g. Cardiology, Oncology, Pediatrics"
                value={form.specialties} onChange={e => set('specialties', e.target.value)} />
            </div>
          </div>
        )}

        {/* Step 1 — Contact & Auth */}
        {step === 1 && (
          <div className={styles.formBody}>
            <div className={styles.field}>
              <label>Admin Full Name *</label>
              <input className={styles.input} placeholder="Dr. Jane Smith"
                value={form.adminName} onChange={e => set('adminName', e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Admin Email *</label>
              <input className={styles.input} type="email" placeholder="admin@yourhospital.com"
                value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div className={styles.field}>
              <label>Password *</label>
              <input className={styles.input} type="password" placeholder="Create a secure password"
                value={form.password} onChange={e => set('password', e.target.value)} />
            </div>
          </div>
        )}

        {/* Step 2 — Capacity */}
        {step === 2 && (
          <div className={styles.formBody}>
            <p style={{ color: 'var(--on_surface_variant)', fontSize: '0.9rem', marginBottom: '24px' }}>
              Set your initial bed capacity. You can update these at any time from the Availability Manager.
            </p>
            <div className={styles.row}>
              <div className={styles.field}>
                <label>ICU Total Beds</label>
                <input className={styles.input} type="number" min="0"
                  value={form.icuTotal} onChange={e => set('icuTotal', e.target.value)} />
              </div>
              <div className={styles.field}>
                <label>General Ward Beds</label>
                <input className={styles.input} type="number" min="0"
                  value={form.generalTotal} onChange={e => set('generalTotal', e.target.value)} />
              </div>
            </div>
          </div>
        )}

        {/* Footer Buttons */}
        <div className={styles.formFooter}>
          {step > 0 && (
            <button className={styles.btnBack} onClick={back}>← Back</button>
          )}
          {step < STEPS.length - 1 ? (
            <button className={styles.btnNext}
              disabled={step === 0 && (!form.name || !form.location)}
              onClick={next}>
              Continue →
            </button>
          ) : (
            <button className={styles.btnNext} onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Submitting…' : '🚀 Submit Registration'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
