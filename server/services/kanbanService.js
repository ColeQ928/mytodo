const { getDb, saveDatabase } = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const todoService = require('./todoService');

// 预设模板
const TEMPLATES = {
  status: [
    { id: 'col_todo', name: '待办', filter_type: 'status', filter_value: 'active' },
    { id: 'col_done', name: '已完成', filter_type: 'status', filter_value: 'completed' }
  ],
  priority: [
    { id: 'col_urgent', name: '紧急', filter_type: 'priority', filter_value: 3 },
    { id: 'col_high', name: '高', filter_type: 'priority', filter_value: 2 },
    { id: 'col_medium', name: '中', filter_type: 'priority', filter_value: 1 },
    { id: 'col_low', name: '低', filter_type: 'priority', filter_value: 0 }
  ],
  custom: []
};

function getConfig(listId) {
  const db = getDb();
  const results = db.exec("SELECT columns FROM kanban_configs WHERE list_id = ?", [listId]);
  if (results.length === 0 || results[0].values.length === 0) {
    return null;
  }
  const columns = JSON.parse(results[0].values[0][0]);
  return { listId, columns };
}

function saveConfig(listId, columns) {
  const db = getDb();
  const now = new Date().toISOString();
  const columnsJson = JSON.stringify(columns);

  const existing = db.exec("SELECT id FROM kanban_configs WHERE list_id = ?", [listId]);
  if (existing.length > 0 && existing[0].values.length > 0) {
    db.run("UPDATE kanban_configs SET columns = ?, updated_at = ? WHERE list_id = ?", [columnsJson, now, listId]);
  } else {
    const id = uuidv4();
    db.run("INSERT INTO kanban_configs (id, list_id, columns, updated_at) VALUES (?, ?, ?, ?)", [id, listId, columnsJson, now]);
  }
  saveDatabase();

  return { listId, columns };
}

function getBoardData(listId) {
  const config = getConfig(listId);
  if (!config || !config.columns || !Array.isArray(config.columns)) {
    return null;
  }

  // Get all todos for this list (both active and completed)
  const todos = todoService.getAll({ list_id: listId });

  // Group todos by column based on filter rules
  const todosByColumn = {};
  config.columns.forEach(col => {
    todosByColumn[col.id] = [];
  });

  todos.forEach(todo => {
    for (const col of config.columns) {
      if (matchTodoInColumn(todo, col)) {
        todosByColumn[col.id].push(todo);
        break;
      }
    }
  });

  return { config, todosByColumn };
}

function matchTodoInColumn(todo, column) {
  switch (column.filter_type) {
    case 'status':
      if (column.filter_value === 'active') return !todo.is_completed;
      if (column.filter_value === 'completed') return todo.is_completed;
      return false;
    case 'priority':
      return todo.priority === column.filter_value;
    case 'custom':
      // Custom columns can match by kanban_column_id (if set)
      return todo.kanban_column_id === column.id;
    default:
      return false;
  }
}

function moveTodo(todoId, listId, columnId, columns) {
  const column = columns.find(c => c.id === columnId);
  if (!column) return null;

  // Update todo based on column filter type
  const updates = {};
  switch (column.filter_type) {
    case 'status':
      if (column.filter_value === 'completed') {
        updates.is_completed = 1;
      } else if (column.filter_value === 'active') {
        updates.is_completed = 0;
      }
      break;
    case 'priority':
      updates.priority = column.filter_value;
      break;
    case 'custom':
      updates.kanban_column_id = columnId;
      break;
  }

  return todoService.update(todoId, updates);
}

module.exports = { getConfig, saveConfig, getBoardData, moveTodo, TEMPLATES };
