"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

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

const DUMMY_HOSPITALS: Hospital[] = [
  {
    id: "h1",
    name: "CityCare Hospital",
    location: "Downtown Medical District",
    lat: 19.0760,
    lng: 72.8777,
    totalBeds: 250,
    availableBeds: 45,
    totalIcuBeds: 50,
    availableIcuBeds: 12,
    availableDoctors: 35,
    specialization: "General, Trauma",
    emergencyReady: true,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "h2",
    name: "Sunrise Health Clinic",
    location: "Westside Suburbs",
    lat: 19.0820,
    lng: 72.8812,
    totalBeds: 100,
    availableBeds: 5,
    totalIcuBeds: 15,
    availableIcuBeds: 0,
    availableDoctors: 12,
    specialization: "Cardiology",
    emergencyReady: false,
    lastUpdated: new Date().toISOString()
  },
  {
    id: "h3",
    name: "Metro General Medical",
    location: "Central Park Avenue",
    lat: 19.0650,
    lng: 72.8900,
    totalBeds: 400,
    availableBeds: 120,
    totalIcuBeds: 80,
    availableIcuBeds: 45,
    availableDoctors: 90,
    specialization: "Multi-specialty",
    emergencyReady: true,
    lastUpdated: new Date().toISOString()
  }
];

interface AppContextType {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
  hospitals: Hospital[];
  updateHospital: (id: string, data: Partial<Hospital>) => void;
  registerHospital: (data: Omit<Hospital, 'id' | 'lastUpdated'>) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hospitals, setHospitals] = useState<Hospital[]>(DUMMY_HOSPITALS);
  const [isInitialized, setIsInitialized] = useState(false);

  // Rehydrate user from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('medi_route_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error('Failed to parse saved user', e);
      }
    }
    setIsInitialized(true);
  }, []);

  // Persist user to localStorage
  useEffect(() => {
    if (isInitialized) {
      if (user) {
        localStorage.setItem('medi_route_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('medi_route_user');
      }
    }
  }, [user, isInitialized]);

  const login = (userData: User) => {
    setUser(userData);
  };

  const logout = () => {
    setUser(null);
  };

  const updateHospital = (id: string, data: Partial<Hospital>) => {
    setHospitals(current => current.map(h => 
      h.id === id ? { ...h, ...data, lastUpdated: new Date().toISOString() } : h
    ));
  };

  const registerHospital = (data: Omit<Hospital, 'id' | 'lastUpdated'>) => {
    const newHospital: Hospital = {
      ...data,
      id: `h${hospitals.length + 1}`,
      lastUpdated: new Date().toISOString()
    };
    setHospitals([...hospitals, newHospital]);
  };

  return (
    <AppContext.Provider value={{ 
      user, 
      login, 
      logout,
      hospitals, 
      updateHospital, 
      registerHospital 
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
