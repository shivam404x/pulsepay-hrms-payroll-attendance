const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

class ApiClient {
  getToken() {
    return localStorage.getItem('pulsepay_token');
  }

  async request(path, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    const json = await res.json().catch(() => ({ success: false, message: 'Invalid server response' }));

    if (!res.ok) {
      if (res.status === 401 && !path.includes('/auth/login')) {
        localStorage.removeItem('pulsepay_token');
        localStorage.removeItem('pulsepay_user');
        window.dispatchEvent(new Event('pulsepay:unauthorized'));
      }
      const err = new Error(json.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.details = json.details;
      throw err;
    }

    return json;
  }

  get(path, params) {
    const qs = params
      ? '?' + new URLSearchParams(
          Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
        ).toString()
      : '';
    return this.request(`${path}${qs === '?' ? '' : qs}`, { method: 'GET' });
  }

  post(path, body) {
    return this.request(path, { method: 'POST', body: JSON.stringify(body) });
  }

  put(path, body) {
    return this.request(path, { method: 'PUT', body: JSON.stringify(body) });
  }

  patch(path, body) {
    return this.request(path, { method: 'PATCH', body: JSON.stringify(body) });
  }

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  }
}

export const api = new ApiClient();
