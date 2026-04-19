"use client";

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useApp } from '@/contexts/AppContext';
import { Navigation } from '@/components/Navigation';

// Define which routes each role can access
const HOSPITAL_ONLY = ['/dashboard', '/availability', '/appointments'];
const PATIENT_ONLY  = ['/search', '/my-appointments'];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = useApp();
  const router    = useRouter();
  const pathname  = usePathname();

  useEffect(() => {
    if (!user) {
      router.replace('/login');
      return;
    }
    if (user.role === 'patient' && HOSPITAL_ONLY.some(p => pathname.startsWith(p))) {
      router.replace('/search');
      return;
    }
    if (user.role === 'hospital' && PATIENT_ONLY.some(p => pathname.startsWith(p))) {
      router.replace('/dashboard');
      return;
    }
  }, [user, pathname, router]);

  if (!user) return null;

  return (
    <div className="layout-container">
      <Navigation />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
