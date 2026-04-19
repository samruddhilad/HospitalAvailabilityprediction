"use client";

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useApp } from '@/contexts/AppContext';
import { useRouter } from 'next/navigation';
import styles from './Search.module.css';

interface Hospital {
  id: string; name: string; location: string;
  specialties: string[]; distance: string;
  beds: { icu: { total: number; occupied: number }; general: { total: number; occupied: number } };
}

function bedColor(avail: number, total: number) {
  const ratio = avail / total;
  if (ratio > 0.25) return styles.ok;
  if (ratio > 0.05) return styles.warn;
  return styles.crit;
}

export default function SearchPage() {
  const { user } = useApp();
  const router = useRouter();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [filtered, setFiltered]   = useState<Hospital[]>([]);
  const [query, setQuery]         = useState('');
  const [loading, setLoading]     = useState(true);

  // booking modal state
  const [target, setTarget]   = useState<Hospital | null>(null);
  const [date, setDate]       = useState('');
  const [time, setTime]       = useState('');
  const [reason, setReason]   = useState('');
  const [bookState, setBookState] = useState<'idle'|'loading'|'success'|'error'>('idle');
  const [bookError, setBookError] = useState('');

  useEffect(() => {
    if (!user) { router.push('/login'); return; }
    api.getHospitals()
      .then(d => { setHospitals(d); setFiltered(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, router]);

  const handleSearch = (q: string) => {
    setQuery(q);
    if (!q.trim()) { setFiltered(hospitals); return; }
    const lq = q.toLowerCase();
    setFiltered(hospitals.filter(h =>
      h.name.toLowerCase().includes(lq) ||
      h.location.toLowerCase().includes(lq) ||
      h.specialties.some(s => s.toLowerCase().includes(lq))
    ));
  };

  const openModal = (h: Hospital) => {
    setTarget(h);
    setDate(''); setTime(''); setReason('');
    setBookState('idle'); setBookError('');
  };

  const closeModal = () => {
    setTarget(null);
    setBookState('idle');
  };

  const submitBooking = async () => {
    if (!user || !target) return;
    if (!date || !time || !reason.trim()) { setBookError('Please fill in all fields.'); return; }
    setBookState('loading'); setBookError('');
    try {
      await api.createAppointment({
        patientId: user.id, patientName: user.name,
        hospitalId: target.id, hospitalName: target.name,
        date, time, reason,
      });
      setBookState('success');
      setTimeout(closeModal, 2500);
    } catch (e: any) {
      setBookState('error');
      setBookError(e.message || 'Booking failed. Please try again.');
    }
  };

  if (loading) return <div className={styles.page} style={{ padding: '40px', color: 'var(--on_surface_variant)' }}>Loading hospitals…</div>;

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.hero}>
        <div className={styles.heroLabel}>🔍 Hospital Search</div>
        <h1 className={styles.heroTitle}>Find the Right Facility</h1>
        <p className={styles.heroSubtitle}>Search by name, location or specialty — see live bed availability.</p>
      </div>

      {/* Search */}
      <div className={styles.searchRow}>
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search hospitals, specialties…"
            value={query}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      <div className={styles.list}>
        {filtered.length === 0 && (
          <div className={styles.noResults}>No hospitals match your search. Try a different term.</div>
        )}
        {filtered.map(h => {
          const icuAvail = h.beds.icu.total - h.beds.icu.occupied;
          const genAvail = h.beds.general.total - h.beds.general.occupied;
          return (
            <div key={h.id} className={styles.card}>
              <div className={styles.cardLeft}>
                <div className={styles.cardIconRow}>
                  <div className={styles.hIcon}>🏥</div>
                  <div>
                    <div className={styles.hName}>{h.name}</div>
                    <div className={styles.hLocation}>📍 {h.location}</div>
                  </div>
                </div>
                <div className={styles.tags}>
                  {h.specialties.map(s => <span key={s} className={styles.tag}>{s}</span>)}
                </div>
                <div className={styles.beds}>
                  <div className={styles.bedItem}>
                    <span className={styles.bedLabel}>ICU Beds</span>
                    <span className={`${styles.bedValue} ${bedColor(icuAvail, h.beds.icu.total)}`}>
                      {icuAvail}
                    </span>
                    <span className={styles.bedSub}>of {h.beds.icu.total} available</span>
                  </div>
                  <div className={styles.bedItem}>
                    <span className={styles.bedLabel}>General Ward</span>
                    <span className={`${styles.bedValue} ${bedColor(genAvail, h.beds.general.total)}`}>
                      {genAvail}
                    </span>
                    <span className={styles.bedSub}>of {h.beds.general.total} available</span>
                  </div>
                </div>
              </div>
              <div className={styles.cardRight}>
                <div className={styles.distancePill}>📍 {h.distance}</div>
                <button className={styles.bookBtn} onClick={() => openModal(h)}>
                  Book Appointment →
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Booking Modal */}
      {target && (
        <div className={styles.overlay} onClick={e => { if (e.target === e.currentTarget) closeModal(); }}>
          <div className={styles.modal}>
            {bookState === 'success' ? (
              <div className={styles.successState}>
                <div className={styles.successIcon}>🎉</div>
                <div className={styles.successTitle}>Booking Confirmed!</div>
                <div className={styles.successSub}>
                  Your request has been sent to {target.name}. You'll hear back shortly.
                </div>
              </div>
            ) : (
              <>
                <div className={styles.modalHeader}>
                  <div className={styles.modalTitle}>Book Appointment</div>
                  <div className={styles.modalSub}>{target.name}</div>
                </div>

                {bookError && (
                  <div style={{ color: 'var(--error)', fontSize: '0.88rem', marginBottom: '16px',
                    background: 'color-mix(in srgb, var(--error) 8%, transparent)',
                    padding: '10px 14px', borderRadius: 'var(--radius-md)' }}>
                    ⚠️ {bookError}
                  </div>
                )}

                <div className={styles.field}>
                  <label>Date</label>
                  <input type="date" value={date} onChange={e => setDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]} />
                </div>
                <div className={styles.field}>
                  <label>Preferred Time</label>
                  <input type="time" value={time} onChange={e => setTime(e.target.value)} />
                </div>
                <div className={styles.field}>
                  <label>Reason for Visit</label>
                  <input type="text" placeholder="e.g. Cardiac consultation, follow-up…"
                    value={reason} onChange={e => setReason(e.target.value)} />
                </div>

                <div className={styles.modalActions}>
                  <button className={styles.btnCancel} onClick={closeModal}>Cancel</button>
                  <button className={styles.btnConfirm} onClick={submitBooking} disabled={bookState === 'loading'}>
                    {bookState === 'loading' ? 'Booking…' : 'Confirm Booking'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
