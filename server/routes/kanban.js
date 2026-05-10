const express = require('express');
const router = express.Router();
const kanbanService = require('../services/kanbanService');

// GET /api/kanban/:listId - 获取看板配置和任务数据
router.get('/:listId', (req, res) => {
  try {
    const data = kanbanService.getBoardData(req.params.listId);
    if (!data) {
      return res.json({ config: null, todosByColumn: {} });
    }
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/kanban/:listId - 保存看板配置
router.put('/:listId', (req, res) => {
  try {
    const { columns } = req.body;
    if (!columns || !Array.isArray(columns)) {
      return res.status(400).json({ error: '列配置必须是一个数组' });
    }
    const config = kanbanService.saveConfig(req.params.listId, columns);
    res.json({ config });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/kanban/:listId/move - 移动任务到指定列
router.patch('/:listId/move', (req, res) => {
  try {
    const { todoId, columnId, columns } = req.body;
    if (!todoId || !columnId || !columns) {
      return res.status(400).json({ error: '需要提供 todoId, columnId 和 columns' });
    }
    const todo = kanbanService.moveTodo(todoId, req.params.listId, columnId, columns);
    if (!todo) {
      return res.status(404).json({ error: '任务或列不存在' });
    }
    res.json({ todo });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/kanban/templates - 获取预设模板
router.get('/templates', (req, res) => {
  res.json({ templates: kanbanService.TEMPLATES });
});

module.exports = router;
