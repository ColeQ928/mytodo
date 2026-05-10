require('dotenv').config();
const express = require('express');
const path = require('path');
const { initDatabase, saveDatabase } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Routes
const listRoutes = require('./routes/lists');
const todoRoutes = require('./routes/todos');
const settingsRoutes = require('./routes/settings');
const kanbanRoutes = require('./routes/kanban');
const settingsService = require('./services/settingsService');

app.use('/api/lists', listRoutes);
app.use('/api/todos', todoRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/kanban', kanbanRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: 'connected' });
});

// Save database periodically
setInterval(saveDatabase, 5000);

// Save database on exit
process.on('SIGINT', () => {
  saveDatabase();
  process.exit(0);
});

process.on('SIGTERM', () => {
  saveDatabase();
  process.exit(0);
});

// Start server
initDatabase().then(() => {
  settingsService.initDefaults();
  app.listen(PORT, () => {
    console.log(`MyTodo server running at http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
