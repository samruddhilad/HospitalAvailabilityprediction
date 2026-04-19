"use client";

import React, { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { useRouter } from 'next/navigation';
import styles from './Register.module.css';

export default function Register() {
  const { user, updateHospital, hospitals, refreshHospitals } = useApp();
  const router = useRouter();

  const myHospital = hospitals.find(h => h.id === user?.hospitalId);

  const [formData, setFormData] = useState({
    name: '',
    location: '',
    contact: '',
    totalBeds: '',
    totalIcuBeds: '',
    availableDoctors: '',
    specialization: '',
    emergencyReady: false,
  });

  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Pre-fill from existing hospital data if available
  useEffect(() => {
    if (myHospital) {
      setFormData({
        name: myHospital.name || '',
        location: myHospital.location || '',
        contact: myHospital.contact || '',
        totalBeds: String(myHospital.totalBeds || ''),
        totalIcuBeds: String(myHospital.totalIcuBeds || ''),
        availableDoctors: String(myHospital.availableDoctors || ''),
        specialization: myHospital.specialization || '',
        emergencyReady: myHospital.emergencyReady || false,
      });
      if (myHospital.lat) setLat(myHospital.lat);
      if (myHospital.lng) setLng(myHospital.lng);
    }
  }, [myHospital?.id]);

  // ── Auto-detect GPS location ──────────────────────────────────────────────
  const detectLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation not supported by your browser.');
      return;
    }
    setLocLoading(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setLat(latitude);
        setLng(longitude);

        // Reverse-geocode using Nominatim (free, no key)
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data = await res.json();
          const addr = data.address;
          // Build human-readable address
          const parts = [
            addr.road || addr.pedestrian || addr.suburb,
            addr.suburb || addr.neighbourhood,
            addr.city || addr.town || addr.village || addr.county,
            addr.state,
          ].filter(Boolean);
          const address = parts.join(', ') || data.display_name;
          setFormData(prev => ({ ...prev, location: address }));
        } catch {
          // Still set coords even if reverse-geocode fails
          setFormData(prev => ({
            ...prev,
            location: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
          }));
        } finally {
          setLocLoading(false);
        }
      },
      (err) => {
        setLocLoading(false);
        setLocError(
          err.code === 1
            ? 'Location permission denied. Please allow access and try again.'
            : 'Could not get your location. Please type the address manually.'
        );
      },
      { timeout: 10000 }
    );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myHospital || !user?.hospitalId) {
      setSaveError('No hospital linked to your account. Please contact support.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await updateHospital(user.hospitalId, {
        name: formData.name,
        location: formData.location,
        contact: formData.contact,
        lat: lat ?? myHospital.lat,
        lng: lng ?? myHospital.lng,
        totalBeds: parseInt(formData.totalBeds) || 0,
        availableBeds: parseInt(formData.totalBeds) || 0,
        totalIcuBeds: parseInt(formData.totalIcuBeds) || 0,
        availableIcuBeds: parseInt(formData.totalIcuBeds) || 0,
        availableDoctors: parseInt(formData.availableDoctors) || 0,
        specialization: formData.specialization,
        emergencyReady: formData.emergencyReady,
      });
      await refreshHospitals();
      setSubmitted(true);
      setTimeout(() => router.push('/dashboard'), 2000);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to save. Make sure the backend is running.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <h2>🏥 Hospital Profile Setup</h2>
          <p>
            {myHospital
              ? `Editing profile for ${myHospital.name} — visible to all patients on MediRoute.`
              : 'Complete your hospital registration to appear in patient searches.'}
          </p>
        </div>

        {submitted ? (
          <div className={styles.successMessage}>
            <div className={styles.successIcon}>✅</div>
            <h3>Profile Saved!</h3>
            <p>Your hospital is now live — patients can find and book appointments. Redirecting to dashboard...</p>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit}>

            {/* Hospital Name */}
            <div className={styles.formGroup}>
              <label>Hospital Name</label>
              <input
                required
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. City General Hospital"
              />
            </div>

            {/* Location with GPS button */}
            <div className={styles.formGroup}>
              <label>Location / Address</label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <input
                  required
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. 123 Health Ave, Mumbai"
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={locLoading}
                  style={{
                    padding: '0 1.25rem',
                    background: locLoading ? 'var(--surface-container-high)' : 'var(--primary)',
                    color: locLoading ? 'var(--on-surface-variant)' : 'var(--on-primary)',
                    borderRadius: '1rem',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    transition: 'all 0.2s',
                    boxShadow: locLoading ? 'none' : '0 6px 16px var(--primary-glow)',
                  }}
                >
                  {locLoading ? '⏳ Detecting...' : '📍 Use My GPS'}
                </button>
              </div>

              {locError && (
                <p style={{ color: 'var(--error)', fontSize: '0.78rem', fontWeight: 700, marginTop: '0.4rem' }}>
                  ⚠️ {locError}
                </p>
              )}
              {lat && lng && (
                <p style={{ color: 'var(--tertiary)', fontSize: '0.75rem', fontWeight: 700, marginTop: '0.4rem', fontFamily: 'var(--font-mono)' }}>
                  ✅ GPS captured: {lat.toFixed(5)}°N, {lng.toFixed(5)}°E — this will be used for AI distance scoring
                </p>
              )}
            </div>

            <div className={styles.row}>
              <div className={styles.formGroup}>
                <label>Contact Number</label>
                <input
                  required
                  type="tel"
                  name="contact"
                  value={formData.contact}
                  onChange={handleChange}
                  placeholder="e.g. 022 1234 5678"
                />
              </div>
              <div className={styles.formGroup}>
                <label>Specialization(s)</label>
                <input
                  required
                  type="text"
                  name="specialization"
                  value={formData.specialization}
                  onChange={handleChange}
                  placeholder="e.g. Cardiology, Oncology, Trauma"
                />
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.formGroup}>
                <label>Total General Beds</label>
                <input required type="number" min="0" name="totalBeds" value={formData.totalBeds} onChange={handleChange} placeholder="e.g. 200" />
              </div>
              <div className={styles.formGroup}>
                <label>Total ICU Beds</label>
                <input required type="number" min="0" name="totalIcuBeds" value={formData.totalIcuBeds} onChange={handleChange} placeholder="e.g. 30" />
              </div>
              <div className={styles.formGroup}>
                <label>Doctors On Call</label>
                <input required type="number" min="0" name="availableDoctors" value={formData.availableDoctors} onChange={handleChange} placeholder="e.g. 25" />
              </div>
            </div>

            <div className={styles.checkboxGroup}>
              <input
                type="checkbox"
                id="emergencyReady"
                name="emergencyReady"
                checked={formData.emergencyReady}
                onChange={handleChange}
              />
              <label htmlFor="emergencyReady">This hospital has a 24/7 Emergency Facility</label>
            </div>

            {saveError && (
              <div style={{ background: 'rgba(186,26,26,0.08)', color: 'var(--error)', padding: '1rem 1.5rem', borderRadius: '1rem', fontWeight: 700, fontSize: '0.9rem' }}>
                ⚠️ {saveError}
              </div>
            )}

            <button type="submit" className={styles.submitBtn} disabled={saving}>
              {saving ? '⏳ Saving...' : myHospital ? '💾 Save Profile' : 'Register Hospital'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
