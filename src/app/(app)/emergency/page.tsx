"use client";

import React from 'react';
import styles from './Emergency.module.css';

const emergencyContacts = [
  { name: 'National Emergency', number: '112',      icon: '🚨', type: 'critical' },
  { name: 'Ambulance',          number: '102 / 108', icon: '🚑', type: 'medical'  },
  { name: 'Police',             number: '100',       icon: '🚓', type: 'security' },
  { name: 'Fire Brigade',       number: '101',       icon: '🚒', type: 'fire'     },
  { name: 'Women Helpline',     number: '1091',      icon: '🛡️', type: 'security' },
  { name: 'Disaster Management',number: '1078',      icon: '⛑️', type: 'critical' },
];

const firstAidSteps = [
  {
    step: '01',
    title: 'Assess the Situation',
    desc:  'Ensure the area is safe for both you and the victim before approaching. Look for hazards like traffic, fire, or gas leaks.',
  },
  {
    step: '02',
    title: 'Check Responsiveness',
    desc:  "Speak loudly and tap the victim's shoulders firmly. If unresponsive, call emergency services immediately.",
  },
  {
    step: '03',
    title: 'Call for Help',
    desc:  'Use the contact cards above to dispatch professional emergency services. Do not hang up until help arrives.',
  },
];

export default function EmergencyHelp() {
  const handleCall = (number: string) => {
    window.location.href = `tel:${number.split('/')[0].trim()}`;
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Emergency Help</h2>
        <p>Immediate access to critical emergency services and first aid guidance.</p>
      </div>

      <div className={styles.sosBanner}>
        <div className={styles.sosIcon}>🆘</div>
        <div>
          <h3>Critical Medical Emergency?</h3>
          <p>Call National Emergency (112) or Ambulance (102 / 108) immediately. Stay on the line.</p>
        </div>
      </div>

      <div className={styles.grid}>
        {emergencyContacts.map((contact, idx) => (
          <button
            key={idx}
            className={`${styles.contactCard} ${styles[contact.type]}`}
            onClick={() => handleCall(contact.number)}
            aria-label={`Call ${contact.name} at ${contact.number}`}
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
        <h3>Basic First Aid Steps</h3>
        <div className={styles.guideCards}>
          {firstAidSteps.map((s) => (
            <div key={s.step} className={styles.guideCard}>
              <h4>{s.step}. {s.title}</h4>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
