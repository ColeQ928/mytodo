const { v4: uuidv4 } = require('uuid');
const { getDb, saveDatabase } = require('../config/database');

function getAll({ list_id, status, priority, search } = {}) {
  const db = getDb();
  let query = 'SELECT * FROM todos WHERE 1=1';
  const params = [];

  if (list_id) {
    query += ' AND list_id = ?';
    params.push(list_id);
  }
  if (status === 'active') {
    query += ' AND is_completed = 0';
  } else if (status === 'completed') {
    query += ' AND is_completed = 1';
  }
  if (priority !== undefined && priority !== '') {
    query += ' AND priority = ?';
    params.push(Number(priority));
  }
  if (search && search.trim() !== '') {
    query += ' AND (title LIKE ? OR description LIKE ?)';
    params.push(`%${search.trim()}%`, `%${search.trim()}%`);
  }

  query += ' ORDER BY sort_order ASC, priority DESC, created_at DESC';

  const results = db.exec(query, params);
  if (results.length === 0) return [];

  return results[0].values.map(row => mapTodoRow(row));
}

function getById(id) {
  const db = getDb();
  const results = db.exec("SELECT * FROM todos WHERE id = ?", [id]);
  if (results.length === 0 || results[0].values.length === 0) return null;

  const todo = mapTodoRow(results[0].values[0]);

  // Fetch subtasks
  const subResults = db.exec("SELECT * FROM subtasks WHERE todo_id = ? ORDER BY sort_order ASC, created_at ASC", [id]);
  if (subResults.length > 0) {
    todo.subtasks = subResults[0].values.map(row => ({
      id: row[0],
      todo_id: row[1],
      title: row[2],
      is_completed: row[3],
      sort_order: row[4],
      created_at: row[5],
      updated_at: row[6]
    }));
  } else {
    todo.subtasks = [];
  }

  return todo;
}

function getByMonth(year, month) {
  const db = getDb();
  // Calculate first day of month and first day of next month
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const endDate = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

  const query = `SELECT * FROM todos WHERE due_date >= ? AND due_date < ? ORDER BY due_date ASC, priority DESC`;
  const results = db.exec(query, [startDate, endDate]);
  if (results.length === 0) return [];

  return results[0].values.map(row => mapTodoRow(row));
}

function create({ title, description, list_id, due_date, priority, reminder_time, sort_order }) {
  const db = getDb();
  const id = uuidv4();
  const now = new Date().toISOString();

  db.run(
    `INSERT INTO todos (id, list_id, title, description, due_date, priority, sort_order, reminder_time, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, list_id, title, description, due_date, priority, sort_order, reminder_time, now, now]
  );
  saveDatabase();

  return getById(id);
}

function update(id, { title, description, list_id, due_date, priority, is_completed, reminder_time, sort_order }) {
  const db = getDb();
  const existing = db.exec("SELECT * FROM todos WHERE id = ?", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const now = new Date().toISOString();
  const updates = [];
  const params = [];

  if (title !== undefined) { updates.push("title = ?"); params.push(title); }
  if (description !== undefined) { updates.push("description = ?"); params.push(description); }
  if (list_id !== undefined) { updates.push("list_id = ?"); params.push(list_id); }
  if (due_date !== undefined) { updates.push("due_date = ?"); params.push(due_date); }
  if (priority !== undefined) { updates.push("priority = ?"); params.push(priority); }
  if (is_completed !== undefined) {
    updates.push("is_completed = ?");
    params.push(is_completed);
    if (is_completed) {
      updates.push("completed_at = ?");
      params.push(now);
    } else {
      updates.push("completed_at = NULL");
    }
  }
  if (reminder_time !== undefined) { updates.push("reminder_time = ?"); params.push(reminder_time); }
  if (sort_order !== undefined) { updates.push("sort_order = ?"); params.push(sort_order); }

  updates.push("updated_at = ?");
  params.push(now);
  params.push(id);

  db.run(`UPDATE todos SET ${updates.join(', ')} WHERE id = ?`, params);
  saveDatabase();

  return getById(id);
}

function toggleComplete(id) {
  const db = getDb();
  const existing = db.exec("SELECT is_completed FROM todos WHERE id = ?", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const currentStatus = existing[0].values[0][0];
  const newStatus = currentStatus ? 0 : 1;
  const now = new Date().toISOString();

  if (newStatus) {
    db.run("UPDATE todos SET is_completed = 1, completed_at = ?, updated_at = ? WHERE id = ?", [now, now, id]);
  } else {
    db.run("UPDATE todos SET is_completed = 0, completed_at = NULL, updated_at = ? WHERE id = ?", [now, id]);
  }
  saveDatabase();

  return getById(id);
}

function deleteTodo(id) {
  const db = getDb();
  const existing = db.exec("SELECT id FROM todos WHERE id = ?", [id]);
  if (existing.length === 0 || existing[0].values.length === 0) return false;

  // Subtasks will be deleted via ON DELETE CASCADE
  db.run("DELETE FROM todos WHERE id = ?", [id]);
  saveDatabase();

  return true;
}

// --- Subtask Operations ---

function addSubtask(todoId, { title, sort_order }) {
  const db = getDb();
  const todoExists = db.exec("SELECT id FROM todos WHERE id = ?", [todoId]);
  if (todoExists.length === 0 || todoExists[0].values.length === 0) return null;

  const id = uuidv4();
  const now = new Date().toISOString();

  db.run(
    "INSERT INTO subtasks (id, todo_id, title, sort_order, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    [id, todoId, title, sort_order, now, now]
  );
  saveDatabase();

  // Return the subtask
  const results = db.exec("SELECT * FROM subtasks WHERE id = ?", [id]);
  const row = results[0].values[0];
  return {
    id: row[0],
    todo_id: row[1],
    title: row[2],
    is_completed: row[3],
    sort_order: row[4],
    created_at: row[5],
    updated_at: row[6]
  };
}

function updateSubtask(todoId, subId, { title, is_completed, sort_order }) {
  const db = getDb();
  const existing = db.exec("SELECT * FROM subtasks WHERE id = ? AND todo_id = ?", [subId, todoId]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const now = new Date().toISOString();
  const updates = [];
  const params = [];

  if (title !== undefined) { updates.push("title = ?"); params.push(title); }
  if (is_completed !== undefined) { updates.push("is_completed = ?"); params.push(is_completed); }
  if (sort_order !== undefined) { updates.push("sort_order = ?"); params.push(sort_order); }

  updates.push("updated_at = ?");
  params.push(now);
  params.push(subId);

  db.run(`UPDATE subtasks SET ${updates.join(', ')} WHERE id = ?`, params);
  saveDatabase();

  const results = db.exec("SELECT * FROM subtasks WHERE id = ?", [subId]);
  const row = results[0].values[0];
  return {
    id: row[0],
    todo_id: row[1],
    title: row[2],
    is_completed: row[3],
    sort_order: row[4],
    created_at: row[5],
    updated_at: row[6]
  };
}

function toggleSubtaskComplete(todoId, subId) {
  const db = getDb();
  const existing = db.exec("SELECT is_completed FROM subtasks WHERE id = ? AND todo_id = ?", [subId, todoId]);
  if (existing.length === 0 || existing[0].values.length === 0) return null;

  const currentStatus = existing[0].values[0][0];
  const newStatus = currentStatus ? 0 : 1;
  const now = new Date().toISOString();

  db.run("UPDATE subtasks SET is_completed = ?, updated_at = ? WHERE id = ?", [newStatus, now, subId]);
  saveDatabase();

  const results = db.exec("SELECT * FROM subtasks WHERE id = ?", [subId]);
  const row = results[0].values[0];
  return {
    id: row[0],
    todo_id: row[1],
    title: row[2],
    is_completed: row[3],
    sort_order: row[4],
    created_at: row[5],
    updated_at: row[6]
  };
}

function deleteSubtask(todoId, subId) {
  const db = getDb();
  const existing = db.exec("SELECT id FROM subtasks WHERE id = ? AND todo_id = ?", [subId, todoId]);
  if (existing.length === 0 || existing[0].values.length === 0) return false;

  db.run("DELETE FROM subtasks WHERE id = ?", [subId]);
  saveDatabase();

  return true;
}

// Helper to map database row to todo object
function mapTodoRow(row) {
  return {
    id: row[0],
    list_id: row[1],
    title: row[2],
    description: row[3],
    due_date: row[4],
    priority: row[5],
    is_completed: row[6],
    created_at: row[7],
    updated_at: row[8],
    completed_at: row[9],
    sort_order: row[10],
    wecom_schedule_id: row[11],
    reminder_time: row[12],
    reminder_sent: row[13],
    sync_hash: row[14],
    kanban_column_id: row[15] || null
  };
}

module.exports = {
  getAll, getById, getByMonth, create, update, toggleComplete, delete: deleteTodo,
  addSubtask, updateSubtask, toggleSubtaskComplete, deleteSubtask
};
