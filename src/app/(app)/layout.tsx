import React from 'react';
import { Navigation } from '@/components/Navigation';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="layout-container">
      <Navigation />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
}
