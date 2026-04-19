"use client";

import React, { useState } from 'react';
import { useApp, Hospital } from '@/contexts/AppContext';
import styles from './Availability.module.css';

export default function Availability() {
  const { hospitals, updateHospital } = useApp();
  const [selectedId, setSelectedId] = useState<string>(hospitals[0]?.id || '');
  
  const selectedHospital = hospitals.find(h => h.id === selectedId);

  const [formData, setFormData] = useState({
    availableBeds: selectedHospital?.availableBeds || 0,
    availableIcuBeds: selectedHospital?.availableIcuBeds || 0,
    availableDoctors: selectedHospital?.availableDoctors || 0,
    emergencyReady: selectedHospital?.emergencyReady || false
  });

  // Keep form in sync if selection changes
  React.useEffect(() => {
    if (selectedHospital) {
      setFormData({
        availableBeds: selectedHospital.availableBeds,
        availableIcuBeds: selectedHospital.availableIcuBeds,
        availableDoctors: selectedHospital.availableDoctors,
        emergencyReady: selectedHospital.emergencyReady
      });
    }
  }, [selectedId, selectedHospital]);

  const [updated, setUpdated] = useState(false);

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;

    updateHospital(selectedId, {
      availableBeds: parseInt(formData.availableBeds as any) || 0,
      availableIcuBeds: parseInt(formData.availableIcuBeds as any) || 0,
      availableDoctors: parseInt(formData.availableDoctors as any) || 0,
      emergencyReady: formData.emergencyReady
    });

    setUpdated(true);
    setTimeout(() => setUpdated(false), 3000);
  };

  if (hospitals.length === 0) {
    return <div className={styles.page}>No hospitals registered.</div>;
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Facility Status: Availability</h2>
        <p>Manage real-time bed and resource data for precision patient routing.</p>
      </div>

      <div className={styles.content}>
        <div className={styles.sidebar}>
          <h3>Select Facility</h3>
          <div className={styles.hospitalList}>
            {hospitals.map(h => (
              <button
                key={h.id}
                className={`${styles.hospitalItem} ${h.id === selectedId ? styles.active : ''}`}
                onClick={() => setSelectedId(h.id)}
              >
                <strong>{h.name}</strong>
                <small>Last updated: {new Date(h.lastUpdated).toLocaleTimeString()}</small>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.mainPanel}>
          {selectedHospital && (
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h3>Status Control: {selectedHospital.name}</h3>
                <span className={styles.timestamp}>Last sync: {new Date(selectedHospital.lastUpdated).toLocaleString()}</span>
              </div>

              {updated && (
                <div className={styles.alertSuccess}>
                  ✅ Availability updated successfully in real-time.
                </div>
              )}

              <form className={styles.form} onSubmit={handleUpdate}>
                <div className={styles.row}>
                  <div className={styles.formGroup}>
                    <label>Available General Beds (out of {selectedHospital.totalBeds})</label>
                    <input 
                      type="number" 
                      min="0" 
                      max={selectedHospital.totalBeds}
                      value={formData.availableBeds} 
                      onChange={e => setFormData({...formData, availableBeds: e.target.value as any})}
                    />
                  </div>
                  
                  <div className={styles.formGroup}>
                    <label>Available ICU Beds (out of {selectedHospital.totalIcuBeds})</label>
                    <input 
                      type="number" 
                      min="0"
                      max={selectedHospital.totalIcuBeds} 
                      value={formData.availableIcuBeds} 
                      onChange={e => setFormData({...formData, availableIcuBeds: e.target.value as any})}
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
                      onChange={e => setFormData({...formData, availableDoctors: e.target.value as any})}
                    />
                  </div>

                  <div className={styles.checkboxGroup}>
                    <input 
                      type="checkbox" 
                      id="emergency" 
                      checked={formData.emergencyReady} 
                      onChange={e => setFormData({...formData, emergencyReady: e.target.checked})}
                    />
                    <label htmlFor="emergency">Emergency Ward accepting Patients</label>
                  </div>
                </div>

                <button type="submit" className={styles.updateBtn}>Save Updates</button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
