"use client";

import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { api } from '@/lib/api';
import styles from './Prediction.module.css';

interface AIResult {
  id: string;
  name: string;
  location: string;
  distanceKm: number;
  aiScore: number;
  recommendation: string;
  availableBeds: number;
  totalBeds: number;
  availableIcuBeds: number;
  totalIcuBeds: number;
  availableDoctors: number;
  specialization: string;
  emergencyReady: boolean;
  scoreBreakdown: {
    distance: number;
    bedAvailability: number;
    icuAvailability: number;
    emergency: number;
    specialization: number;
  };
}

function ScoreBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ marginBottom: '0.6rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: 'var(--on-surface-variant)', marginBottom: '0.3rem' }}>
        <span>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>{value.toFixed(1)}</span>
      </div>
      <div style={{ height: 7, borderRadius: 99, background: 'var(--surface-container-high)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.9s cubic-bezier(0.16,1,0.3,1)' }} />
      </div>
    </div>
  );
}

export default function PredictionModule() {
  const { hospitals } = useApp();
  const [symptoms, setSymptoms] = useState('');
  const [triageResult, setTriageResult] = useState<{ level: string; message: string; action: string } | null>(null);
  const [triageLoading, setTriageLoading] = useState(false);

  // AI Recommender state
  const [aiResults, setAiResults] = useState<AIResult[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSpec, setAiSpec] = useState('');
  const [aiRan, setAiRan] = useState(false);

  // Static prediction (availability analysis of registered hospitals)
  const predictions = useMemo(() => {
    return hospitals.map(h => {
      const bedPct  = h.totalBeds > 0 ? (h.availableBeds / h.totalBeds) * 100 : 0;
      const icuPct  = h.totalIcuBeds > 0 ? (h.availableIcuBeds / h.totalIcuBeds) * 100 : 0;
      const score   = Math.min(100, Math.round((bedPct * 0.55) + (icuPct * 0.3) + (h.availableDoctors > 10 ? 15 : h.availableDoctors > 5 ? 8 : 3)));
      return { ...h, predictionScore: score };
    }).sort((a, b) => b.predictionScore - a.predictionScore);
  }, [hospitals]);

  const recommended = predictions[0];

  // ── Triage ──────────────────────────────────────────────────────────────────
  const runTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptoms.trim()) return;
    setTriageLoading(true);
    try {
      const res = await api.predictTriage(symptoms);
      setTriageResult(res);
    } catch {
      setTriageResult({ level: 'Error', message: 'Backend unavailable. Make sure the server is running.', action: 'Check backend' });
    } finally {
      setTriageLoading(false);
    }
  };

  const triageColor: Record<string, string> = {
    Red: '#ef4444', Yellow: '#f59e0b', Green: '#22c55e', Error: '#6b7280',
  };

  // ── AI Model Recommend ───────────────────────────────────────────────────────
  const runAiRecommend = () => {
    if (!navigator.geolocation) {
      setAiError('Geolocation not supported.'); return;
    }
    setAiLoading(true); setAiError(''); setAiResults([]); setAiRan(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const results = await api.recommendHospitals(pos.coords.latitude, pos.coords.longitude, aiSpec, 8);
          setAiResults(results);
        } catch (err: any) {
          setAiError(err.message || 'AI recommendation failed. Is the backend running?');
        } finally {
          setAiLoading(false);
        }
      },
      (err) => {
        setAiLoading(false);
        setAiError(err.code === 1 ? 'Location permission denied.' : 'Could not get your location.');
      },
      { timeout: 10000 }
    );
  };

  const recColor = (rec: string) =>
    rec === 'Best Match' ? '#22c55e' : rec === 'Good Option' ? '#f59e0b' : '#94a3b8';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Predictive Pulse: AI Engine</h2>
        <p>AI-powered triage, hospital scoring, and intelligent routing — all in one place.</p>
      </div>

      {/* ── AI Triage ── */}
      <div style={{ background: 'var(--surface-container-low)', borderRadius: '2rem', padding: '2.5rem', border: '1px solid var(--outline-variant)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.4rem' }}>🧠 AI Symptom Triage</h3>
        <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', marginBottom: '1.75rem' }}>
          Describe your symptoms and our model will classify the urgency level.
        </p>
        <form onSubmit={runTriage} style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            value={symptoms}
            onChange={e => setSymptoms(e.target.value)}
            placeholder="e.g. chest pain and difficulty breathing..."
            style={{
              flex: 1, minWidth: 220, padding: '1rem 1.5rem',
              background: 'var(--surface-container-lowest)',
              border: '1px solid var(--outline-variant)',
              borderRadius: '1rem', color: 'var(--on-surface)', fontSize: '0.95rem',
            }}
          />
          <button type="submit" disabled={triageLoading} style={{
            padding: '1rem 2rem', background: 'var(--primary)', color: 'var(--on-primary)',
            borderRadius: '1rem', fontWeight: 800, fontSize: '0.9rem',
            boxShadow: '0 8px 20px var(--primary-glow)',
          }}>
            {triageLoading ? '⏳ Analysing...' : '🧠 Analyse Symptoms'}
          </button>
        </form>

        {triageResult && (
          <div style={{
            marginTop: '1.5rem', padding: '1.75rem 2rem', borderRadius: '1.5rem',
            background: `${triageColor[triageResult.level] || '#6b7280'}15`,
            border: `1.5px solid ${triageColor[triageResult.level] || '#6b7280'}50`,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
              <span style={{
                padding: '0.35rem 1rem', borderRadius: 99, fontSize: '0.75rem', fontWeight: 800,
                background: triageColor[triageResult.level] || '#6b7280',
                color: '#fff', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em'
              }}>
                {triageResult.level} Alert
              </span>
              <strong style={{ fontSize: '0.95rem' }}>{triageResult.action}</strong>
            </div>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem', lineHeight: 1.6 }}>{triageResult.message}</p>
          </div>
        )}
      </div>

      {/* ── AI Hospital Recommender ── */}
      <div style={{
        background: 'linear-gradient(135deg, var(--surface-container-low) 0%, rgba(99,102,241,0.06) 100%)',
        borderRadius: '2rem', padding: '2.5rem',
        border: '1px solid rgba(99,102,241,0.25)',
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '2rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.4rem' }}>🤖 AI Hospital Recommender</h3>
            <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem' }}>
              Our AI model scores hospitals on distance, bed & ICU availability, emergency readiness, and specialization.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flexShrink: 0 }}>
            <input
              type="text"
              placeholder="Specialization (optional)"
              value={aiSpec}
              onChange={e => setAiSpec(e.target.value)}
              style={{
                padding: '0.75rem 1.25rem', borderRadius: '1rem',
                border: '1px solid var(--outline-variant)',
                background: 'var(--surface-container-lowest)',
                color: 'var(--on-surface)', fontSize: '0.85rem',
                fontFamily: 'var(--font-mono)', width: 260,
              }}
            />
            <button onClick={runAiRecommend} disabled={aiLoading} style={{
              padding: '1rem 2rem', borderRadius: '1rem', fontWeight: 800, fontSize: '0.9rem',
              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff',
              boxShadow: '0 8px 20px rgba(99,102,241,0.4)',
            }}>
              {aiLoading ? '⏳ Analysing...' : '🤖 Recommend Hospitals'}
            </button>
          </div>
        </div>

        {aiError && (
          <div style={{ background: 'rgba(239,68,68,0.08)', color: 'var(--error)', padding: '1rem 1.5rem', borderRadius: '1rem', fontWeight: 700, fontSize: '0.9rem', marginBottom: '1rem' }}>
            ⚠️ {aiError}
          </div>
        )}

        {aiLoading && (
          <p style={{ fontFamily: 'var(--font-mono)', color: 'var(--on-surface-variant)', fontSize: '0.8rem', fontWeight: 700 }}>
            Getting your location and querying the AI model...
          </p>
        )}

        {aiResults.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {aiResults.map((h, i) => (
              <div key={h.id} style={{
                background: 'var(--surface-container-lowest)',
                borderRadius: '1.5rem',
                border: `1px solid ${i === 0 ? 'rgba(99,102,241,0.5)' : 'var(--outline-variant)'}`,
                padding: '1.5rem',
                boxShadow: i === 0 ? '0 0 0 2px rgba(99,102,241,0.12)' : 'none',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
                  {/* Rank */}
                  <div style={{
                    width: 44, height: 44, borderRadius: '50%', flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: i === 0 ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'var(--surface-container-high)',
                    color: i === 0 ? '#fff' : 'var(--on-surface-variant)',
                    fontWeight: 900, fontSize: '0.85rem', fontFamily: 'var(--font-mono)'
                  }}>#{i + 1}</div>
                  {/* Name + location */}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', letterSpacing: '-0.01em', display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                      {h.name}
                      {i === 0 && <span style={{ fontSize: '0.65rem', fontWeight: 800, background: '#6366f1', color: '#fff', padding: '0.2rem 0.6rem', borderRadius: 99, fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>Top Pick</span>}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginTop: 2 }}>{h.location}</div>
                  </div>
                  {/* Scores */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '1.8rem', fontWeight: 900, fontFamily: 'var(--font-mono)', color: '#6366f1', lineHeight: 1 }}>{h.aiScore}</div>
                      <div style={{ fontSize: '0.6rem', textTransform: 'uppercase', color: 'var(--on-surface-variant)', fontWeight: 700 }}>AI Score</div>
                    </div>
                    <span style={{ padding: '0.35rem 1rem', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800, background: `${recColor(h.recommendation)}20`, color: recColor(h.recommendation), fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
                      {h.recommendation}
                    </span>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 800, color: 'var(--on-surface-variant)' }}>{h.distanceKm} km</div>
                  </div>
                </div>

                {/* Score breakdown */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                  <div>
                    <ScoreBar label="📍 Distance (max 40)" value={h.scoreBreakdown.distance} max={40} color="#6366f1" />
                    <ScoreBar label="🛏️ Bed Availability (max 25)" value={h.scoreBreakdown.bedAvailability} max={25} color="#22c55e" />
                    <ScoreBar label="🏥 ICU Availability (max 20)" value={h.scoreBreakdown.icuAvailability} max={20} color="#06b6d4" />
                    <ScoreBar label="🚨 Emergency Ready (max 10)" value={h.scoreBreakdown.emergency} max={10} color="#f59e0b" />
                    <ScoreBar label="🔬 Specialization Match (max 5)" value={h.scoreBreakdown.specialization} max={5} color="#ec4899" />
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'var(--on-surface-variant)' }}>
                    <div>🛏️ Beds: <strong style={{ color: 'var(--on-surface)' }}>{h.availableBeds}/{h.totalBeds}</strong></div>
                    <div>🏥 ICU: <strong style={{ color: 'var(--on-surface)' }}>{h.availableIcuBeds}/{h.totalIcuBeds}</strong></div>
                    <div>👨‍⚕️ Doctors: <strong style={{ color: 'var(--on-surface)' }}>{h.availableDoctors}</strong></div>
                    <div>🔬 Spec: <strong style={{ color: 'var(--on-surface)' }}>{h.specialization.split(',')[0]}</strong></div>
                    <div>🚨 Emergency: <strong style={{ color: h.emergencyReady ? '#22c55e' : 'var(--error)' }}>{h.emergencyReady ? 'Ready' : 'No'}</strong></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {aiRan && !aiLoading && aiResults.length === 0 && !aiError && (
          <p style={{ color: 'var(--on-surface-variant)', fontStyle: 'italic' }}>No hospitals registered in the system yet. Ask your hospital admin to register.</p>
        )}
      </div>

      {/* ── Static Availability Analysis ── */}
      {recommended && (
        <div className={styles.recommendationCard}>
          <div className={styles.aiBadge}>Availability Analysis</div>
          <h3>Highest Availability: {recommended.name}</h3>
          <p className={styles.aiText}>
            Based on current capacity data, <strong>{recommended.name}</strong> has the highest availability score of <strong>{recommended.predictionScore}%</strong> with {recommended.availableBeds} beds and {recommended.availableDoctors} doctors on duty.
          </p>
        </div>
      )}

      <div className={styles.grid}>
        {predictions.map((p, i) => (
          <div key={p.id} className={styles.predictCard}>
            <div className={styles.cardTop}>
              <h4>{p.name}</h4>
              <span className={styles.rank}>#{i + 1} Choice</span>
            </div>

            <div className={styles.metric}>
              <div className={styles.metricLabel}>
                <span>Availability Score</span>
                <span>{p.predictionScore}%</span>
              </div>
              <div className={styles.progressBg}>
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${p.predictionScore}%`,
                    background: p.predictionScore > 60 ? 'var(--success-500)' : (p.predictionScore > 30 ? 'var(--warning-500)' : 'var(--error-500)')
                  }}
                />
              </div>
            </div>

            <div className={styles.cardFooter}>
              <span>
                Beds: {p.availableBeds}/{p.totalBeds} ·
                ICU: {p.availableIcuBeds}/{p.totalIcuBeds} ·
                Status: {p.predictionScore > 50 ? 'Optimal' : 'Pressured'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
