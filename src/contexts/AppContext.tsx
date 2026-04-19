"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'patient' | 'hospital';
  hospitalId?: string;
};

export type Hospital = {
  id: string;
  name: string;
  location: string;
  contact?: string;
  lat: number;
  lng: number;
  totalBeds: number;
  availableBeds: number;
  totalIcuBeds: number;
  availableIcuBeds: number;
  availableDoctors: number;
  specialization: string;
  emergencyReady: boolean;
  lastUpdated: string;
};

export type Appointment = {
  id: string;
  patientId: string;
  patientName: string;
  hospitalId: string;
  hospitalName: string;
  date: string;
  time: string;
  reason: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: string;
};

interface AppContextType {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
  hospitals: Hospital[];
  loadingHospitals: boolean;
  refreshHospitals: () => Promise<void>;
  updateHospital: (id: string, data: Partial<Hospital>) => Promise<void>;
  registerHospital: (data: Omit<Hospital, 'id' | 'lastUpdated'>) => void;
  appointments: Appointment[];
  loadingAppointments: boolean;
  fetchAppointments: (hospitalId?: string, patientId?: string) => Promise<void>;
  bookAppointment: (data: Omit<Appointment, 'id' | 'status' | 'createdAt'>) => Promise<Appointment>;
  updateAppointmentStatus: (id: string, status: 'accepted' | 'rejected') => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [loadingHospitals, setLoadingHospitals] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Rehydrate user from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('medi_route_user');
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)); } catch (e) { console.error(e); }
    }
    setIsInitialized(true);
  }, []);

  // Persist user
  useEffect(() => {
    if (isInitialized) {
      if (user) localStorage.setItem('medi_route_user', JSON.stringify(user));
      else localStorage.removeItem('medi_route_user');
    }
  }, [user, isInitialized]);

  // Load hospitals from API on mount
  const refreshHospitals = useCallback(async () => {
    setLoadingHospitals(true);
    try {
      const data = await api.getHospitals();
      setHospitals(data);
    } catch (e) {
      console.error('Failed to load hospitals', e);
    } finally {
      setLoadingHospitals(false);
    }
  }, []);

  useEffect(() => { refreshHospitals(); }, [refreshHospitals]);

  const login = (userData: User) => setUser(userData);

  const logout = () => {
    setUser(null);
    setAppointments([]);
  };

  const updateHospital = async (id: string, data: Partial<Hospital>) => {
    try {
      const updated = await api.updateHospitalProfile(id, data);
      setHospitals(curr => curr.map(h => h.id === id ? { ...h, ...updated } : h));
    } catch (e) {
      console.error('Failed to update hospital', e);
      throw e;
    }
  };

  const registerHospital = (data: Omit<Hospital, 'id' | 'lastUpdated'>) => {
    // Called after `register` creates the hospital stub via API
    // Just refresh the list from the server
    refreshHospitals();
  };

  const fetchAppointments = useCallback(async (hospitalId?: string, patientId?: string) => {
    setLoadingAppointments(true);
    try {
      const data = await api.getAppointments(hospitalId, patientId);
      setAppointments(data);
    } catch (e) {
      console.error('Failed to load appointments', e);
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  const bookAppointment = async (data: Omit<Appointment, 'id' | 'status' | 'createdAt'>): Promise<Appointment> => {
    const newApp = await api.createAppointment(data);
    setAppointments(curr => [...curr, newApp]);
    return newApp;
  };

  const updateAppointmentStatus = async (id: string, status: 'accepted' | 'rejected') => {
    await api.updateAppointmentStatus(id, status);
    setAppointments(curr => curr.map(a => a.id === id ? { ...a, status } : a));
  };

  return (
    <AppContext.Provider value={{
      user,
      login,
      logout,
      hospitals,
      loadingHospitals,
      refreshHospitals,
      updateHospital,
      registerHospital,
      appointments,
      loadingAppointments,
      fetchAppointments,
      bookAppointment,
      updateAppointmentStatus,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) throw new Error('useApp must be used within an AppProvider');
  return context;
}
