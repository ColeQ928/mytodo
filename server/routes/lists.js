const express = require('express');
const router = express.Router();
const listService = require('../services/listService');

// GET /api/lists - 获取所有清单
router.get('/', (req, res) => {
  try {
    const includeArchived = req.query.include_archived === 'true';
    const lists = listService.getAll(includeArchived);
    res.json({ lists });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/lists - 创建清单
router.post('/', (req, res) => {
  try {
    const { name, color, sort_order } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: '清单名称不能为空' });
    }
    const list = listService.create({
      name: name.trim(),
      color: color || '#4A90D9',
      sort_order: sort_order || 0
    });
    res.status(201).json({ list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/lists/:id - 更新清单
router.put('/:id', (req, res) => {
  try {
    const { name, color, sort_order, is_archived } = req.body;
    const list = listService.update(req.params.id, { name, color, sort_order, is_archived });
    if (!list) {
      return res.status(404).json({ error: '清单不存在' });
    }
    res.json({ list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/lists/:id - 删除清单（仅可删除已归档的）
router.delete('/:id', (req, res) => {
  try {
    const deleted = listService.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: '清单不存在' });
    }
    res.status(204).send();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/lists/:id/archive - 归档清单
router.post('/:id/archive', (req, res) => {
  try {
    const list = listService.archive(req.params.id);
    if (!list) {
      return res.status(404).json({ error: '清单不存在或已归档' });
    }
    res.json({ list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/lists/:id/restore - 恢复清单
router.post('/:id/restore', (req, res) => {
  try {
    const list = listService.restore(req.params.id);
    if (!list) {
      return res.status(404).json({ error: '清单不存在或未归档' });
    }
    res.json({ list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
