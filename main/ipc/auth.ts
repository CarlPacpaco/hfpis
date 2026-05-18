import { ipcMain } from 'electron';
import { getDb, logActivity } from '../database';
import { supabase, isSupabaseConfigured } from '../supabase';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { withAuth } from './utils';
import { z } from 'zod';

const uuidv4 = () => randomUUID();

export function registerAuthHandlers() {
  ipcMain.handle('auth:login', async (_, { username, password, fullName, role, isFirstUser }) => {
    const db = getDb();
    const email = `${username.toLowerCase()}@hfpis.local`;

    if (isFirstUser) {
      const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
      if (userCount.count === 0) {
        const userId = uuidv4();
        const passwordHash = await bcrypt.hash(password, 12);

        // 1. Create locally
        db.prepare(`
          INSERT INTO users (id, username, full_name, password_hash, role, sync_status)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(userId, username, fullName, passwordHash, role || 'Admin', 'pending');

        // 2. Attempt to create in Supabase if configured
        if (isSupabaseConfigured()) {
          try {
            const { data: sbUser, error: sbError } = await supabase.auth.signUp({
              email,
              password,
              options: {
                data: { full_name: fullName, role: role || 'Admin', local_id: userId }
              }
            });

            if (!sbError && sbUser.user) {
              db.prepare('UPDATE users SET server_id = ?, sync_status = ? WHERE id = ?')
                .run(sbUser.user.id, 'synced', userId);
            }
          } catch (err) {
            console.error('[Supabase] Initial user sync failed:', err);
          }
        }

        logActivity(userId, 'INITIAL_ADMIN_CREATED', 'users', userId, { username });

        return {
          success: true,
          user: { id: userId, username, full_name: fullName, role: role || 'Admin' },
        };
      }
      return { success: false, error: 'System already initialized. Registration disabled.' };
    }

    // AUTH FLOW:
    // 1. Try Supabase first if online
    if (isSupabaseConfigured()) {
      try {
        const { data: sbData, error: sbError } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (!sbError && sbData.user) {
          // Success! Sync local record
          const localUser = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
          const userData = {
            id: localUser?.id || uuidv4(),
            username,
            full_name: sbData.user.user_metadata.full_name || fullName || username,
            role: sbData.user.user_metadata.role || 'Staff',
            server_id: sbData.user.id,
            sync_status: 'synced'
          };

          if (!localUser) {
            const passwordHash = await bcrypt.hash(password, 12);
            db.prepare(`
              INSERT INTO users (id, username, full_name, password_hash, role, server_id, sync_status)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(userData.id, userData.username, userData.full_name, passwordHash, userData.role, userData.server_id, 'synced');
          } else {
            db.prepare('UPDATE users SET server_id = ?, sync_status = ? WHERE id = ?')
              .run(userData.server_id, 'synced', localUser.id);
          }

          logActivity(userData.id, 'LOGIN_SUPABASE', 'users', userData.id, { username });
          return { success: true, user: userData };
        }
      } catch (err) {
        console.warn('[Supabase] Login failed, falling back to local:', err);
      }
    }

    // 2. Fallback to Local Auth (Offline Mode)
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
    if (!user) {
      logActivity(null, 'LOGIN_FAILED', 'users', null, { username, reason: 'User not found' });
      return { success: false, error: 'Invalid username or password' };
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      logActivity(user.id, 'LOGIN_FAILED', 'users', user.id, { username, reason: 'Wrong password' });
      return { success: false, error: 'Invalid username or password' };
    }

    logActivity(user.id, 'LOGIN_LOCAL', 'users', user.id, { username });
    return {
      success: true,
      user: {
        id: user.id,
        username: user.username,
        full_name: user.full_name,
        role: user.role,
      },
    };
  });

  ipcMain.handle(
    'auth:change-password',
    withAuth(
      'ALL',
      z.object({ userId: z.string(), currentPassword: z.string(), newPassword: z.string() }),
      async (_, { userId, currentPassword, newPassword }, operator) => {
        if (userId !== operator.id && operator.role !== 'Admin') {
           return { success: false, error: 'Cannot change password for another user' };
        }

        const db = getDb();
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as any;
        if (!user) return { success: false, error: 'User not found' };

        // Admins can bypass current password check for other users
        if (userId === operator.id || !currentPassword) {
            const match = await bcrypt.compare(currentPassword, user.password_hash);
            if (!match) return { success: false, error: 'Current password is incorrect' };
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, userId);
        logActivity(operator.id, 'PASSWORD_CHANGED', 'users', userId, {});
        return { success: true };
      }
    )
  );

  ipcMain.handle(
    'auth:logout',
    withAuth('ALL', z.object({ userId: z.string() }), async (_, { userId }, operator) => {
      logActivity(operator.id, 'LOGOUT', 'users', userId, {});
      return { success: true };
    })
  );
}
