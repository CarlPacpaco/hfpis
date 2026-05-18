import { ipcMain, safeStorage } from 'electron';
import { getSetting, setSetting, hasUser } from '../database';
import { logError } from '../logger';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { setSession } from './session';
import { withAuth } from './utils';
import { z } from 'zod';

const SESSION_PATH = path.join(app.getPath('userData'), 'session.enc');

export function registerSettingsHandlers() {
  ipcMain.handle('save-session', async (_, session) => {
    if (!session) return;
    const encrypted = safeStorage.encryptString(JSON.stringify(session));
    fs.writeFileSync(SESSION_PATH, encrypted);
    setSession(session);
  });

  ipcMain.handle('load-session', async () => {
    if (fs.existsSync(SESSION_PATH)) {
      try {
        const encrypted = fs.readFileSync(SESSION_PATH);
        const decrypted = safeStorage.decryptString(encrypted);
        const session = JSON.parse(decrypted);

        setSession(session);
        return { user: session };
      } catch {
        return null;
      }
    }
    return null;
  });

  ipcMain.handle('clear-session', async () => {
    if (fs.existsSync(SESSION_PATH)) fs.unlinkSync(SESSION_PATH);
    setSession(null);
  });

  // Safe checks
  ipcMain.handle('check-has-user', async () => hasUser());

  // Protected settings
  ipcMain.handle(
    'get-setting',
    withAuth('ALL', z.string(), async (_, key) => getSetting(key))
  );

  ipcMain.handle(
    'set-setting',
    withAuth('ALL', z.object({ key: z.string(), value: z.string() }), async (_, { key, value }) => {
      setSetting(key, value);
      return { success: true, data: true };
    })
  );
}
