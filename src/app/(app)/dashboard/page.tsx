"use client";

import { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { api } from '@/lib/api';
import { useRouter } from 'next/navigation';
import styles from './Dashboard.module.css';

interface Appointment {
  id: string;
  patientName: string;
  date: string;
  time: string;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export default function Dashboard() {
  const { user } = useApp();
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    if (user.role !== 'hospital') { router.push('/search'); return; }

    const fetchData = async () => {
      try {
        const data = await api.getAppointments(user.hospitalId);
        setAppointments(data);
      } catch (e) {
        setError('Failed to load appointments.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, router]);

  const updateStatus = async (id: string, status: 'accepted' | 'rejected') => {
    try {
      await api.updateAppointmentStatus(id, status);
      setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
    } catch {
      alert('Failed to update appointment status.');
    }
  };

  if (loading) return (
    <div className={styles.page}>
      <div style={{ color: 'var(--on_surface_variant)', padding: '40px' }}>Loading dashboard…</div>
    </div>
  );

  const pending  = appointments.filter(a => a.status === 'pending').length;
  const accepted = appointments.filter(a => a.status === 'accepted').length;
  const total    = appointments.length;

  return (
    <div className={styles.page}>
      {/* Hero */}
      <div className={styles.hero}>
        <div className={styles.heroLabel}>⚕️ Hospital Dashboard</div>
        <h1 className={styles.heroTitle}>Good day, {user?.name}.</h1>
        <p className={styles.heroSubtitle}>Here's your live overview for today.</p>
      </div>

      {/* Stats */}
      <div className={styles.statsRow}>
        <div className={styles.statCard}>
          <div className={styles.statIconRow}>
            <div className={styles.statIcon}>⏳</div>
            <span className={`${styles.statBadge} ${styles.warn}`}>Needs Action</span>
          </div>
          <div className={styles.statValue}>{pending}</div>
          <div className={styles.statLabel}>Pending Requests</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIconRow}>
            <div className={styles.statIcon}>✅</div>
            <span className={`${styles.statBadge} ${styles.up}`}>Confirmed</span>
          </div>
          <div className={styles.statValue}>{accepted}</div>
          <div className={styles.statLabel}>Accepted Today</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIconRow}>
            <div className={styles.statIcon}>📋</div>
            <span className={`${styles.statBadge} ${styles.up}`}>All Time</span>
          </div>
          <div className={styles.statValue}>{total}</div>
          <div className={styles.statLabel}>Total Appointments</div>
        </div>
      </div>

      {/* Appointments */}
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Appointment Requests</h2>
        {pending > 0 && <span className={styles.sectionBadge}>{pending} pending</span>}
      </div>

      {error && <div style={{ color: 'var(--error)', marginBottom: '16px' }}>{error}</div>}

      <div className={styles.appointmentList}>
        {appointments.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>📭</div>
            <p>No appointments yet.</p>
          </div>
        ) : (
          appointments.map(app => (
            <div key={app.id} className={styles.appointCard}>
              <div className={styles.appointInfo}>
                <div className={styles.patientAvatar}>👤</div>
                <div className={styles.appointDetails}>
                  <div className={styles.patientName}>{app.patientName}</div>
                  <div className={styles.appointMeta}>
                    <span>📅 {app.date}</span>
                    <span className={styles.metaDot}>•</span>
                    <span>🕐 {app.time}</span>
                    <span className={styles.metaDot}>•</span>
                    <span>{app.reason}</span>
                  </div>
                </div>
              </div>
              <div className={styles.actions}>
                {app.status === 'pending' ? (
                  <>
                    <button className={styles.btnReject} onClick={() => updateStatus(app.id, 'rejected')}>Reject</button>
                    <button className={styles.btnAccept} onClick={() => updateStatus(app.id, 'accepted')}>Accept</button>
                  </>
                ) : (
                  <span className={`${styles.chip} ${styles[app.status]}`}>{app.status}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
