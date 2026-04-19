"use client";

import React, { useMemo, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './Dashboard.module.css';

export default function Dashboard() {
  const { user, hospitals, appointments, fetchAppointments, loadingHospitals } = useApp();

  // Scope to this hospital admin's hospital
  const myHospital = hospitals.find(h => h.id === user?.hospitalId);

  useEffect(() => {
    if (user?.hospitalId) {
      fetchAppointments(user.hospitalId);
    }
  }, [user?.hospitalId, fetchAppointments]);

  const pendingCount = appointments.filter(a => a.status === 'pending').length;

  const stats = useMemo(() => {
    if (!myHospital) return null;
    const loadPct = myHospital.totalBeds > 0
      ? Math.round(((myHospital.totalBeds - myHospital.availableBeds) / myHospital.totalBeds) * 100)
      : 0;
    const icuLoadPct = myHospital.totalIcuBeds > 0
      ? Math.round(((myHospital.totalIcuBeds - myHospital.availableIcuBeds) / myHospital.totalIcuBeds) * 100)
      : 0;
    return { loadPct, icuLoadPct };
  }, [myHospital]);

  if (loadingHospitals) {
    return (
      <div className={styles.page}>
        <div className={styles.hero}>
          <h1 className={styles.heroTitle}>Loading...</h1>
        </div>
      </div>
    );
  }

  if (!myHospital) {
    return (
      <div className={styles.page}>
        <div className={styles.hero}>
          <div>
            <h1 className={styles.heroTitle}>Complete Your Profile</h1>
            <p className={styles.heroSubtitle}>
              Go to <strong>Register</strong> to fill in your hospital details and activate your dashboard.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>{myHospital.name}</h1>
          <p className={styles.heroSubtitle}>{myHospital.location} · {myHospital.specialization}</p>
        </div>
        <div style={{
          padding: '0.75rem 1.5rem',
          borderRadius: '999px',
          background: myHospital.emergencyReady ? 'rgba(0,107,45,0.12)' : 'rgba(186,26,26,0.1)',
          color: myHospital.emergencyReady ? 'var(--tertiary)' : 'var(--error)',
          fontWeight: 800,
          fontSize: '0.75rem',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          fontFamily: 'var(--font-mono)',
        }}>
          {myHospital.emergencyReady ? '🟢 Emergency Active' : '🔴 Emergency Closed'}
        </div>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🛏️</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Available Beds</span>
            <span className={styles.statValue}>{myHospital.availableBeds} <small>/ {myHospital.totalBeds}</small></span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>❤️‍🩹</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Available ICU</span>
            <span className={styles.statValue}>{myHospital.availableIcuBeds} <small>/ {myHospital.totalIcuBeds}</small></span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>👨‍⚕️</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Doctors On Call</span>
            <span className={styles.statValue}>{myHospital.availableDoctors}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>📋</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Pending Appointments</span>
            <span className={styles.statValue} style={{ color: pendingCount > 0 ? 'var(--warning)' : undefined }}>
              {pendingCount}
            </span>
          </div>
        </div>
      </div>

      {stats && (
        <div className={styles.chartsRow}>
          <div className={styles.chartCard}>
            <h3>Capacity Overview</h3>
            <div className={styles.barGraphContainer}>
              <div className={styles.barLabel}>General Beds Load ({stats.loadPct}%)</div>
              <div className={styles.barBackground}>
                <div
                  className={styles.barFill}
                  style={{ width: `${stats.loadPct}%`, backgroundColor: stats.loadPct > 80 ? 'var(--error)' : 'var(--primary)' }}
                />
              </div>

              <div className={styles.barLabel}>ICU Load ({stats.icuLoadPct}%)</div>
              <div className={styles.barBackground}>
                <div
                  className={styles.barFill}
                  style={{ width: `${stats.icuLoadPct}%`, backgroundColor: stats.icuLoadPct > 80 ? 'var(--error)' : 'var(--secondary)' }}
                />
              </div>

              <p className={styles.chartDesc}>Real-time bed utilisation for {myHospital.name}.</p>
            </div>
          </div>

          <div className={styles.chartCard}>
            <h3>Recent Appointments</h3>
            <div className={styles.hospitalList}>
              {appointments.length === 0 ? (
                <p className={styles.chartDesc}>No appointments yet.</p>
              ) : appointments.slice(0, 5).map(a => (
                <div key={a.id} className={styles.hospitalRow}>
                  <span>{a.patientName}</span>
                  <span style={{
                    padding: '0.2rem 0.75rem',
                    borderRadius: '999px',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    fontFamily: 'var(--font-mono)',
                    backgroundColor: a.status === 'accepted' ? 'rgba(0,107,45,0.1)' : a.status === 'rejected' ? 'rgba(186,26,26,0.1)' : 'rgba(245,158,11,0.1)',
                    color: a.status === 'accepted' ? 'var(--tertiary)' : a.status === 'rejected' ? 'var(--error)' : 'var(--warning)',
                  }}>{a.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
