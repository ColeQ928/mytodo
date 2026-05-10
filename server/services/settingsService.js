const { getDb, saveDatabase } = require('../config/database');

const DEFAULT_SETTINGS = {
  'app.title': 'MyTodo',
  'lists.can_rename': 'true',
  'lists.max_count': '50',
  'todos.default_priority': '1',
  'todos.show_completed': 'true',
  'reminders.enabled': 'true',
  'wecom.corpid': '',
  'wecom.corp_secret': '',
  'wecom.sync_enabled': 'false',
  'wecom.sync_interval': '15',
};

function getAll() {
  const db = getDb();
  const results = db.exec("SELECT key, value FROM settings");
  if (results.length === 0) return {};

  const settings = {};
  results[0].values.forEach(row => {
    settings[row[0]] = row[1];
  });
  return settings;
}

function get(key) {
  const all = getAll();
  return all[key] !== undefined ? all[key] : DEFAULT_SETTINGS[key];
}

function set(key, value) {
  const db = getDb();
  const now = new Date().toISOString();
  const strValue = String(value);

  const existing = db.exec("SELECT key FROM settings WHERE key = ?", [key]);
  if (existing.length > 0 && existing[0].values.length > 0) {
    db.run("UPDATE settings SET value = ?, updated_at = ? WHERE key = ?", [strValue, now, key]);
  } else {
    db.run("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)", [key, strValue, now]);
  }
  saveDatabase();

  return { key, value: strValue };
}

function setMultiple(settingsObj) {
  const now = new Date().toISOString();
  const db = getDb();

  Object.entries(settingsObj).forEach(([key, value]) => {
    const strValue = String(value);
    const existing = db.exec("SELECT key FROM settings WHERE key = ?", [key]);
    if (existing.length > 0 && existing[0].values.length > 0) {
      db.run("UPDATE settings SET value = ?, updated_at = ? WHERE key = ?", [strValue, now, key]);
    } else {
      db.run("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)", [key, strValue, now]);
    }
  });
  saveDatabase();

  return getAll();
}

function initDefaults() {
  const db = getDb();
  Object.entries(DEFAULT_SETTINGS).forEach(([key, value]) => {
    const existing = db.exec("SELECT key FROM settings WHERE key = ?", [key]);
    if (existing.length === 0 || existing[0].values.length === 0) {
      db.run("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))", [key, value]);
    }
  });
  saveDatabase();
}

module.exports = { getAll, get, set, setMultiple, initDefaults, DEFAULT_SETTINGS };
