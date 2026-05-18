import { ipcMain } from 'electron';
import { getDb, logActivity } from '../database';
import { withAuth } from './utils';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { z } from 'zod';

const uuidv4 = () => randomUUID();

export function registerUserHandlers() {
  ipcMain.handle(
    'users:list',
    withAuth(['Admin'], null, async () => {
      const db = getDb();
      // Exclude password hashes from response
      const users = db.prepare('SELECT id, username, full_name, role, created_at FROM users ORDER BY created_at DESC').all();
      return { success: true, data: users };
    })
  );

  ipcMain.handle(
    'users:create',
    withAuth(
      ['Admin'],
      z.object({
        username: z.string().min(3),
        fullName: z.string().min(2),
        password: z.string().min(8),
        role: z.enum(['Admin', 'Doctor', 'Nurse', 'Staff']),
      }),
      async (_, { username, fullName, password, role }, operator) => {
        const db = getDb();
        
        const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
        if (existing) {
          return { success: false, error: 'Username already exists' };
        }

        const userId = uuidv4();
        const passwordHash = await bcrypt.hash(password, 12);

        db.prepare(`
          INSERT INTO users (id, username, full_name, password_hash, role)
          VALUES (?, ?, ?, ?, ?)
        `).run(userId, username, fullName, passwordHash, role);

        logActivity(operator.id, 'CREATE_USER', 'users', userId, { role, targetUsername: username });
        return { success: true, data: { id: userId, username, fullName, role } };
      }
    )
  );

  ipcMain.handle(
    'users:delete',
    withAuth(['Admin'], z.string(), async (_, targetId, operator) => {
      if (operator.id === targetId) {
        return { success: false, error: 'Cannot delete your own account' };
      }

      const db = getDb();
      db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
      logActivity(operator.id, 'DELETE_USER', 'users', targetId, {});
      
      return { success: true, data: true };
    })
  );
}
