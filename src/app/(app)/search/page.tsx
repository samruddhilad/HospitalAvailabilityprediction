"use client";

import React, { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import styles from './Search.module.css';

export default function SearchHospital() {
  const { hospitals } = useApp();

  const [location, setLocation] = useState('Mumbai');
  const [facility, setFacility] = useState('Any');

  // Simple hardcoded distance mock for demo purposes based on static coordinates
  const calculateMockDistance = (lat: number, lng: number) => {
    // Just returning a random distance constraint between 1 - 15 km based on the id length
    return (((lat * 10) % 15) + 1).toFixed(1);
  };

  const filteredHospitals = useMemo(() => {
    return hospitals.filter(h => {
      // Mock search logic
      if (facility === 'ICU' && h.availableIcuBeds === 0) return false;
      if (facility === 'Emergency' && !h.emergencyReady) return false;
      return true;
    }).sort((a, b) => {
      const distA = parseFloat(calculateMockDistance(a.lat, a.lng));
      const distB = parseFloat(calculateMockDistance(b.lat, b.lng));
      return distA - distB;
    });
  }, [hospitals, facility]);

  const recommendedHospital = filteredHospitals.length > 0 ? filteredHospitals[0] : null;

  // Generate OpenStreetMap URL for the recommended hospital, or a default
  const mapCenterLat = recommendedHospital ? recommendedHospital.lat : 19.0760;
  const mapCenterLng = recommendedHospital ? recommendedHospital.lng : 72.8777;
  const bbox = `${mapCenterLng - 0.05},${mapCenterLat - 0.05},${mapCenterLng + 0.05},${mapCenterLat + 0.05}`;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${mapCenterLat},${mapCenterLng}`;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2>Hospital Search & Routing</h2>
        <p>Find the nearest healthcare facilities based on real-time availability.</p>
      </div>

      {/* Map Section */}
      <div className={styles.mapContainer}>
        <iframe 
          width="100%" 
          height="100%" 
          frameBorder="0" 
          scrolling="no" 
          marginHeight={0} 
          marginWidth={0} 
          src={mapSrc} 
          className={styles.mapIframe}
          title="Nearest Hospital Map"
        />
        {recommendedHospital && (
          <div className={styles.mapFloatCard}>
            <div className={styles.routeBadge}>Recommended Route</div>
            <h4>{recommendedHospital.name}</h4>
            <p className={styles.mono}>Distance: {calculateMockDistance(recommendedHospital.lat, recommendedHospital.lng)} km</p>
            <button className={styles.navBtn}>Start Navigation ↗</button>
          </div>
        )}
      </div>

      <div className={styles.layoutColumns}>
        {/* Filters */}
        <div className={styles.filterBase}>
          <h3>Search Filters</h3>
          <div className={styles.formGroup}>
            <label>Current Location</label>
            <input 
              type="text" 
              value={location} 
              onChange={e => setLocation(e.target.value)} 
              placeholder="Enter your location..." 
            />
          </div>

          <div className={styles.formGroup}>
            <label>Required Facility</label>
            <select value={facility} onChange={e => setFacility(e.target.value)}>
              <option value="Any">General Checkup (Any)</option>
              <option value="ICU">Available ICU Beds</option>
              <option value="Emergency">24/7 Emergency Ward</option>
            </select>
          </div>
        </div>

        {/* Results Table */}
        <div className={styles.resultsBase}>
          <div className={styles.tableResponsive}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Hospital Name</th>
                  <th>Distance</th>
                  <th>Total Beds</th>
                  <th>ICU Beds</th>
                  <th>Doctors</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredHospitals.map(h => {
                  let statusStr = "Available";
                  let statusClass = "statusGreen";

                  const fillRatio = (h.totalBeds - h.availableBeds) / h.totalBeds;
                  if (fillRatio > 0.9) {
                    statusStr = "Full";
                    statusClass = "statusRed";
                  } else if (fillRatio > 0.7) {
                    statusStr = "Limited";
                    statusClass = "statusYellow";
                  }

                  return (
                    <tr key={h.id}>
                      <td className={styles.hospName}>
                        <strong>{h.name}</strong>
                        {h.emergencyReady && <span className={styles.emgIcon}>🚨</span>}
                      </td>
                      <td className={styles.mono}>{calculateMockDistance(h.lat, h.lng)} km</td>
                      <td className={styles.mono}>{h.availableBeds} / {h.totalBeds}</td>
                      <td className={styles.mono}>{h.availableIcuBeds} / {h.totalIcuBeds}</td>
                      <td className={styles.mono}>{h.availableDoctors}</td>
                      <td>
                        <span className={`${styles.statusBadge} ${styles[statusClass]}`}>
                          {statusStr}
                        </span>
                      </td>
                    </tr>
                  )
                })}
                {filteredHospitals.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{textAlign: 'center', padding: '24px'}}>No hospitals found matching criteria.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
