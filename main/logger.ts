import fs from 'fs';
import path from 'path';
import { app } from 'electron';

function getLogPath() {
  const isDev = !app.isPackaged;
  const basePath = isDev ? __dirname : app.getPath('userData');
  return path.join(basePath, 'hfpis.log');
}

export function logInfo(message: string) {
  const logEntry = `[${new Date().toISOString()}] INFO: ${message}\n`;
  fs.appendFileSync(getLogPath(), logEntry);
}

export function logError(error: unknown) {
  const message = error instanceof Error ? error.stack || error.message : String(error);
  const logEntry = `[${new Date().toISOString()}] ERROR: ${message}\n`;
  fs.appendFileSync(getLogPath(), logEntry);
}
