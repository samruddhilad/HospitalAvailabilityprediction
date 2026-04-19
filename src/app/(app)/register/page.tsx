"use client";

import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useRouter } from 'next/navigation';
import styles from './Register.module.css';

export default function Register() {
  const { registerHospital } = useApp();
  const router = useRouter();
  
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    contact: '',
    totalBeds: '',
    totalIcuBeds: '',
    specialization: '',
    emergencyReady: false,
  });

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    registerHospital({
      name: formData.name,
      location: formData.location,
      lat: 19.0 + Math.random() * 0.1, // mock coords
      lng: 72.8 + Math.random() * 0.1,
      totalBeds: parseInt(formData.totalBeds) || 0,
      availableBeds: parseInt(formData.totalBeds) || 0, // all available initially
      totalIcuBeds: parseInt(formData.totalIcuBeds) || 0,
      availableIcuBeds: parseInt(formData.totalIcuBeds) || 0,
      availableDoctors: 10, // mock default
      specialization: formData.specialization,
      emergencyReady: formData.emergencyReady
    });

    setSubmitted(true);
    setTimeout(() => {
      router.push('/dashboard');
    }, 2000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const checked = (e.target as HTMLInputElement).checked;
    
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h2>Hospital Registration</h2>
          <p>Register a new hospital facility onto the MediRoute platform.</p>
        </div>

        {submitted ? (
          <div className={styles.successMessage}>
            <div className={styles.successIcon}>✅</div>
            <h3>Registration Successful!</h3>
            <p>Hospital added dynamically. Redirecting to dashboard...</p>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label>Hospital Name</label>
              <input required type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. City General Hospital" />
            </div>

            <div className={styles.formGroup}>
              <label>Location / Address</label>
              <input required type="text" name="location" value={formData.location} onChange={handleChange} placeholder="e.g. 123 Health Ave" />
            </div>

            <div className={styles.row}>
              <div className={styles.formGroup}>
                <label>Contact Number</label>
                <input required type="tel" name="contact" value={formData.contact} onChange={handleChange} placeholder="e.g. +1 234 567 8900" />
              </div>
              <div className={styles.formGroup}>
                <label>Specialization</label>
                <input required type="text" name="specialization" value={formData.specialization} onChange={handleChange} placeholder="e.g. Multi-specialty, Trauma" />
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.formGroup}>
                <label>Total Beds</label>
                <input required type="number" min="0" name="totalBeds" value={formData.totalBeds} onChange={handleChange} />
              </div>
              <div className={styles.formGroup}>
                <label>Total ICU Beds</label>
                <input required type="number" min="0" name="totalIcuBeds" value={formData.totalIcuBeds} onChange={handleChange} />
              </div>
            </div>

            <div className={styles.checkboxGroup}>
              <input type="checkbox" id="emergencyReady" name="emergencyReady" checked={formData.emergencyReady} onChange={handleChange} />
              <label htmlFor="emergencyReady">This hospital has a 24/7 Emergency Facility</label>
            </div>

            <button type="submit" className={styles.submitBtn}>Register Hospital</button>
          </form>
        )}
      </div>
    </div>
  );
}
