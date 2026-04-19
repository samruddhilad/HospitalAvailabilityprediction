import React from 'react';
import styles from './StatsCard.module.css';

export interface StatsCardProps {
  label: string;
  value: string | number;
  trend?: string;
  className?: string;
}

export function StatsCard({ label, value, trend, className = '' }: StatsCardProps) {
  return (
    <div className={`${styles.statsCard} ${className}`}>
      <div className={styles.accentBar} />
      <div className={styles.content}>
        <p className={styles.label}>{label}</p>
        <h3 className={styles.value}>{value}</h3>
        {trend && <p className={styles.trend}>{trend}</p>}
      </div>
    </div>
  );
}
