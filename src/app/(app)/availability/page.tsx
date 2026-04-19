"use client";

import { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import styles from './Availability.module.css';

interface BedsData {
  icu: { total: number; occupied: number };
  general: { total: number; occupied: number };
}

function getBedFillClass(avail: number, total: number) {
  if (total === 0) return '';
  const ratio = avail / total;
  if (ratio > 0.25) return '';
  if (ratio > 0.05) return styles.gaugeWarn;
  return styles.gaugeCrit;
}

export default function AvailabilityPage() {
  const { user } = useApp();
  const router = useRouter();
  const [beds, setBeds] = useState<BedsData>({ icu: { total: 20, occupied: 0 }, general: { total: 100, occupied: 0 } });
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [toast, setToast]       = useState('');
  const [tab, setTab]           = useState<'icu'|'general'>('icu');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'hospital') { router.push('/search'); return; }

    api.getHospitals().then(hospitals => {
      const h = hospitals.find((h: any) => h.id === user.hospitalId);
      if (h) setBeds(h.beds);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [user, router]);

  const update = (cat: 'icu'|'general', field: 'total'|'occupied', val: string) => {
    const n = Math.max(0, parseInt(val) || 0);
    setBeds(prev => ({ ...prev, [cat]: { ...prev[cat], [field]: n } }));
  };

  const handleSave = async () => {
    if (!user?.hospitalId) return;
    // Validation
    if (beds.icu.occupied > beds.icu.total) { showToast('⚠️ ICU occupied cannot exceed total'); return; }
    if (beds.general.occupied > beds.general.total) { showToast('⚠️ General occupied cannot exceed total'); return; }
    setSaving(true);
    try {
      await api.updateBeds(user.hospitalId, {
        icu_total: beds.icu.total,
        icu_occupied: beds.icu.occupied,
        general_total: beds.general.total,
        general_occupied: beds.general.occupied,
      });
      showToast('✅ Bed data published successfully!');
    } catch {
      showToast('❌ Failed to save. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className={styles.page} style={{ color: 'var(--on_surface_variant)', padding: '40px' }}>Loading…</div>;

  const cat = beds[tab];
  const avail = cat.total - cat.occupied;
  const fillPct = cat.total > 0 ? Math.max(0, (avail / cat.total) * 100) : 0;

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroLabel}>🛏️ Capacity Manager</div>
        <h1 className={styles.heroTitle}>Bed Availability</h1>
        <p className={styles.heroSubtitle}>Live updates — patients see changes instantly on the search page.</p>
      </div>

      <div className={styles.card}>
        {/* Tabs */}
        <div className={styles.tabs}>
          <button className={`${styles.tab} ${tab === 'icu' ? styles.active : ''}`} onClick={() => setTab('icu')}>
            🚨 ICU
          </button>
          <button className={`${styles.tab} ${tab === 'general' ? styles.active : ''}`} onClick={() => setTab('general')}>
            🏥 General Ward
          </button>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <div className={styles.sectionIcon}>{tab === 'icu' ? '🚨' : '🏥'}</div>
            <div className={styles.sectionTitle}>{tab === 'icu' ? 'Intensive Care Unit (ICU)' : 'General Ward'}</div>
          </div>

          <div className={styles.controls}>
            <div className={styles.control}>
              <label className={styles.controlLabel}>Total Beds</label>
              <input
                type="number" min="0"
                className={styles.controlInput}
                value={cat.total}
                onChange={e => update(tab, 'total', e.target.value)}
              />
            </div>
            <div className={styles.control}>
              <label className={styles.controlLabel}>Occupied Beds</label>
              <input
                type="number" min="0" max={cat.total}
                className={styles.controlInput}
                value={cat.occupied}
                onChange={e => update(tab, 'occupied', e.target.value)}
              />
            </div>
            <div className={styles.control} style={{ justifyContent: 'flex-end' }}>
              <label className={styles.controlLabel}>Available Right Now</label>
              <div style={{
                fontSize: '2.4rem', fontWeight: 800,
                fontFamily: 'var(--font-family-display)',
                color: avail === 0 ? 'var(--error)' : avail < cat.total * 0.1 ? 'var(--gold-500)' : 'var(--tertiary)'
              }}>
                {avail}
              </div>
            </div>
          </div>

          {/* Gauge */}
          <div className={styles.gauge} style={{ marginTop: 24 }}>
            <div
              className={`${styles.gaugeFill} ${getBedFillClass(avail, cat.total)}`}
              style={{ width: `${fillPct}%` }}
            />
          </div>
          <div className={styles.gaugeLabel}>
            {fillPct.toFixed(0)}% capacity available — {avail} of {cat.total} beds free
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.saveRow}>
          <button className={styles.saveBtn} onClick={handleSave} disabled={saving}>
            {saving ? 'Publishing…' : '🚀  Publish Live Updates'}
          </button>
        </div>
      </div>

      {toast && <div className={styles.toast}>{toast}</div>}
    </div>
  );
}
