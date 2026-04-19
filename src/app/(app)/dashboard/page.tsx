"use client";

import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './Dashboard.module.css';

export default function Dashboard() {
  const { hospitals } = useApp();

  const stats = useMemo(() => {
    let totalBeds = 0;
    let availableBeds = 0;
    let totalIcu = 0;
    let availableIcu = 0;
    let doctors = 0;
    let emergencyReady = 0;

    hospitals.forEach(h => {
      totalBeds += h.totalBeds;
      availableBeds += h.availableBeds;
      totalIcu += h.totalIcuBeds;
      availableIcu += h.availableIcuBeds;
      doctors += h.availableDoctors;
      if (h.emergencyReady) emergencyReady += 1;
    });

    return {
      totalHospitals: hospitals.length,
      totalBeds,
      availableBeds,
      totalIcu,
      availableIcu,
      doctors,
      emergencyReady,
      loadPercentage: totalBeds > 0 ? Math.round(((totalBeds - availableBeds) / totalBeds) * 100) : 0,
      icuLoadPercentage: totalIcu > 0 ? Math.round(((totalIcu - availableIcu) / totalIcu) * 100) : 0
    };
  }, [hospitals]);

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.heroTitle}>MediRoute Analytics</h1>
          <p className={styles.heroSubtitle}>Real-time overview of healthcare availability.</p>
        </div>
      </div>

      {/* Top Stats Cards */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>🏥</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Total Hospitals</span>
            <span className={styles.statValue}>{stats.totalHospitals}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🛏️</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Available Beds</span>
            <span className={styles.statValue}>{stats.availableBeds} <small>/ {stats.totalBeds}</small></span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>❤️‍🩹</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Available ICU</span>
            <span className={styles.statValue}>{stats.availableIcu} <small>/ {stats.totalIcu}</small></span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>👨‍⚕️</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Available Doctors</span>
            <span className={styles.statValue}>{stats.doctors}</span>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>🚨</div>
          <div className={styles.statInfo}>
            <span className={styles.statLabel}>Emergency Ready</span>
            <span className={styles.statValue}>{stats.emergencyReady}</span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className={styles.chartsRow}>
        <div className={styles.chartCard}>
          <h3>Hospital Resource Load</h3>
          <div className={styles.barGraphContainer}>
            <div className={styles.barLabel}>General Beds Load ({stats.loadPercentage}%)</div>
            <div className={styles.barBackground}>
              <div 
                className={styles.barFill} 
                style={{ width: `${stats.loadPercentage}%`, background: stats.loadPercentage > 80 ? 'var(--error)' : 'var(--primary)' }}
              />
            </div>

            <div className={styles.barLabel}>ICU Beds Load ({stats.icuLoadPercentage}%)</div>
            <div className={styles.barBackground}>
              <div 
                className={styles.barFill} 
                style={{ width: `${stats.icuLoadPercentage}%`, background: stats.icuLoadPercentage > 80 ? 'var(--error)' : 'var(--accent)' }}
              />
            </div>
            
            <p className={styles.chartDesc}>Overall city-wide hospital capacity.</p>
          </div>
        </div>

        <div className={styles.chartCard}>
          <h3>Availability by Hospital</h3>
          <div className={styles.hospitalList}>
            {hospitals.map(h => {
              const bedPercent = Math.round((h.availableBeds / h.totalBeds) * 100);
              return (
                <div key={h.id} className={styles.hospitalRow}>
                  <span>{h.name}</span>
                  <div className={styles.miniBarBg}>
                     <div 
                       className={styles.miniBarFill} 
                       style={{ 
                         width: `${bedPercent}%`, 
                         background: bedPercent < 20 ? 'var(--error-500)' : 'var(--success-500)' 
                       }} 
                     />
                  </div>
                  <span className={styles.miniPercent}>{bedPercent}% avail</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
