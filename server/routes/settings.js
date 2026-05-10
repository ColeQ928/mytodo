const express = require('express');
const router = express.Router();
const settingsService = require('../services/settingsService');

// GET /api/settings - 获取所有设置
router.get('/', (req, res) => {
  try {
    const settings = settingsService.getAll();
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/settings/:key - 获取单个设置
router.get('/:key', (req, res) => {
  try {
    const value = settingsService.get(req.params.key);
    res.json({ key: req.params.key, value });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings - 批量更新设置
router.put('/', (req, res) => {
  try {
    const settings = settingsService.setMultiple(req.body);
    res.json({ settings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings/:key - 更新单个设置
router.put('/:key', (req, res) => {
  try {
    const { value } = req.body;
    if (value === undefined) {
      return res.status(400).json({ error: '值不能为空' });
    }
    const result = settingsService.set(req.params.key, value);
    res.json({ result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
