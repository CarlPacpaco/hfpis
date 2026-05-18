import { ipcMain, app, dialog } from 'electron';
import fs from 'fs';
import path from 'path';
import { getDb, logActivity } from '../database';
import { withAuth } from './utils';
import { z } from 'zod';

const DB_PATH = path.join(app.getPath('userData'), 'hfpis_main.db');
const KEY_PATH = path.join(app.getPath('userData'), 'db_key.enc');

export function registerBackupHandlers() {
  ipcMain.handle(
    'backup-create',
    withAuth(['Admin'], z.object({}), async (_, __, operator) => {
      
      const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Create Database Backup',
        defaultPath: `hfpis_backup_${new Date().toISOString().split('T')[0]}.db`,
        filters: [{ name: 'SQLite Database', extensions: ['db'] }]
      });

      if (canceled || !filePath) {
        return { success: false, error: 'Cancelled' };
      }

      // SQLite WAL checkpoint before copy
      const db = getDb();
      db.pragma('wal_checkpoint(TRUNCATE)');

      // Copy encrypted DB
      fs.copyFileSync(DB_PATH, filePath);

      // Decrypt the key to give to the user
      // We must read KEY_PATH and use safeStorage to decrypt
      const { safeStorage } = require('electron');
      let rawKey = '';
      if (fs.existsSync(KEY_PATH)) {
        const encryptedKey = fs.readFileSync(KEY_PATH);
        try {
          rawKey = safeStorage.decryptString(encryptedKey);
        } catch (e) {
          throw new Error('Database encryption key could not be decrypted for backup.');
        }
      }

      logActivity(operator.id, 'BACKUP_CREATE', 'system', null, { filePath });

      return { success: true, data: { filePath, backupKey: rawKey } };
    })
  );

  ipcMain.handle(
    'backup-restore',
    withAuth(['Admin'], z.object({ backupKey: z.string() }), async (_, { backupKey }, operator) => {
      
      const { canceled, filePaths } = await dialog.showOpenDialog({
        title: 'Restore Database Backup',
        properties: ['openFile'],
        filters: [{ name: 'SQLite Database', extensions: ['db'] }]
      });

      if (canceled || filePaths.length === 0) {
        return { success: false, error: 'Cancelled' };
      }

      const backupPath = filePaths[0];

      // Validate the key by attempting to open the backup DB
      const Database = require('better-sqlite3-multiple-ciphers');
      try {
        const testDb = new Database(backupPath);
        testDb.pragma(`key = '${backupKey}'`);
        // Simple query to verify decryption
        testDb.prepare('SELECT count(*) FROM sqlite_master').get();
        testDb.close();
      } catch (e) {
        return { success: false, error: 'Invalid recovery key or corrupted backup file.' };
      }

      logActivity(operator.id, 'BACKUP_RESTORE_INITIATED', 'system', null, { backupPath });

      // If valid, we must instruct the user to restart the app, but before that, we stage the restore.
      // We will copy the backup to DB_PATH.restore and the key to KEY_PATH.restore
      // Then on next launch, the app will replace the active ones.
      // Or we can just copy them directly if we close the DB connection first.
      
      const db = getDb();
      db.close();

      // Backup current DB just in case
      fs.copyFileSync(DB_PATH, `${DB_PATH}.prev`);
      if (fs.existsSync(`${DB_PATH}-wal`)) fs.copyFileSync(`${DB_PATH}-wal`, `${DB_PATH}-wal.prev`);
      
      // Overwrite DB
      fs.copyFileSync(backupPath, DB_PATH);
      
      // Clean up WAL/SHM
      if (fs.existsSync(`${DB_PATH}-wal`)) fs.unlinkSync(`${DB_PATH}-wal`);
      if (fs.existsSync(`${DB_PATH}-shm`)) fs.unlinkSync(`${DB_PATH}-shm`);

      // Overwrite Key
      const { safeStorage } = require('electron');
      const newEncryptedKey = safeStorage.encryptString(backupKey);
      fs.writeFileSync(KEY_PATH, newEncryptedKey);

      // Force app to restart
      setTimeout(() => {
        app.relaunch();
        app.exit(0);
      }, 1000);

      return { success: true, data: true };
    })
  );
}
