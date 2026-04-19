"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import styles from './Navigation.module.css';
import { useTheme } from './ThemeProvider';
import { useApp } from '@/contexts/AppContext';

const HOSPITAL_NAV = [
  { label: 'Intelligence',  path: '/dashboard',    icon: '📈' },
  { label: 'Availability',  path: '/availability', icon: '⚡' },
  { label: 'Appointments',  path: '/appointments', icon: '📋' },
  { label: 'Register',      path: '/register',     icon: '🏢' },
  { label: 'Emergency',     path: '/emergency',    icon: '🛡️' },
];

const PATIENT_NAV = [
  { label: 'Find Hospitals',    path: '/search',          icon: '🗺️' },
  { label: 'My Appointments',   path: '/my-appointments', icon: '📋' },
  { label: 'AI Triage',         path: '/prediction',      icon: '🧠' },
  { label: 'Emergency',         path: '/emergency',       icon: '🛡️' },
];

export function Navigation({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useApp();
  const router = useRouter();

  const navItems = user?.role === 'hospital' ? HOSPITAL_NAV : PATIENT_NAV;

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <>
      <nav className={`${styles.sidebar} ${className}`}>
        {/* Logo */}
        <div className={styles.logo}>
          <div className={styles.logoMark}>
            <div className={styles.logoIcon}>⚕️</div>
            <div className={styles.logoText}>
              <h2>Predictive Pulse</h2>
              <span>Hospital AI System</span>
            </div>
          </div>
        </div>

        {/* User badge */}
        {user && (
          <div className={styles.userBadge}>
            <div className={styles.userName}>{user.name}</div>
            <div className={styles.userRole}>
              {user.role === 'hospital' ? '🏥 Hospital Admin' : '👤 Patient'}
            </div>
          </div>
        )}

        {/* Nav Links */}
        <span className={styles.sectionLabel}>Navigation</span>
        <div className={styles.links}>
          {navItems.map(item => {
            const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`${styles.navItem} ${isActive ? styles.active : ''}`}
              >
                <div className={styles.iconWrapper}>{item.icon}</div>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          <button onClick={toggleTheme} className={styles.themeToggle}>
            {theme === 'light' ? '🌙  Dark Mode' : '☀️  Light Mode'}
          </button>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            ← Sign Out
          </button>
        </div>
      </nav>

      {/* Mobile bottom bar */}
      <nav className={styles.mobileBar}>
        {navItems.map(item => {
          const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`${styles.mobileNavItem} ${isActive ? styles.active : ''}`}
            >
              <div className={styles.iconWrapper}>{item.icon}</div>
              <span className={styles.mobileLabel}>{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
