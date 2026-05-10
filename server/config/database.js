const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

// Allow custom DB path via environment variable (for Electron)
const DB_PATH = process.env.MYTODO_DB_PATH || path.join(__dirname, '..', '..', 'data', 'mytodo.db');

let db = null;

async function initDatabase() {
  const SQL = await initSqlJs();

  // Load existing database or create new
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Run schema (CREATE TABLE IF NOT EXISTS is safe)
  const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  
  // Split schema into statements and execute them individually
  // This allows us to handle ALTER TABLE safely
  const statements = schema.split(';').filter(stmt => stmt.trim());
  
  for (const stmt of statements) {
    try {
      db.run(stmt);
    } catch (err) {
      // Ignore "duplicate column" errors for ALTER TABLE
      if (!err.message.includes('duplicate column')) {
        throw err;
      }
    }
  }

  // Create default inbox list if not exists
  const existing = db.exec("SELECT id FROM lists WHERE id = 'inbox'");
  if (existing.length === 0 || existing[0].values.length === 0) {
    db.run("INSERT INTO lists (id, name, color, sort_order) VALUES ('inbox', 'Inbox', '#4A90D9', 0)");
    saveDatabase();
  }

  return db;
}

function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  }
}

function getDb() {
  return db;
}

module.exports = { initDatabase, getDb, saveDatabase };
