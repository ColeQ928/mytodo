const settings = {
  data: {},

  async load() {
    const res = await fetch('/api/settings');
    const data = await res.json();
    this.data = data.settings;
    return this.data;
  },

  get(key) {
    return this.data[key];
  },

  async set(key, value) {
    const res = await fetch(`/api/settings/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value })
    });
    const data = await res.json();
    this.data[key] = data.result.value;
    return this.data[key];
  },

  async updateMultiple(obj) {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obj)
    });
    const data = await res.json();
    this.data = data.settings;
    return this.data;
  },

  // Helper: get boolean setting
  isTrue(key) {
    return this.data[key] === 'true';
  },

  // Helper: get number setting
  asNumber(key, defaultValue = 0) {
    const v = this.data[key];
    return v !== undefined ? Number(v) : defaultValue;
  }
};
