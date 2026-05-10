const express = require('express');
const router = express.Router();
const todoService = require('../services/todoService');

// GET /api/todos - 获取待办列表（支持过滤）
router.get('/', (req, res) => {
  try {
    const { list_id, status, priority, search } = req.query;
    const todos = todoService.getAll({ list_id, status, priority, search });
    res.json({ todos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/todos/calendar - 获取日历视图任务（按月）
router.get('/calendar', (req, res) => {
  try {
    const { year, month } = req.query;
    if (!year || !month) {
      return res.status(400).json({ error: '需要提供 year 和 month 参数' });
    }
    const todos = todoService.getByMonth(parseInt(year), parseInt(month));
    res.json({ todos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/todos/:id - 获取单个待办（含子任务）
router.get('/:id', (req, res) => {
  try {
    const todo = todoService.getById(req.params.id);
    if (!todo) {
      return res.status(404).json({ error: '待办不存在' });
    }
    res.json({ todo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/todos - 创建待办
router.post('/', (req, res) => {
  try {
    const { title, description, list_id, due_date, priority, reminder_time, sort_order } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: '任务标题不能为空' });
    }
    const todo = todoService.create({
      title: title.trim(),
      description: description || '',
      list_id: list_id || 'inbox',
      due_date: due_date || null,
      priority: priority !== undefined ? priority : 1,
      reminder_time: reminder_time || null,
      sort_order: sort_order || 0
    });
    res.status(201).json({ todo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/todos/:id - 更新待办
router.put('/:id', (req, res) => {
  try {
    const { title, description, list_id, due_date, priority, is_completed, reminder_time, sort_order } = req.body;
    const todo = todoService.update(req.params.id, {
      title, description, list_id, due_date, priority, is_completed, reminder_time, sort_order
    });
    if (!todo) {
      return res.status(404).json({ error: '待办不存在' });
    }
    res.json({ todo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/todos/:id/complete - 切换完成状态
router.patch('/:id/complete', (req, res) => {
  try {
    const todo = todoService.toggleComplete(req.params.id);
    if (!todo) {
      return res.status(404).json({ error: '待办不存在' });
    }
    res.json({ todo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/todos/:id - 删除待办
router.delete('/:id', (req, res) => {
  try {
    const deleted = todoService.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: '待办不存在' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Subtask Routes ---

// POST /api/todos/:id/subtasks - 添加子任务
router.post('/:id/subtasks', (req, res) => {
  try {
    const { title, sort_order } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: '子任务标题不能为空' });
    }
    const subtask = todoService.addSubtask(req.params.id, {
      title: title.trim(),
      sort_order: sort_order || 0
    });
    if (!subtask) {
      return res.status(404).json({ error: '待办不存在' });
    }
    res.status(201).json({ subtask });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/todos/:id/subtasks/:subId - 更新子任务
router.put('/:id/subtasks/:subId', (req, res) => {
  try {
    const { title, is_completed, sort_order } = req.body;
    const subtask = todoService.updateSubtask(req.params.id, req.params.subId, {
      title, is_completed, sort_order
    });
    if (!subtask) {
      return res.status(404).json({ error: '子任务不存在' });
    }
    res.json({ subtask });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/todos/:id/subtasks/:subId/complete - 切换子任务完成状态
router.patch('/:id/subtasks/:subId/complete', (req, res) => {
  try {
    const subtask = todoService.toggleSubtaskComplete(req.params.id, req.params.subId);
    if (!subtask) {
      return res.status(404).json({ error: '子任务不存在' });
    }
    res.json({ subtask });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/todos/:id/subtasks/:subId - 删除子任务
router.delete('/:id/subtasks/:subId', (req, res) => {
  try {
    const deleted = todoService.deleteSubtask(req.params.id, req.params.subId);
    if (!deleted) {
      return res.status(404).json({ error: '子任务不存在' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
