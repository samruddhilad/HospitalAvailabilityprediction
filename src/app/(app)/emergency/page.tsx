"use client";

import { useState } from 'react';
import { api } from '@/lib/api';
import styles from './Emergency.module.css';

interface Hospital {
  id: string; name: string; location: string; distance: string; specialties: string[];
  beds: { icu: { total: number; occupied: number } };
}

type Stage = 'idle' | 'loading' | 'result' | 'error';

export default function EmergencyPage() {
  const [stage, setStage]   = useState<Stage>('idle');
  const [nearest, setNearest] = useState<Hospital | null>(null);
  const [errMsg, setErrMsg] = useState('');

  const triggerSOS = async () => {
    setStage('loading');
    setNearest(null);
    setErrMsg('');
    try {
      // Small artificial delay to simulate geolocation
      await new Promise(r => setTimeout(r, 1800));
      const hospitals: Hospital[] = await api.getHospitals();
      const available = hospitals
        .filter(h => (h.beds.icu.total - h.beds.icu.occupied) > 0)
        .sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));
      
      if (available.length === 0) {
        setErrMsg('No hospitals with available ICU capacity found near you. Please call 911 immediately.');
        setStage('error');
        return;
      }
      setNearest(available[0]);
      setStage('result');
    } catch {
      setErrMsg('Unable to contact the routing service. Please call 911 directly.');
      setStage('error');
    }
  };

  const icuAvail = nearest ? nearest.beds.icu.total - nearest.beds.icu.occupied : 0;

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.heroLabel}>🚨 Emergency Locator</div>
        <h1 className={styles.heroTitle}>Emergency routing</h1>
        <p className={styles.heroSubtitle}>Instantly find the nearest hospital with available ICU beds.</p>
      </div>

      {/* IDLE stage — big SOS button */}
      {stage === 'idle' && (
        <div className={styles.sosStage}>
          <div className={styles.sosRing}>
            <button className={styles.sosBtn} onClick={triggerSOS}>
              <span className={styles.sosLabel}>SOS</span>
              <span className={styles.sosHint}>TAP TO ACTIVATE</span>
            </button>
          </div>
          <p className={styles.sosSubtext}>
            We'll locate the nearest emergency room with available ICU capacity in seconds.
          </p>
        </div>
      )}

      {/* LOADING stage */}
      {stage === 'loading' && (
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <div className={styles.loadingText}>Locating nearest facility…</div>
          <div className={styles.loadingSubtext}>Checking live ICU availability across the network</div>
        </div>
      )}

      {/* RESULT stage */}
      {stage === 'result' && nearest && (
        <div className={styles.resultCard}>
          <div className={styles.resultBanner}>
            <div>
              <div className={styles.resultBannerLabel}>🟢 Nearest Available ER</div>
              <div className={styles.resultBannerTitle}>Route Found</div>
            </div>
            <div className={styles.distanceBadge}>{nearest.distance}</div>
          </div>
          <div className={styles.resultBody}>
            <h2 className={styles.hName}>{nearest.name}</h2>
            <div className={styles.hLocation}>📍 {nearest.location}</div>
            <div className={styles.bedStat}>
              ✅ {icuAvail} ICU bed{icuAvail !== 1 ? 's' : ''} available right now
            </div>
            <button className={styles.navBtn}
              onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(nearest.location)}`, '_blank')}>
              🗺️ Start Navigation to {nearest.name}
            </button>
            <button className={styles.altBtn} onClick={() => setStage('idle')}>
              ← Search again
            </button>
          </div>
        </div>
      )}

      {/* ERROR stage */}
      {stage === 'error' && (
        <div className={styles.errorState}>
          <div className={styles.errorIcon}>⚠️</div>
          <div className={styles.errorTitle}>No facilities found</div>
          <p className={styles.errorText}>{errMsg}</p>
          <button className={styles.retryBtn} onClick={() => setStage('idle')}>Try Again</button>
        </div>
      )}
    </div>
  );
}
