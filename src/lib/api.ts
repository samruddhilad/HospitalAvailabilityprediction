const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export const api = {
  async fetch(endpoint: string, options: RequestInit = {}) {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
    if (!res.ok) {
      const error = await res.json().catch(() => ({}));
      throw new Error(error.detail || 'API Request Failed');
    }
    return res.json();
  },

  async login(credentials: { email: string; password: string }) {
    return this.fetch('/login', { method: 'POST', body: JSON.stringify(credentials) });
  },

  async register(data: { name: string; email: string; password: string; role: string }) {
    return this.fetch('/register', { method: 'POST', body: JSON.stringify(data) });
  },

  async getHospitals() {
    return this.fetch('/hospitals');
  },

  async createHospital(data: Record<string, any>) {
    return this.fetch('/hospitals', { method: 'POST', body: JSON.stringify(data) });
  },

  async getHospital(hospitalId: string) {
    return this.fetch(`/hospitals/${hospitalId}`);
  },

  async recommendHospitals(lat: number, lon: number, specialization = '', limit = 5) {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lon),
      limit: String(limit),
      ...(specialization ? { specialization } : {}),
    });
    return this.fetch(`/recommend?${params}`);
  },

  async updateHospitalProfile(hospitalId: string, data: Record<string, any>) {
    return this.fetch(`/hospitals/${hospitalId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async getAppointments(hospitalId?: string, patientId?: string) {
    const params = new URLSearchParams();
    if (hospitalId) params.append('hospitalId', hospitalId);
    if (patientId) params.append('patientId', patientId);
    const qs = params.toString();
    return this.fetch(`/appointments${qs ? '?' + qs : ''}`);
  },

  async createAppointment(appointment: any) {
    return this.fetch('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointment),
    });
  },

  async updateAppointmentStatus(appointmentId: string, status: string) {
    return this.fetch(`/appointments/${appointmentId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  },

  async predictTriage(symptoms: string) {
    return this.fetch('/predict', {
      method: 'POST',
      body: JSON.stringify({ symptoms }),
    });
  }
};
