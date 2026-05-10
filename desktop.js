const { exec } = require('child_process');
const path = require('path');
const http = require('http');
const fs = require('fs');

const isPkg = process.pkg;
const PORT = process.env.PORT || 3000;

// Determine base path
const basePath = isPkg ? path.dirname(process.execPath) : __dirname;
const dataDir = path.join(basePath, 'data');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Set database path environment variable
process.env.MYTODO_DB_PATH = path.join(dataDir, 'mytodo.db');
process.env.PORT = String(PORT);

// Function to check if server is ready
function waitForServer(retries = 0, maxRetries = 30) {
  return new Promise((resolve, reject) => {
    if (retries >= maxRetries) {
      reject(new Error('Server failed to start'));
      return;
    }

    http.get(`http://localhost:${PORT}/api/health`, (res) => {
      if (res.statusCode === 200) {
        resolve();
      } else {
        setTimeout(() => waitForServer(retries + 1, maxRetries).then(resolve).catch(reject), 500);
      }
    }).on('error', () => {
      setTimeout(() => waitForServer(retries + 1, maxRetries).then(resolve).catch(reject), 500);
    });
  });
}

// Function to open browser
function openBrowser(url) {
  if (process.platform === 'win32') {
    exec(`start ${url}`);
  } else if (process.platform === 'darwin') {
    exec(`open ${url}`);
  } else {
    exec(`xdg-open ${url}`);
  }
}

if (isPkg) {
  // In pkg environment, require server directly
  console.log('Starting MyTodo server (pkg mode)...');

  // Set working directory for module resolution
  process.chdir(basePath);

  // Load and start the Express server
  const express = require('express');
  const expressApp = express();

  // Load dotenv
  require('dotenv').config();

  // Middleware
  expressApp.use(express.json());
  expressApp.use(express.static(path.join(basePath, 'public')));

  // Routes
  expressApp.use('/api/lists', require('./server/routes/lists'));
  expressApp.use('/api/todos', require('./server/routes/todos'));
  expressApp.use('/api/settings', require('./server/routes/settings'));
  expressApp.use('/api/kanban', require('./server/routes/kanban'));

  expressApp.get('/api/health', (req, res) => {
    res.json({ status: 'ok', db: 'connected' });
  });

  // Initialize database
  const { initDatabase, saveDatabase } = require('./server/config/database');

  // Save database periodically
  const saveInterval = setInterval(saveDatabase, 5000);

  // Start server
  const server = expressApp.listen(PORT, '127.0.0.1', async () => {
    console.log(`MyTodo server running at http://localhost:${PORT}`);

    try {
      await initDatabase();

      // Initialize default settings
      const settingsService = require('./server/services/settingsService');
      settingsService.initDefaults();

      // Open browser
      openBrowser(`http://localhost:${PORT}`);
    } catch (err) {
      console.error('Failed to initialize database:', err);
      process.exit(1);
    }
  });

  // Handle graceful shutdown
  function cleanup() {
    console.log('Shutting down server...');
    clearInterval(saveInterval);
    saveDatabase();
    server.close(() => {
      process.exit(0);
    });
  }

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('exit', cleanup);

  if (process.platform === 'win32') {
    process.on('SIGBREAK', cleanup);
  }
} else {
  // In normal Node.js environment, spawn server process
  const { spawn } = require('child_process');

  console.log('Starting MyTodo server (development mode)...');

  const serverPath = path.join(__dirname, 'server', 'index.js');
  const serverProcess = spawn(process.execPath, [serverPath], {
    stdio: 'pipe',
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: 'production'
    },
    cwd: __dirname
  });

  serverProcess.stdout.on('data', (data) => {
    console.log(`[Server] ${data.toString().trim()}`);
  });

  serverProcess.stderr.on('data', (data) => {
    console.error(`[Server Error] ${data.toString().trim()}`);
  });

  serverProcess.on('error', (err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });

  serverProcess.on('exit', (code) => {
    console.log(`Server exited with code ${code}`);
    process.exit(code);
  });

  // Wait for server to be ready, then open browser
  waitForServer()
    .then(() => {
      console.log(`Server is ready at http://localhost:${PORT}`);
      openBrowser(`http://localhost:${PORT}`);
    })
    .catch((err) => {
      console.error('Failed to start application:', err);
      process.exit(1);
    });

  // Handle graceful shutdown
  function cleanup() {
    console.log('Shutting down server...');
    serverProcess.kill('SIGTERM');
  }

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('exit', cleanup);

  if (process.platform === 'win32') {
    process.on('SIGBREAK', cleanup);
  }
}
