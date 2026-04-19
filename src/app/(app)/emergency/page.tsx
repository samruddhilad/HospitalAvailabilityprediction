"use client";

import React from 'react';
import styles from './Emergency.module.css';

const emergencyContacts = [
  { name: 'National Emergency', number: '112', icon: '🚨', type: 'critical' },
  { name: 'Ambulance',          number: '102 / 108', icon: '🚑', type: 'medical' },
  { name: 'Police',             number: '100', icon: '🚓', type: 'security' },
  { name: 'Fire Brigade',       number: '101', icon: '🚒', type: 'fire' },
  { name: 'Women Helpline',     number: '1091', icon: '🛡️', type: 'security' },
];

export default function EmergencyHelp() {
  const handleCall = (number: string) => {
    // In a real app this would trigger tel: protocol
    window.location.href = `tel:${number.split('/')[0].trim()}`;
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Emergency Help</h2>
        <p>Immediate access to critical emergency services.</p>
      </div>

      <div className={styles.sosBanner}>
        <div className={styles.sosIcon}>🆘</div>
        <div>
          <h3>In case of critical medical emergency:</h3>
          <p>Please call National Emergency or an Ambulance immediately.</p>
        </div>
      </div>

      <div className={styles.grid}>
        {emergencyContacts.map((contact, idx) => (
          <button 
            key={idx} 
            className={`${styles.contactCard} ${styles[contact.type]}`}
            onClick={() => handleCall(contact.number)}
          >
            <div className={styles.cardIcon}>{contact.icon}</div>
            <div className={styles.cardInfo}>
              <span className={styles.cardName}>{contact.name}</span>
              <span className={styles.cardNumber}>{contact.number}</span>
            </div>
            <div className={styles.actionIcon}>📞</div>
          </button>
        ))}
      </div>
      
      <div className={styles.quickGuide}>
        <h3>Basic First Aid Guide</h3>
        <div className={styles.guideCards}>
          <div className={styles.guideCard}>
            <h4>1. Assess the Situation</h4>
            <p>Ensure the area is safe for both you and the victim before approaching.</p>
          </div>
          <div className={styles.guideCard}>
            <h4>2. Check Responsiveness</h4>
            <p>Speak loudly and tap the victim's shoulder to check for any reaction.</p>
          </div>
          <div className={styles.guideCard}>
            <h4>3. Call for Help</h4>
            <p>Use the buttons above immediately to dispatch professional help.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
