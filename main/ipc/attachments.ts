import { ipcMain, app, shell } from 'electron';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getDb, logActivity } from '../database';
import { withAuth } from './utils';
import { z } from 'zod';

const ATTACHMENTS_DIR = path.join(app.getPath('userData'), 'attachments');

// Ensure attachments directory exists
if (!fs.existsSync(ATTACHMENTS_DIR)) {
  fs.mkdirSync(ATTACHMENTS_DIR, { recursive: true });
}

export function registerAttachmentHandlers() {
  ipcMain.handle(
    'get-attachments',
    withAuth('ALL', z.object({ patientId: z.string(), caseId: z.string().optional() }), async (_, { patientId, caseId }) => {
      const db = getDb();
      let query = `
        SELECT a.*, u.full_name as uploaded_by_name 
        FROM attachments a
        LEFT JOIN users u ON a.uploaded_by = u.id
        WHERE a.patient_id = ?
      `;
      const params: any[] = [patientId];

      if (caseId) {
        query += ` AND a.case_id = ?`;
        params.push(caseId);
      }
      
      query += ` ORDER BY a.uploaded_at DESC`;

      const data = db.prepare(query).all(...params);
      return { success: true, data };
    })
  );

  ipcMain.handle(
    'upload-attachment',
    withAuth(['Admin', 'Doctor', 'Nurse', 'Staff'], z.object({
      patientId: z.string(),
      caseId: z.string().optional(),
      sourcePath: z.string(),
      fileName: z.string(),
      mimeType: z.string().optional()
    }), async (_, d, operator) => {
      
      if (!fs.existsSync(d.sourcePath)) {
        throw new Error('Source file does not exist or cannot be read.');
      }

      const id = `ATT-${Date.now()}`;
      const ext = path.extname(d.fileName);
      const secureFileName = `${id}${ext}`;
      const destPath = path.join(ATTACHMENTS_DIR, secureFileName);

      // Copy file to secure storage
      fs.copyFileSync(d.sourcePath, destPath);
      
      // Calculate checksum and size
      const fileBuffer = fs.readFileSync(destPath);
      const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      const stats = fs.statSync(destPath);

      getDb().prepare(`
        INSERT INTO attachments (id, case_id, patient_id, file_name, file_path, file_size, mime_type, checksum, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, d.caseId || null, d.patientId, d.fileName, destPath, stats.size, d.mimeType || 'application/octet-stream', checksum, operator.id
      );

      logActivity(operator.id, 'UPLOAD_ATTACHMENT', 'attachments', id, { patientId: d.patientId, fileName: d.fileName });
      return { success: true, data: id };
    })
  );

  ipcMain.handle(
    'open-attachment',
    withAuth('ALL', z.string(), async (_, attachmentId) => {
      const db = getDb();
      const row = db.prepare('SELECT file_path FROM attachments WHERE id = ?').get(attachmentId) as any;
      if (!row || !fs.existsSync(row.file_path)) {
        throw new Error('File not found in secure storage.');
      }
      
      const error = await shell.openPath(row.file_path);
      if (error) throw new Error(error);
      
      return { success: true, data: true };
    })
  );

  ipcMain.handle(
    'delete-attachment',
    withAuth(['Admin', 'Doctor'], z.string(), async (_, attachmentId, operator) => {
      const db = getDb();
      const row = db.prepare('SELECT file_path, patient_id FROM attachments WHERE id = ?').get(attachmentId) as any;
      
      if (row) {
        // Attempt to physically delete
        if (fs.existsSync(row.file_path)) {
          fs.unlinkSync(row.file_path);
        }
        
        db.prepare('DELETE FROM attachments WHERE id = ?').run(attachmentId);
        logActivity(operator.id, 'DELETE_ATTACHMENT', 'attachments', attachmentId, { patientId: row.patient_id });
      }
      
      return { success: true, data: true };
    })
  );
}
