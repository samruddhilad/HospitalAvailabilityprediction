"use client";

import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './Availability.module.css';

export default function Availability() {
  const { user, hospitals, updateHospital } = useApp();

  // For hospital admins: use their own hospital
  const myHospital = hospitals.find(h => h.id === user?.hospitalId) ?? hospitals[0];

  const [formData, setFormData] = useState({
    availableBeds: myHospital?.availableBeds ?? 0,
    availableIcuBeds: myHospital?.availableIcuBeds ?? 0,
    availableDoctors: myHospital?.availableDoctors ?? 0,
    emergencyReady: myHospital?.emergencyReady ?? false,
  });

  const [mounted, setMounted] = React.useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setMounted(true); }, []);

  // Sync form when hospital data loads
  useEffect(() => {
    if (myHospital) {
      setFormData({
        availableBeds: myHospital.availableBeds,
        availableIcuBeds: myHospital.availableIcuBeds,
        availableDoctors: myHospital.availableDoctors,
        emergencyReady: myHospital.emergencyReady,
      });
    }
  }, [myHospital?.id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myHospital) return;
    setSubmitting(true);
    setError('');
    try {
      await updateHospital(myHospital.id, {
        availableBeds: Number(formData.availableBeds),
        availableIcuBeds: Number(formData.availableIcuBeds),
        availableDoctors: Number(formData.availableDoctors),
        emergencyReady: formData.emergencyReady,
      });
      setUpdated(true);
      setTimeout(() => setUpdated(false), 3000);
    } catch {
      setError('Failed to update. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!myHospital) {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <h2>No Hospital Found</h2>
          <p>Please complete your hospital registration first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Facility Status: Availability</h2>
        <p>Update real-time resource data for <strong>{myHospital.name}</strong>.</p>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h3>Status Control: {myHospital.name}</h3>
          <span className={styles.timestamp}>
            Last sync: {mounted ? new Date(myHospital.lastUpdated).toLocaleString() : '--/--/--'}
          </span>
        </div>

        {updated && (
          <div className={styles.alertSuccess}>
            ✅ Availability updated successfully — changes are live in real-time.
          </div>
        )}
        {error && (
          <div style={{ background: 'rgba(186,26,26,0.1)', color: 'var(--error)', padding: '1rem 1.5rem', borderRadius: '1rem', marginBottom: '2rem', fontWeight: 700 }}>
            ⚠️ {error}
          </div>
        )}

        <form className={styles.form} onSubmit={handleUpdate}>
          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label>Available General Beds (out of {myHospital.totalBeds})</label>
              <input
                type="number"
                min="0"
                max={myHospital.totalBeds}
                value={formData.availableBeds}
                onChange={e => setFormData({ ...formData, availableBeds: e.target.value as any })}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Available ICU Beds (out of {myHospital.totalIcuBeds})</label>
              <input
                type="number"
                min="0"
                max={myHospital.totalIcuBeds}
                value={formData.availableIcuBeds}
                onChange={e => setFormData({ ...formData, availableIcuBeds: e.target.value as any })}
              />
            </div>
          </div>

          <div className={styles.row}>
            <div className={styles.formGroup}>
              <label>Available Doctors on Call</label>
              <input
                type="number"
                min="0"
                value={formData.availableDoctors}
                onChange={e => setFormData({ ...formData, availableDoctors: e.target.value as any })}
              />
            </div>

            <div className={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="emergency"
                checked={formData.emergencyReady}
                onChange={e => setFormData({ ...formData, emergencyReady: e.target.checked })}
              />
              <label htmlFor="emergency">Emergency Ward Accepting Patients</label>
            </div>
          </div>

          <button type="submit" className={styles.updateBtn} disabled={submitting}>
            {submitting ? 'Saving...' : 'Save & Publish Updates'}
          </button>
        </form>
      </div>
    </div>
  );
}
