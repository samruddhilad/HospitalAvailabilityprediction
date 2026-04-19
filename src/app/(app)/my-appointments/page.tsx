"use client";

import React, { useEffect, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './MyAppointments.module.css';

const STATUS_CONFIG = {
  pending:  { label: 'Pending Review', bg: 'rgba(245,158,11,0.12)', color: 'var(--warning)' },
  accepted: { label: 'Confirmed',       bg: 'rgba(0,107,45,0.12)',  color: 'var(--tertiary)' },
  rejected: { label: 'Declined',        bg: 'rgba(186,26,26,0.1)',  color: 'var(--error)' },
};

export default function MyAppointments() {
  const { user, appointments, fetchAppointments, loadingAppointments } = useApp();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (user?.id) {
      fetchAppointments(undefined, user.id);
    }
  }, [user?.id, fetchAppointments]);

  if (loadingAppointments) {
    return (
      <div className={styles.page}>
        <p className={styles.empty}>Loading your appointments...</p>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>My Appointments</h2>
        <p>Track the status of your appointment requests in real time.</p>
      </div>

      {appointments.length === 0 ? (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📋</div>
          <h3>No appointments yet</h3>
          <p>Search for a hospital and book your first appointment.</p>
        </div>
      ) : (
        <div className={styles.appointmentList}>
          {appointments.map(a => {
            const cfg = STATUS_CONFIG[a.status] ?? STATUS_CONFIG.pending;
            return (
              <div key={a.id} className={styles.card}>
                <div className={styles.cardTop}>
                  <div>
                    <h3 className={styles.hospitalName}>{a.hospitalName}</h3>
                    <p className={styles.reason}>{a.reason}</p>
                  </div>
                  <span className={styles.statusBadge} style={{ background: cfg.bg, color: cfg.color }}>
                    {cfg.label}
                  </span>
                </div>
                <div className={styles.cardMeta}>
                  <span className={styles.metaItem}>📅 {a.date}</span>
                  <span className={styles.metaItem}>🕐 {a.time}</span>
                  {a.createdAt && mounted && (
                    <span className={styles.metaItem}>Requested: {new Date(a.createdAt).toLocaleDateString()}</span>
                  )}
                </div>
                {a.status === 'accepted' && (
                  <div className={styles.confirmedNote}>
                    ✅ Your appointment has been confirmed. Please arrive 15 minutes early.
                  </div>
                )}
                {a.status === 'rejected' && (
                  <div className={styles.rejectedNote}>
                    ❌ This appointment was declined. Try booking another time slot.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
