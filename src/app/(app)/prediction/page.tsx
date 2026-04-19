"use client";

import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './Prediction.module.css';

export default function PredictionModule() {
  const { hospitals } = useApp();

  // Create a mock "AI Prediction Score" based on current availability + mock random factor
  const predictions = useMemo(() => {
    return hospitals.map(h => {
      const currentAvail = h.totalBeds > 0 ? (h.availableBeds / h.totalBeds) * 100 : 0;
      const icuAvail = h.totalIcuBeds > 0 ? (h.availableIcuBeds / h.totalIcuBeds) * 100 : 0;
      
      // AI magic formula for demonstration
      const predictionScore = (currentAvail * 0.6) + (icuAvail * 0.3) + (h.availableDoctors > 5 ? 10 : 0);
      
      return {
        ...h,
        predictionScore: Math.min(100, Math.round(predictionScore)),
        predictedLoadTomorrow: Math.min(100, Math.round(100 - currentAvail + (Math.random() * 20 - 10)))
      };
    }).sort((a, b) => b.predictionScore - a.predictionScore);
  }, [hospitals]);

  const recommended = predictions[0];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Predictive Pulse: AI Engine</h2>
        <p>Advanced clinical analytics for hospital resource management and intelligent routing.</p>
      </div>

      {recommended && (
        <div className={styles.recommendationCard}>
          <div className={styles.aiBadge}>AI Recommended Routing</div>
          <h3>Route to: {recommended.name}</h3>
          <p className={styles.aiText}>
            "AI recommends <strong>{recommended.name}</strong> because it has a high availability probability score of <strong>{recommended.predictionScore}%</strong> and sufficient medical staff."
          </p>
        </div>
      )}

      <div className={styles.grid}>
        {predictions.map((p, i) => (
          <div key={p.id} className={styles.predictCard}>
            <div className={styles.cardTop}>
              <h4>{p.name}</h4>
              <span className={styles.rank}>#{i + 1} Choice</span>
            </div>

            <div className={styles.metric}>
              <div className={styles.metricLabel}>
                <span>Availability Score</span>
                <span>{p.predictionScore}%</span>
              </div>
              <div className={styles.progressBg}>
                <div 
                  className={styles.progressFill} 
                  style={{ 
                    width: `${p.predictionScore}%`,
                    background: p.predictionScore > 60 ? 'var(--success-500)' : (p.predictionScore > 30 ? 'var(--warning-500)' : 'var(--error-500)')
                  }} 
                />
              </div>
            </div>

            <div className={styles.metric}>
              <div className={styles.metricLabel}>
                <span>Predicted Patient Load (24hr)</span>
                <span>{p.predictedLoadTomorrow}%</span>
              </div>
              <div className={styles.progressBg}>
                <div 
                  className={styles.progressFill} 
                  style={{ 
                    width: `${p.predictedLoadTomorrow}%`,
                    background: p.predictedLoadTomorrow > 80 ? 'var(--error-500)' : 'var(--primary)'
                  }} 
                />
              </div>
            </div>
            
            <div className={styles.cardFooter}>
              <span>Resource Pulse: {p.predictionScore > 50 ? 'Optimal' : 'Overburdened'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
