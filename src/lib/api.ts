const API_URL = 'http://localhost:8000/api';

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

  async login(credentials: any) {
    return this.fetch('/login', { method: 'POST', body: JSON.stringify(credentials) });
  },

  async register(data: { name: string; email: string; password: string; role: string }) {
    return this.fetch('/register', { method: 'POST', body: JSON.stringify(data) });
  },

  async getHospitals() {
    return this.fetch('/hospitals');
  },

  async updateBeds(hospitalId: string, bedsData: any) {
    return this.fetch(`/hospitals/${hospitalId}/beds`, {
      method: 'PUT',
      body: JSON.stringify(bedsData),
    });
  },

  async getAppointments(hospitalId?: string, patientId?: string) {
    let url = '/appointments?';
    if (hospitalId) url += `hospitalId=${hospitalId}&`;
    if (patientId) url += `patientId=${patientId}`;
    return this.fetch(url);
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
