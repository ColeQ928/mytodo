const { app, BrowserWindow } = require('electron');
const path = require('path');
const express = require('express');

// Keep global reference to prevent garbage collection
let mainWindow = null;
let serverInstance = null;

// Set database path for Electron environment
// In development: use relative path (data/mytodo.db)
// In production: use user data directory
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function getDatabasePath() {
  if (isDev) {
    return path.join(__dirname, 'data', 'mytodo.db');
  } else {
    const userDataPath = app.getPath('userData');
    return path.join(userDataPath, 'mytodo.db');
  }
}

// Set environment variable for database module
process.env.MYTODO_DB_PATH = getDatabasePath();

function createServer() {
  return new Promise((resolve, reject) => {
    // Load environment variables
    require('dotenv').config();

    const expressApp = express();
    const { initDatabase, getDb, saveDatabase } = require('./server/config/database');

    // Middleware
    expressApp.use(express.json());
    expressApp.use(express.static(path.join(__dirname, 'public')));

    // Routes
    const listRoutes = require('./server/routes/lists');
    const todoRoutes = require('./server/routes/todos');
    const settingsRoutes = require('./server/routes/settings');
    const kanbanRoutes = require('./server/routes/kanban');

    expressApp.use('/api/lists', listRoutes);
    expressApp.use('/api/todos', todoRoutes);
    expressApp.use('/api/settings', settingsRoutes);
    expressApp.use('/api/kanban', kanbanRoutes);

    // Health check
    expressApp.get('/api/health', (req, res) => {
      res.json({ status: 'ok', db: 'connected' });
    });

    // Save database periodically
    const saveInterval = setInterval(saveDatabase, 5000);

    // Find available port and start server
    const server = expressApp.listen(0, '127.0.0.1', async () => {
      const port = server.address().port;
      console.log(`Express server running on port ${port}`);

      // Initialize database
      try {
        await initDatabase();
        console.log('Database initialized');

        // Initialize default settings
        const settingsService = require('./server/services/settingsService');
        settingsService.initDefaults();

        serverInstance = { server, saveInterval, port };
        resolve(port);
      } catch (err) {
        reject(err);
      }
    });

    server.on('error', (err) => {
      reject(err);
    });
  });
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 800,
    minHeight: 600,
    title: 'MyTodo',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load the Express server
  mainWindow.loadURL(`http://127.0.0.1:${port}`);

  // Open DevTools in development mode
  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// App lifecycle
app.whenReady().then(async () => {
  try {
    const port = await createServer();
    createWindow(port);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow(serverInstance.port);
      }
    });
  } catch (err) {
    console.error('Failed to start MyTodo:', err);
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Save database on exit
app.on('before-quit', () => {
  if (serverInstance) {
    clearInterval(serverInstance.saveInterval);
    const { saveDatabase } = require('./server/config/database');
    saveDatabase();
    serverInstance.server.close();
  }
});
