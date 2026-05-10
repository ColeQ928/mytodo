const { v4: uuidv4 } = require('uuid');
const { getDb, saveDatabase } = require('../config/database');

function getAll(includeArchived = false) {
  const db = getDb();
  const query = includeArchived
    ? "SELECT * FROM lists ORDER BY sort_order ASC, created_at ASC"
    : "SELECT * FROM lists WHERE is_archived = 0 ORDER BY sort_order ASC, created_at ASC";
  const results = db.exec(query);
  if (results.length === 0) return [];

  return results[0].values.map(row => ({
    id: row[0],
    name: row[1],
    color: row[2],
    sort_order: row[3],
    is_archived: row[4],
    created_at: row[5],
    updated_at: row[6]
  }));
}

function create({ name, color, sort_order }) {
  const db = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();

  db.run(
    "INSERT INTO lists (id, name, color, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    [id, name, color, sort_order, now, now]
  );
  saveDatabase();

  return getById(id);
}

function getById(id) {
  const db = getDb();
  const results = db.exec("SELECT * FROM lists WHERE id = ?", [id]);
  if (results.length === 0 || results[0].values.length === 0) return null;

  const row = results[0].values[0];
  return {
    id: row[0],
    name: row[1],
    color: row[2],
    sort_order: row[3],
    is_archived: row[4],
    created_at: row[5],
    updated_at: row[6]
  };
}

function update(id, { name, color, sort_order, is_archived }) {
  const db = getDb();
  const existing = db.exec("SELECT * FROM lists WHERE id = ?", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const now = new Date().toISOString();
  const updates = [];
  const params = [];

  if (name !== undefined) { updates.push("name = ?"); params.push(name); }
  if (color !== undefined) { updates.push("color = ?"); params.push(color); }
  if (sort_order !== undefined) { updates.push("sort_order = ?"); params.push(sort_order); }
  if (is_archived !== undefined) { updates.push("is_archived = ?"); params.push(is_archived); }

  updates.push("updated_at = ?");
  params.push(now);
  params.push(id);

  db.run(`UPDATE lists SET ${updates.join(', ')} WHERE id = ?`, params);
  saveDatabase();

  return getById(id);
}

function deleteList(id) {
  const db = getDb();
  // Prevent deleting inbox
  if (id === 'inbox') {
    throw new Error('不能删除默认收件箱');
  }

  const existing = db.exec("SELECT id FROM lists WHERE id = ?", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return false;

  // Only allow deleting archived lists
  const list = getById(id);
  if (!list.is_archived) {
    throw new Error('请先归档清单才能删除');
  }

  // Delete associated todos
  db.run("DELETE FROM todos WHERE list_id = ?", [id]);
  db.run("DELETE FROM lists WHERE id = ?", [id]);
  saveDatabase();

  return true;
}

function archive(id) {
  const db = getDb();
  if (id === 'inbox') {
    throw new Error('不能归档默认收件箱');
  }

  const existing = db.exec("SELECT id FROM lists WHERE id = ? AND is_archived = 0", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const now = new Date().toISOString();
  db.run("UPDATE lists SET is_archived = 1, updated_at = ? WHERE id = ?", [now, id]);
  saveDatabase();

  return getById(id);
}

function restore(id) {
  const db = getDb();
  const existing = db.exec("SELECT id FROM lists WHERE id = ? AND is_archived = 1", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const now = new Date().toISOString();
  db.run("UPDATE lists SET is_archived = 0, updated_at = ? WHERE id = ?", [now, id]);
  saveDatabase();

  return getById(id);
}

module.exports = { getAll, create, getById, update, delete: deleteList, archive, restore };
