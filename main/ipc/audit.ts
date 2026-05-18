import { ipcMain } from 'electron';
import { getDb } from '../database';
import { withAuth } from './utils';
import { z } from 'zod';

const AuditLogFiltersSchema = z.object({
  username: z.string().optional(),
  action: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.number().optional(),
  limit: z.number().optional(),
});

export function registerAuditHandlers() {
  ipcMain.handle(
    'get-audit-logs',
    withAuth(['Admin'], AuditLogFiltersSchema, async (_, filters) => {
      const db = getDb();
      
      const page = filters.page || 1;
      const limit = filters.limit || 50;
      const offset = (page - 1) * limit;

      let baseQuery = `
        FROM audit_logs a
        LEFT JOIN users u ON a.user_id = u.id
        WHERE 1=1
      `;
      const params: any[] = [];

      if (filters.username) {
        baseQuery += ` AND u.username LIKE ?`;
        params.push(`%${filters.username}%`);
      }
      
      if (filters.action) {
        baseQuery += ` AND a.action = ?`;
        params.push(filters.action);
      }

      if (filters.startDate) {
        baseQuery += ` AND date(a.created_at) >= date(?)`;
        params.push(filters.startDate);
      }

      if (filters.endDate) {
        baseQuery += ` AND date(a.created_at) <= date(?)`;
        params.push(filters.endDate);
      }

      const countRow = db.prepare(`SELECT count(*) as total ${baseQuery}`).get(...params) as { total: number };
      const total = countRow.total;

      const dataQuery = `
        SELECT a.id, a.user_id, u.username, a.action, a.target_table, a.target_id, a.metadata, a.created_at
        ${baseQuery}
        ORDER BY a.created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      params.push(limit, offset);
      const logs = db.prepare(dataQuery).all(...params);

      return { success: true, data: { logs, total } };
    })
  );

  ipcMain.handle(
    'export-audit-logs',
    withAuth(['Admin'], AuditLogFiltersSchema, async (_, filters) => {
      const db = getDb();
      let baseQuery = `
        FROM audit_logs a
        LEFT JOIN users u ON a.user_id = u.id
        WHERE 1=1
      `;
      const params: any[] = [];
      if (filters.username) { baseQuery += ` AND u.username LIKE ?`; params.push(`%${filters.username}%`); }
      if (filters.action) { baseQuery += ` AND a.action = ?`; params.push(filters.action); }
      if (filters.startDate) { baseQuery += ` AND date(a.created_at) >= date(?)`; params.push(filters.startDate); }
      if (filters.endDate) { baseQuery += ` AND date(a.created_at) <= date(?)`; params.push(filters.endDate); }

      const dataQuery = `
        SELECT a.id, u.username, a.action, a.target_table, a.target_id, a.metadata, a.created_at
        ${baseQuery}
        ORDER BY a.created_at DESC
      `;
      const logs = db.prepare(dataQuery).all(...params);

      // Generate CSV string
      const header = ['ID', 'User', 'Action', 'Target Table', 'Target ID', 'Metadata', 'Timestamp'];
      const rows = logs.map((l: any) => [
        l.id, l.username || 'System', l.action, l.target_table, l.target_id, 
        l.metadata ? l.metadata.replace(/"/g, '""') : '', l.created_at
      ]);
      
      const csv = [header, ...rows]
        .map(row => row.map((cell: any) => `"${cell}"`).join(','))
        .join('\n');

      const { dialog } = require('electron');
      const fs = require('fs');
      
      const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Export Audit Logs',
        defaultPath: 'hfpis_audit_logs.csv',
        filters: [{ name: 'CSV', extensions: ['csv'] }]
      });

      if (!canceled && filePath) {
        fs.writeFileSync(filePath, csv);
        return { success: true, data: filePath };
      }
      return { success: false, error: 'Cancelled' };
    })
  );
}
