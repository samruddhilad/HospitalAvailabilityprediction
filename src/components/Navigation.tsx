"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Navigation.module.css';
import { useTheme } from './ThemeProvider';

const navItems = [
  { label: 'Dashboard',       path: '/dashboard',     icon: '📊' },
  { label: 'Register Hospital',path: '/register',      icon: '🏥' },
  { label: 'Update Availability',path: '/availability',icon: '🛏️' },
  { label: 'Search Hospital', path: '/search',         icon: '🔍' },
  { label: 'AI Prediction',   path: '/prediction',     icon: '🤖' },
  { label: 'Emergency Help',  path: '/emergency',      icon: '🚨' },
  { label: 'Reports',         path: '/reports',        icon: '📄' }
];

export function Navigation({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();

  return (
    <>
      <nav className={`${styles.sidebar} ${className}`}>
        {/* Logo */}
        <div className={styles.logo}>
          <div className={styles.logoMark}>
            <div className={styles.logoIcon}>⚕️</div>
            <div className={styles.logoText}>
              <h2>MediRoute AI</h2>
              <span>Hospital System</span>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <span className={styles.sectionLabel}>Main Menu</span>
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
