const API_BASE = window.location.origin;

const Api = {
  async request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const res = await fetch(API_BASE + path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Error en la solicitud');
      err.status = res.status;
      throw err;
    }
    return data;
  },

  getEvent(userId) {
    const q = userId ? '?userId=' + encodeURIComponent(userId) : '';
    return this.request('/api/event' + q);
  },

  participate(userId) {
    return this.request('/api/participate', {
      method: 'POST',
      body: JSON.stringify({ userId })
    });
  },

  getUser(userId) {
    return this.request('/api/user/' + encodeURIComponent(userId));
  },

  saveProfile(userId, email, paypal) {
    return this.request('/api/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ userId, email, paypal })
    });
  },

  linkAccount(accountCode) {
    return this.request('/api/user/link', {
      method: 'POST',
      body: JSON.stringify({ accountCode })
    });
  },

  getConfig() {
    return this.request('/api/config');
  },

  withdraw(userId, paypalEmail) {
    return this.request('/api/withdraw', {
      method: 'POST',
      body: JSON.stringify({ userId, paypalEmail })
    });
  },

  adminLogin(pin) {
    return this.request('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ pin })
    });
  },

  adminGetEvent(token) {
    return this.request('/api/admin/event', {
      headers: { Authorization: 'Bearer ' + token }
    });
  },

  adminStartEvent(token, prize, duration) {
    return this.request('/api/admin/start-event', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
      body: JSON.stringify({ prize, duration })
    });
  },

  adminEndEvent(token) {
    return this.request('/api/admin/end-event', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token }
    });
  },

  adminReset(token) {
    return this.request('/api/admin/reset', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token }
    });
  },

  adminChangePin(token, currentPin, newPin) {
    return this.request('/api/admin/change-pin', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
      body: JSON.stringify({ currentPin, newPin })
    });
  },

  adminProcessPayouts(token) {
    return this.request('/api/admin/process-payouts', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token }
    });
  },

  formatMoneyDisplay(amount) {
    const n = Number(amount);
    if (n >= 1) {
      return '$' + n.toLocaleString('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return '$' + n.toFixed(n > 0 && n < 0.01 ? 4 : 2);
  }
};

const AdminSession = {
  TOKEN_KEY: 'adminApiToken',

  getToken() {
    return sessionStorage.getItem(this.TOKEN_KEY);
  },

  setToken(token) {
    sessionStorage.setItem(this.TOKEN_KEY, token);
  },

  clear() {
    sessionStorage.removeItem(this.TOKEN_KEY);
  }
};
