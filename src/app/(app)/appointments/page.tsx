"use client";

import React, { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './Appointments.module.css';

export default function HospitalAppointments() {
  const { user, appointments, fetchAppointments, updateAppointmentStatus, loadingAppointments } = useApp();

  useEffect(() => {
    if (user?.hospitalId) {
      fetchAppointments(user.hospitalId);
    }
  }, [user?.hospitalId, fetchAppointments]);

  const pending   = appointments.filter(a => a.status === 'pending');
  const accepted  = appointments.filter(a => a.status === 'accepted');
  const rejected  = appointments.filter(a => a.status === 'rejected');

  const handleStatus = async (id: string, status: 'accepted' | 'rejected') => {
    await updateAppointmentStatus(id, status);
  };

  if (loadingAppointments) {
    return <div className={styles.page}><p className={styles.empty}>Loading appointments...</p></div>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Appointment Management</h2>
        <p>Review and respond to patient appointment requests for your facility.</p>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>Pending Review</span>
          <span className={styles.badge} style={{ background: 'rgba(245,158,11,0.15)', color: 'var(--warning)' }}>
            {pending.length}
          </span>
        </div>
        {pending.length === 0 ? (
          <p className={styles.empty}>No pending appointments 🎉</p>
        ) : pending.map(a => (
          <div key={a.id} className={styles.appointmentCard}>
            <div className={styles.apptInfo}>
              <strong>{a.patientName}</strong>
              <span className={styles.apptMeta}>{a.date} · {a.time}</span>
              <span className={styles.apptReason}>{a.reason}</span>
            </div>
            <div className={styles.apptActions}>
              <button
                className={styles.acceptBtn}
                onClick={() => handleStatus(a.id, 'accepted')}
              >
                ✓ Accept
              </button>
              <button
                className={styles.rejectBtn}
                onClick={() => handleStatus(a.id, 'rejected')}
              >
                ✕ Reject
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <span className={styles.sectionLabel}>Accepted</span>
          <span className={styles.badge} style={{ background: 'rgba(0,107,45,0.12)', color: 'var(--tertiary)' }}>
            {accepted.length}
          </span>
        </div>
        {accepted.length === 0 ? (
          <p className={styles.empty}>No accepted appointments yet.</p>
        ) : accepted.map(a => (
          <div key={a.id} className={`${styles.appointmentCard} ${styles.accepted}`}>
            <div className={styles.apptInfo}>
              <strong>{a.patientName}</strong>
              <span className={styles.apptMeta}>{a.date} · {a.time}</span>
              <span className={styles.apptReason}>{a.reason}</span>
            </div>
            <span className={styles.statusChip} style={{ background: 'rgba(0,107,45,0.1)', color: 'var(--tertiary)' }}>
              Accepted
            </span>
          </div>
        ))}
      </div>

      {rejected.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.sectionLabel}>Rejected</span>
            <span className={styles.badge} style={{ background: 'rgba(186,26,26,0.1)', color: 'var(--error)' }}>
              {rejected.length}
            </span>
          </div>
          {rejected.map(a => (
            <div key={a.id} className={`${styles.appointmentCard} ${styles.rejected}`}>
              <div className={styles.apptInfo}>
                <strong>{a.patientName}</strong>
                <span className={styles.apptMeta}>{a.date} · {a.time}</span>
                <span className={styles.apptReason}>{a.reason}</span>
              </div>
              <span className={styles.statusChip} style={{ background: 'rgba(186,26,26,0.1)', color: 'var(--error)' }}>
                Rejected
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
