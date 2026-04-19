"use client";

import React, { useState, useEffect } from 'react';
import { useApp, Hospital } from '@/contexts/AppContext';
import { api } from '@/lib/api';
import styles from './Search.module.css';

// ─── Types ────────────────────────────────────────────────────────────────────
interface NearbyHospital {
  id: number;
  name: string;
  lat: number;
  lon: number;
  distanceKm: number;
  address?: string;
}

interface AIRecommendation extends Hospital {
  distanceKm: number;
  aiScore: number;
  recommendation: string;
  scoreBreakdown: {
    distance: number;
    bedAvailability: number;
    icuAvailability: number;
    emergency: number;
    specialization: number;
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getStatus(h: Hospital) {
  const pct = h.totalBeds > 0 ? (h.availableBeds / h.totalBeds) * 100 : 0;
  if (pct > 30) return 'Available';
  if (pct > 5)  return 'Limited';
  return 'Full';
}

function statusClass(status: string, s: any) {
  if (status === 'Available') return s.statusGreen;
  if (status === 'Limited')   return s.statusYellow;
  return s.statusRed;
}

function ScoreBar({ label, value, max = 40, color }: { label: string; value: number; max?: number; color: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div style={{ marginBottom: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontWeight: 700, color: 'var(--on-surface-variant)', marginBottom: '0.25rem' }}>
        <span>{label}</span>
        <span style={{ fontFamily: 'var(--font-mono)' }}>{value.toFixed(1)} / {max}</span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: 'var(--surface-container-high)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.8s ease' }} />
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function SearchHospital() {
  const { user, hospitals, loadingHospitals, bookAppointment, refreshHospitals } = useApp();

  // Filters
  const [search, setSearch]       = useState('');
  const [filterSpec, setFilterSpec] = useState('');
  const [filterEmg, setFilterEmg]   = useState(false);

  // Nearby (OSM)
  const [locLoading, setLocLoading]   = useState(false);
  const [locError, setLocError]       = useState('');
  const [userCoords, setUserCoords]   = useState<{ lat: number; lon: number } | null>(null);
  const [nearbyHospitals, setNearbyHospitals] = useState<NearbyHospital[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [mapUrl, setMapUrl] = useState(
    'https://www.openstreetmap.org/export/embed.html?bbox=72.7,18.9,73.0,19.2&layer=mapnik'
  );

  // AI Recommendations
  const [aiRecs, setAiRecs] = useState<AIRecommendation[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSpec, setAiSpec] = useState('');
  const [aiCoordsUsed, setAiCoordsUsed] = useState<{ lat: number; lon: number } | null>(null);
  const [expandedRec, setExpandedRec] = useState<string | null>(null);

  // Register nearby hospital modal
  const [registerTarget, setRegisterTarget] = useState<NearbyHospital | null>(null);
  const [regForm, setRegForm] = useState({ contact: '', totalBeds: '', totalIcuBeds: '', availableDoctors: '', specialization: 'General', emergencyReady: false });
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');

  // Booking modal
  const [bookingHospital, setBookingHospital] = useState<Hospital | null>(null);
  const [bookDate,   setBookDate]   = useState('');
  const [bookTime,   setBookTime]   = useState('');
  const [bookReason, setBookReason] = useState('');
  const [bookLoading, setBookLoading] = useState(false);
  const [bookSuccess, setBookSuccess] = useState('');

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // ── Geolocation + Overpass ──────────────────────────────────────────────────
  const findNearby = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser.');
      return;
    }
    setLocLoading(true);
    setLocError('');
    setNearbyHospitals([]);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setUserCoords({ lat, lon });

        const delta = 0.05;
        setMapUrl(
          `https://www.openstreetmap.org/export/embed.html?bbox=${lon - delta},${lat - delta},${lon + delta},${lat + delta}&layer=mapnik&marker=${lat},${lon}`
        );

        setLocLoading(false);
        setNearbyLoading(true);

        try {
          const radius = 10000;
          const query = `[out:json][timeout:25];
(
  node["amenity"="hospital"](around:${radius},${lat},${lon});
  way["amenity"="hospital"](around:${radius},${lat},${lon});
  relation["amenity"="hospital"](around:${radius},${lat},${lon});
  node["amenity"="clinic"](around:${radius},${lat},${lon});
  way["amenity"="clinic"](around:${radius},${lat},${lon});
);
out center 20;`;

          // Try multiple Overpass mirrors in order — fall back if one fails/rate-limits
          const OVERPASS_MIRRORS = [
            'https://overpass-api.de/api/interpreter',
            'https://overpass.kumi.systems/api/interpreter',
            'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
          ];

          let data: any = null;
          let lastError = '';
          for (const mirror of OVERPASS_MIRRORS) {
            try {
              const controller = new AbortController();
              const timer = setTimeout(() => controller.abort(), 12000);
              const res = await fetch(
                `${mirror}?data=${encodeURIComponent(query)}`,
                { signal: controller.signal }
              );
              clearTimeout(timer);
              if (!res.ok) throw new Error(`HTTP ${res.status}`);
              data = await res.json();
              break; // success — stop trying mirrors
            } catch (e: any) {
              lastError = e.message;
              // continue to next mirror
            }
          }
          if (!data) throw new Error(lastError || 'All Overpass mirrors failed.');

          const results: NearbyHospital[] = (data.elements ?? [])
            .map((el: any) => {
              const elLat = el.lat ?? el.center?.lat;
              const elLon = el.lon ?? el.center?.lon;
              if (!elLat || !elLon) return null;
              return {
                id:   el.id,
                name: el.tags?.name || el.tags?.['name:en'] || 'Unnamed Hospital',
                lat:  elLat,
                lon:  elLon,
                distanceKm: haversineKm(lat, lon, elLat, elLon),
                address: [
                  el.tags?.['addr:street'],
                  el.tags?.['addr:suburb'],
                  el.tags?.['addr:city'],
                ].filter(Boolean).join(', '),
              };
            })
            .filter(Boolean)
            .sort((a: NearbyHospital, b: NearbyHospital) => a.distanceKm - b.distanceKm)
            .slice(0, 10);

          setNearbyHospitals(results);
        } catch {
          setLocError('Could not fetch nearby hospitals. Check your internet connection.');
        } finally {
          setNearbyLoading(false);
        }
      },
      (err) => {
        setLocLoading(false);
        setLocError(
          err.code === 1
            ? 'Location permission denied. Please allow location access in your browser.'
            : 'Could not get your location. Please try again.'
        );
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  };

  // ── AI Model Recommendation ─────────────────────────────────────────────────
  const runAiRecommend = () => {
    if (!navigator.geolocation) {
      setAiError('Geolocation not supported. Cannot determine your location.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    setAiRecs([]);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setAiCoordsUsed({ lat, lon });
        try {
          const results = await api.recommendHospitals(lat, lon, aiSpec, 8);
          setAiRecs(results);
        } catch (e: any) {
          setAiError(e.message || 'AI recommendation failed. Make sure the backend is running.');
        } finally {
          setAiLoading(false);
        }
      },
      (err) => {
        setAiLoading(false);
        setAiError(
          err.code === 1
            ? 'Location permission denied.'
            : 'Could not get your location.'
        );
      },
      { timeout: 10000 }
    );
  };

  // ── Register an OSM-found hospital into the system ──────────────────────────
  const openRegisterModal = (h: NearbyHospital) => {
    setRegisterTarget(h);
    setRegForm({ contact: '', totalBeds: '', totalIcuBeds: '', availableDoctors: '', specialization: 'General', emergencyReady: false });
    setRegError('');
  };

  const handleRegisterHospital = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerTarget) return;
    setRegLoading(true);
    setRegError('');
    try {
      const created = await api.createHospital({
        name: registerTarget.name,
        location: registerTarget.address || `${registerTarget.lat.toFixed(4)}°N, ${registerTarget.lon.toFixed(4)}°E`,
        contact: regForm.contact,
        lat: registerTarget.lat,
        lng: registerTarget.lon,
        totalBeds: parseInt(regForm.totalBeds) || 0,
        availableBeds: parseInt(regForm.totalBeds) || 0,
        totalIcuBeds: parseInt(regForm.totalIcuBeds) || 0,
        availableIcuBeds: parseInt(regForm.totalIcuBeds) || 0,
        availableDoctors: parseInt(regForm.availableDoctors) || 0,
        specialization: regForm.specialization,
        emergencyReady: regForm.emergencyReady,
      });
      await refreshHospitals();
      setRegisterTarget(null);
      // Immediately open booking modal for the newly registered hospital
      setBookingHospital(created as Hospital);
    } catch (err: any) {
      setRegError(err.message || 'Failed to register. Is the backend running?');
    } finally {
      setRegLoading(false);
    }
  };

  // ── Booking ─────────────────────────────────────────────────────────────────
  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingHospital || !user) return;
    setBookLoading(true);
    try {
      await bookAppointment({
        patientId: user.id,
        patientName: user.name,
        hospitalId: bookingHospital.id,
        hospitalName: bookingHospital.name,
        date: bookDate,
        time: bookTime,
        reason: bookReason,
      });
      setBookSuccess(`Appointment request sent to ${bookingHospital.name}!`);
      setBookDate(''); setBookTime(''); setBookReason('');
      setTimeout(() => { setBookSuccess(''); setBookingHospital(null); }, 3000);
    } catch (err: any) {
      alert(err.message || 'Booking failed');
    } finally {
      setBookLoading(false);
    }
  };

  // ── Filter (registered hospitals) ──────────────────────────────────────────
  const filtered = hospitals.filter(h => {
    const matchSearch = search === '' ||
      h.name.toLowerCase().includes(search.toLowerCase()) ||
      h.location.toLowerCase().includes(search.toLowerCase());
    const matchSpec   = filterSpec ? h.specialization.toLowerCase().includes(filterSpec.toLowerCase()) : true;
    const matchEmg    = filterEmg ? h.emergencyReady : true;
    return matchSearch && matchSpec && matchEmg;
  });

  const recommendationColor = (rec: string) =>
    rec === 'Best Match' ? '#22c55e' : rec === 'Good Option' ? '#f59e0b' : '#94a3b8';

  // ─── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Find a Hospital</h2>
        <p>Browse registered hospitals, locate the nearest one, or let our AI model recommend the best option for you.</p>
      </div>

      {/* ── AI Model Recommender ── */}
      <div className={styles.nearbyPanel} style={{ borderColor: 'rgba(var(--primary-hsl), 0.3)', background: 'linear-gradient(135deg, var(--surface-container-low) 0%, rgba(var(--primary-hsl,99,102,241),0.05) 100%)' }}>
        <div className={styles.nearbyHeader}>
          <div>
            <h3>🤖 AI Hospital Recommender</h3>
            <p>Our scoring model ranks registered hospitals by distance, bed availability, ICU capacity, emergency readiness, and your specialization need.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'flex-end', flexShrink: 0 }}>
            <input
              type="text"
              placeholder="Specialization (optional, e.g. Cardiology)"
              value={aiSpec}
              onChange={e => setAiSpec(e.target.value)}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '1rem',
                border: '1px solid var(--outline-variant)',
                background: 'var(--surface-container-lowest)',
                color: 'var(--on-surface)',
                fontSize: '0.85rem',
                width: '280px',
                fontFamily: 'var(--font-mono)',
              }}
            />
            <button
              className={styles.locateBtn}
              onClick={runAiRecommend}
              disabled={aiLoading}
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', boxShadow: '0 8px 20px rgba(99,102,241,0.4)' }}
            >
              {aiLoading ? '⏳ Analysing...' : '🤖 Recommend Hospitals'}
            </button>
          </div>
        </div>

        {aiError && <div className={styles.locError}>⚠️ {aiError}</div>}

        {aiCoordsUsed && (
          <p className={styles.coordsNote}>
            📍 Using your location: {aiCoordsUsed.lat.toFixed(4)}°N, {aiCoordsUsed.lon.toFixed(4)}°E — scoring {aiRecs.length} hospitals
          </p>
        )}

        {aiRecs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {aiRecs.map((h, i) => {
              const isExpanded = expandedRec === h.id;
              const recColor = recommendationColor(h.recommendation);
              return (
                <div
                  key={h.id}
                  style={{
                    background: 'var(--surface-container-lowest)',
                    borderRadius: '1.5rem',
                    border: `1px solid ${i === 0 ? 'rgba(99,102,241,0.5)' : 'var(--outline-variant)'}`,
                    overflow: 'hidden',
                    boxShadow: i === 0 ? '0 0 0 2px rgba(99,102,241,0.15)' : 'none',
                    transition: 'all 0.3s ease',
                  }}
                >
                  {/* Card header */}
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem 1.5rem', cursor: 'pointer' }}
                    onClick={() => setExpandedRec(isExpanded ? null : h.id)}
                  >
                    {/* Rank */}
                    <div style={{
                      width: 42, height: 42, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: i === 0 ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'var(--surface-container-high)',
                      color: i === 0 ? '#fff' : 'var(--on-surface-variant)',
                      fontWeight: 900, fontSize: '0.9rem', fontFamily: 'var(--font-mono)'
                    }}>
                      #{i + 1}
                    </div>
                    {/* Info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: '1rem', letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {h.name}
                        {i === 0 && <span style={{ fontSize: '0.65rem', fontWeight: 800, background: '#6366f1', color: '#fff', padding: '0.2rem 0.6rem', borderRadius: 99, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Top Pick</span>}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--on-surface-variant)', marginTop: 2 }}>{h.location}</div>
                    </div>
                    {/* Score */}
                    <div style={{ textAlign: 'center', flexShrink: 0 }}>
                      <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'var(--font-mono)', color: '#6366f1', lineHeight: 1 }}>{h.aiScore}</div>
                      <div style={{ fontSize: '0.6rem', textTransform: 'uppercase', color: 'var(--on-surface-variant)', fontWeight: 700, letterSpacing: '0.05em' }}>AI Score</div>
                    </div>
                    {/* Recommendation badge */}
                    <span style={{ padding: '0.35rem 1rem', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800, background: `${recColor}20`, color: recColor, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.04em', flexShrink: 0 }}>
                      {h.recommendation}
                    </span>
                    {/* Distance */}
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.85rem', color: 'var(--on-surface-variant)', flexShrink: 0 }}>
                      {h.distanceKm} km
                    </div>
                    {/* Expand arrow */}
                    <div style={{ fontSize: '1rem', color: 'var(--on-surface-variant)', transition: 'transform 0.3s', transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', flexShrink: 0 }}>▾</div>
                  </div>

                  {/* Expanded breakdown */}
                  {isExpanded && (
                    <div style={{ padding: '0 1.5rem 1.5rem', borderTop: '1px solid var(--outline-variant)' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', paddingTop: '1.25rem' }}>
                        <div>
                          <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '1rem' }}>Score Breakdown</div>
                          <ScoreBar label="📍 Distance" value={h.scoreBreakdown.distance} max={40} color="#6366f1" />
                          <ScoreBar label="🛏️ Bed Availability" value={h.scoreBreakdown.bedAvailability} max={25} color="#22c55e" />
                          <ScoreBar label="🏥 ICU Availability" value={h.scoreBreakdown.icuAvailability} max={20} color="#06b6d4" />
                          <ScoreBar label="🚨 Emergency Ready" value={h.scoreBreakdown.emergency} max={10} color="#f59e0b" />
                          <ScoreBar label="🔬 Specialization" value={h.scoreBreakdown.specialization} max={5} color="#ec4899" />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '1rem' }}>Hospital Details</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                            <div>🛏️ Beds: <strong>{h.availableBeds}/{h.totalBeds}</strong> available</div>
                            <div>🏥 ICU: <strong>{h.availableIcuBeds}/{h.totalIcuBeds}</strong> available</div>
                            <div>👨‍⚕️ Doctors: <strong>{h.availableDoctors}</strong></div>
                            <div>🔬 Specializations: <strong>{h.specialization}</strong></div>
                            <div>🚨 Emergency: <strong>{h.emergencyReady ? 'Ready' : 'Not Available'}</strong></div>
                            {h.contact && <div>📞 Contact: <strong>{h.contact}</strong></div>}
                          </div>
                          <button
                            onClick={() => setBookingHospital(h as unknown as Hospital)}
                            style={{
                              marginTop: '1.25rem', width: '100%', padding: '1rem',
                              background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                              color: '#fff', borderRadius: '1rem', fontWeight: 800, fontSize: '0.9rem',
                              boxShadow: '0 8px 20px rgba(99,102,241,0.3)',
                            }}
                          >
                            Book Appointment →
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Nearest Hospital Finder (OSM) ── */}
      <div className={styles.nearbyPanel}>
        <div className={styles.nearbyHeader}>
          <div>
            <h3>🗺️ Nearest Hospital Finder</h3>
            <p>Uses your GPS + OpenStreetMap to find real hospitals near you — no paid API.</p>
          </div>
          <button
            className={styles.locateBtn}
            onClick={findNearby}
            disabled={locLoading || nearbyLoading}
          >
            {locLoading || nearbyLoading ? '⏳ Locating...' : '📍 Find Nearest Hospitals'}
          </button>
        </div>

        {locError && (
          <div className={styles.locError}>⚠️ {locError}</div>
        )}

        {userCoords && (
          <p className={styles.coordsNote}>
            📍 Your location: {userCoords.lat.toFixed(4)}°N, {userCoords.lon.toFixed(4)}°E
          </p>
        )}

        {nearbyLoading && (
          <p className={styles.loadingNote}>Searching OpenStreetMap for hospitals near you...</p>
        )}

        {nearbyHospitals.length > 0 && (
          <div className={styles.nearbyList}>
            {nearbyHospitals.map((h, i) => {
              // Check if this OSM hospital is already in our registered DB (by name similarity)
              const alreadyRegistered = hospitals.find(
                rh => rh.name.toLowerCase().includes(h.name.toLowerCase().slice(0, 8)) ||
                      h.name.toLowerCase().includes(rh.name.toLowerCase().slice(0, 8))
              );
              return (
                <div key={h.id} className={styles.nearbyCard}>
                  <div className={styles.nearbyRank}>#{i + 1}</div>
                  <div className={styles.nearbyInfo}>
                    <strong>{h.name}</strong>
                    {h.address && <span className={styles.nearbyAddress}>{h.address}</span>}
                  </div>
                  <span className={styles.nearbyDist}>{h.distanceKm.toFixed(1)} km</span>
                  <a
                    href={`https://www.openstreetmap.org/directions?from=&to=${h.lat}%2C${h.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.directionsBtn}
                  >
                    Directions →
                  </a>
                  {alreadyRegistered ? (
                    <button
                      onClick={() => setBookingHospital(alreadyRegistered)}
                      style={{
                        padding: '0.5rem 1rem', background: 'var(--primary)', color: 'var(--on-primary)',
                        borderRadius: '0.75rem', fontWeight: 800, fontSize: '0.78rem', flexShrink: 0,
                        boxShadow: '0 4px 12px var(--primary-glow)',
                      }}
                    >
                      📋 Book
                    </button>
                  ) : (
                    <button
                      onClick={() => openRegisterModal(h)}
                      style={{
                        padding: '0.5rem 1rem',
                        background: 'linear-gradient(135deg,#10b981,#059669)',
                        color: '#fff', borderRadius: '0.75rem', fontWeight: 800, fontSize: '0.78rem',
                        flexShrink: 0, boxShadow: '0 4px 12px rgba(16,185,129,0.35)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      🏥 Register
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Map ── */}
      <div className={styles.mapContainer}>
        <iframe
          key={mapUrl}
          className={styles.mapIframe}
          src={mapUrl}
          title="Hospital Location Map"
          loading="lazy"
        />
        {filtered.length > 0 && (
          <div className={styles.mapFloatCard}>
            <span className={styles.routeBadge}>AI Routing</span>
            <h4>{filtered[0].name}</h4>
            <p>{filtered[0].availableBeds} beds available · {filtered[0].specialization.split(',')[0]}</p>
            <button className={styles.navBtn} onClick={() => setBookingHospital(filtered[0])}>
              Book Appointment →
            </button>
          </div>
        )}
      </div>

      {/* ── Search + Table ── */}
      <div className={styles.layoutColumns}>
        <div className={styles.filterBase}>
          <h3>Filter</h3>
          <div className={styles.formGroup}>
            <label>Search Hospital</label>
            <input
              type="text"
              placeholder="Name or city..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label>Specialization</label>
            <input
              type="text"
              placeholder="e.g. Cardiology, Oncology"
              value={filterSpec}
              onChange={e => setFilterSpec(e.target.value)}
            />
          </div>
          <div className={styles.formGroup}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={filterEmg}
                onChange={e => setFilterEmg(e.target.checked)}
                style={{ width: 18, height: 18, accentColor: 'var(--primary)' }}
              />
              Emergency Ready Only
            </label>
          </div>
        </div>

        <div className={styles.resultsBase}>
          <div className={styles.tableResponsive}>
            {loadingHospitals ? (
              <p style={{ padding: '2rem', color: 'var(--on-surface-variant)' }}>Loading hospitals...</p>
            ) : (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Hospital</th>
                    <th>Beds</th>
                    <th>ICU</th>
                    <th>Doctors</th>
                    <th>Status</th>
                    <th>Book</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(h => {
                    const status = getStatus(h);
                    return (
                      <tr key={h.id}>
                        <td>
                          <div className={styles.hospName}>
                            {h.emergencyReady && <span className={styles.emgIcon}>🚨</span>}
                            <div>
                              <strong>{h.name}</strong>
                              <div style={{ fontSize: '0.72rem', color: 'var(--on-surface-variant)', marginTop: 2 }}>
                                {h.location}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className={styles.mono}>{h.availableBeds}/{h.totalBeds}</td>
                        <td className={styles.mono}>{h.availableIcuBeds}/{h.totalIcuBeds}</td>
                        <td className={styles.mono}>{h.availableDoctors}</td>
                        <td>
                          <span className={`${styles.statusBadge} ${statusClass(status, styles)}`}>{status}</span>
                        </td>
                        <td>
                          <button
                            onClick={() => setBookingHospital(h)}
                            style={{
                              padding: '0.5rem 1.1rem',
                              background: 'var(--primary)',
                              color: 'var(--on-primary)',
                              borderRadius: '0.75rem',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            Book
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: 'var(--on-surface-variant)' }}>
                        No hospitals match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* ── Booking Modal ── */}
      {bookingHospital && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '1rem' }}>
          <div style={{ background: 'var(--surface)', borderRadius: '2.5rem', padding: '3rem', width: '100%', maxWidth: '520px', boxShadow: 'var(--shadow-bloom)' }}>
            {bookSuccess ? (
              <div style={{ textAlign: 'center', padding: '2rem' }}>
                <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Appointment Requested!</h3>
                <p style={{ color: 'var(--on-surface-variant)' }}>{bookSuccess}</p>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '2rem' }}>
                  <h3 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em', marginBottom: '0.4rem' }}>Book Appointment</h3>
                  <p style={{ color: 'var(--on-surface-variant)' }}>{bookingHospital.name}</p>
                </div>
                <form onSubmit={handleBook} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>Date</label>
                      <input type="date" required value={bookDate} onChange={e => setBookDate(e.target.value)} min={mounted ? new Date().toISOString().split('T')[0] : ''}
                        style={{ width: '100%', padding: '1rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontFamily: 'var(--font-mono)' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>Time</label>
                      <select required value={bookTime} onChange={e => setBookTime(e.target.value)}
                        style={{ width: '100%', padding: '1rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontFamily: 'var(--font-mono)' }}>
                        <option value="">Select time</option>
                        {['9:00 AM','10:00 AM','11:00 AM','12:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM'].map(t => <option key={t} value={t}>{t}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>Reason for Visit</label>
                    <input type="text" required placeholder="e.g. Routine checkup, Chest pain" value={bookReason} onChange={e => setBookReason(e.target.value)}
                      style={{ width: '100%', padding: '1rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)' }} />
                  </div>
                  <div style={{ display: 'flex', gap: '1rem' }}>
                    <button type="button" onClick={() => setBookingHospital(null)}
                      style={{ flex: 1, padding: '1.25rem', borderRadius: '1.25rem', background: 'var(--surface-container-low)', color: 'var(--on-surface-variant)', fontWeight: 700 }}>
                      Cancel
                    </button>
                    <button type="submit" disabled={bookLoading}
                      style={{ flex: 2, padding: '1.25rem', borderRadius: '1.25rem', background: 'var(--primary)', color: 'var(--on-primary)', fontWeight: 800, fontSize: '1rem', boxShadow: '0 10px 25px var(--primary-glow)' }}>
                      {bookLoading ? 'Sending...' : 'Confirm Appointment →'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Register Hospital Modal ── */}
      {registerTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '1rem' }}>
          <div style={{ background: 'var(--surface)', borderRadius: '2.5rem', padding: '2.5rem', width: '100%', maxWidth: '560px', boxShadow: 'var(--shadow-bloom)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ marginBottom: '1.5rem' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 1rem', background: 'rgba(16,185,129,0.12)', color: '#10b981', borderRadius: 99, fontSize: '0.7rem', fontWeight: 800, fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
                🏥 Register New Hospital
              </div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, letterSpacing: '-0.03em', marginBottom: '0.4rem' }}>{registerTarget.name}</h3>
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.85rem' }}>
                📍 {registerTarget.address || `${registerTarget.lat.toFixed(4)}°N, ${registerTarget.lon.toFixed(4)}°E`} · {registerTarget.distanceKm.toFixed(1)} km away
              </p>
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8rem', marginTop: '0.5rem', fontStyle: 'italic' }}>
                Fill in the details below to add this hospital to MediRoute. The admin can update availability later.
              </p>
            </div>

            <form onSubmit={handleRegisterHospital} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>Contact Number</label>
                <input
                  type="tel"
                  placeholder="e.g. 022 1234 5678"
                  value={regForm.contact}
                  onChange={e => setRegForm(f => ({ ...f, contact: e.target.value }))}
                  style={{ width: '100%', padding: '0.9rem 1.25rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontSize: '0.9rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}>Specialization</label>
                <input
                  type="text"
                  placeholder="e.g. Cardiology, General Medicine"
                  value={regForm.specialization}
                  onChange={e => setRegForm(f => ({ ...f, specialization: e.target.value }))}
                  style={{ width: '100%', padding: '0.9rem 1.25rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontSize: '0.9rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '0.4rem' }}>Total Beds</label>
                  <input type="number" min="0" placeholder="0" value={regForm.totalBeds}
                    onChange={e => setRegForm(f => ({ ...f, totalBeds: e.target.value }))}
                    style={{ width: '100%', padding: '0.9rem 1rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '0.4rem' }}>ICU Beds</label>
                  <input type="number" min="0" placeholder="0" value={regForm.totalIcuBeds}
                    onChange={e => setRegForm(f => ({ ...f, totalIcuBeds: e.target.value }))}
                    style={{ width: '100%', padding: '0.9rem 1rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--on-surface-variant)', marginBottom: '0.4rem' }}>Doctors</label>
                  <input type="number" min="0" placeholder="0" value={regForm.availableDoctors}
                    onChange={e => setRegForm(f => ({ ...f, availableDoctors: e.target.value }))}
                    style={{ width: '100%', padding: '0.9rem 1rem', background: 'var(--surface-container-low)', borderRadius: '1rem', border: '1px solid var(--outline-variant)', color: 'var(--on-surface)', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }} />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer', padding: '1rem 1.25rem', background: 'var(--surface-container-low)', borderRadius: '1rem' }}>
                <input
                  type="checkbox"
                  checked={regForm.emergencyReady}
                  onChange={e => setRegForm(f => ({ ...f, emergencyReady: e.target.checked }))}
                  style={{ width: 18, height: 18, accentColor: '#10b981' }}
                />
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>🚨 Has 24/7 Emergency Facility</span>
              </label>

              {regError && (
                <div style={{ background: 'rgba(186,26,26,0.08)', color: 'var(--error)', padding: '0.9rem 1.25rem', borderRadius: '1rem', fontWeight: 700, fontSize: '0.85rem' }}>⚠️ {regError}</div>
              )}

              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setRegisterTarget(null)}
                  style={{ flex: 1, padding: '1.1rem', borderRadius: '1.25rem', background: 'var(--surface-container-low)', color: 'var(--on-surface-variant)', fontWeight: 700 }}>
                  Cancel
                </button>
                <button type="submit" disabled={regLoading}
                  style={{ flex: 2, padding: '1.1rem', borderRadius: '1.25rem', background: 'linear-gradient(135deg,#10b981,#059669)', color: '#fff', fontWeight: 800, fontSize: '1rem', boxShadow: '0 10px 25px rgba(16,185,129,0.35)' }}>
                  {regLoading ? '⏳ Registering...' : '🏥 Register & Book Appointment →'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
