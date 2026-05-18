import { app, BrowserWindow, dialog, session } from 'electron';
import path from 'path';
import { initDatabase } from './database';
import { registerAllHandlers } from './ipc/index';
import { logInfo, logError } from './logger';
import { startSyncEngine } from './network/sync';

let mainWindow: BrowserWindow | null = null;

async function createWindow() {
  logInfo('Creating main window...');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    title: 'HFPIS',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (app.isPackaged) {
    mainWindow.setMenu(null);
  }

  const isDev = !app.isPackaged;
  if (isDev) {
    logInfo('Loading Dev URL: http://127.0.0.1:5173');
    mainWindow.loadURL('http://127.0.0.1:5173');
    mainWindow.webContents.openDevTools();
  } else {
    const indexPath = path.join(app.getAppPath(), 'dist/index.html');
    logInfo(`Loading Production File: ${indexPath}`);
    mainWindow.loadFile(indexPath).catch((err) => {
      logError(`Failed to load index.html: ${err.message}`);
    });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    logInfo('App starting up...');
    await initDatabase();
    logInfo('Database initialized.');
    registerAllHandlers();
    logInfo('IPC handlers registered.');

    // startSyncEngine(); // Disabled for local-first architecture
    logInfo('Sync engine disabled.');

    // Set CSP
    session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy': [
            "default-src 'self' 'unsafe-inline' data:; script-src 'self' 'unsafe-eval' 'unsafe-inline' data:; connect-src 'self' http://127.0.0.1:5173 ws://127.0.0.1:5173; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline';"
          ]
        }
      });
    });

    createWindow();
    logInfo('App ready and window created.');
  } catch (err: any) {
    logError(`CRITICAL STARTUP ERROR: ${err.message}`);
    dialog.showErrorBox(
      'Startup Error',
      `The application failed to start: ${err.message}`
    );
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

export function getMainWindow() {
  return mainWindow;
}
