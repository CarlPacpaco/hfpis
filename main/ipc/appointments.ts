import { ipcMain } from 'electron';
import { getDb, logActivity } from '../database';
import { withAuth } from './utils';
import { z } from 'zod';

const AppointmentSchema = z.object({
  id: z.string().optional(),
  patient_id: z.string(),
  scheduled_at: z.string(),
  status: z.enum(['Scheduled', 'Completed', 'Cancelled', 'No-show']).optional(),
  notes: z.string().optional().nullable(),
});

export function registerAppointmentHandlers() {
  ipcMain.handle(
    'get-appointments',
    withAuth('ALL', z.string().optional(), async (_, date) => {
      const db = getDb();
      let query = `
        SELECT a.*, p.full_name as patient_name 
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
      `;
      let params: any[] = [];

      if (date) {
        // SQLite date() function extracts YYYY-MM-DD from ISO-8601 strings
        query += ` WHERE date(a.scheduled_at, 'localtime') = date(?)`;
        params.push(date);
      }
      
      query += ` ORDER BY a.scheduled_at ASC`;

      const data = db.prepare(query).all(...params);
      return { success: true, data };
    })
  );

  ipcMain.handle(
    'get-patient-appointments',
    withAuth('ALL', z.string(), async (_, patientId) => {
      const db = getDb();
      const data = db.prepare(`
        SELECT a.*, p.full_name as patient_name 
        FROM appointments a
        JOIN patients p ON a.patient_id = p.id
        WHERE a.patient_id = ?
        ORDER BY a.scheduled_at DESC
      `).all(patientId);
      return { success: true, data };
    })
  );

  ipcMain.handle(
    'create-appointment',
    withAuth(['Admin', 'Doctor', 'Nurse', 'Staff'], AppointmentSchema, async (_, d, operator) => {
      console.log('IPC: create-appointment received:', d);
      const id = `APT-${Date.now()}`;
      const db = getDb();
      
      // Check for conflicts: Look for any existing appointment at the exact same datetime
      const existing = db.prepare(`
        SELECT id FROM appointments 
        WHERE scheduled_at = ? 
        AND status = 'Scheduled'
      `).get(d.scheduled_at);

      if (existing) {
        console.log('IPC: create-appointment conflict found for timestamp:', d.scheduled_at);
        return { success: false, error: 'Scheduling conflict: This exact time slot is already taken.' };
      }

      db.prepare(`
        INSERT INTO appointments (id, patient_id, scheduled_at, status, notes, created_by, sync_status)
        VALUES (?, ?, ?, ?, ?, ?, 'pending')
      `).run(
        id, d.patient_id, d.scheduled_at, d.status || 'Scheduled', d.notes, operator.id
      );

      console.log('IPC: create-appointment success, ID:', id);
      logActivity(operator.id, 'CREATE_APPOINTMENT', 'appointments', id, { patientId: d.patient_id, time: d.scheduled_at });
      return { success: true, data: id };
    })
  );

  ipcMain.handle(
    'update-appointment-status',
    withAuth(['Admin', 'Doctor', 'Nurse', 'Staff'], z.object({ id: z.string(), status: z.enum(['Scheduled', 'Completed', 'Cancelled', 'No-show']) }), async (_, { id, status }, operator) => {
      getDb().prepare(`
        UPDATE appointments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `).run(status, id);

      logActivity(operator.id, 'UPDATE_APPOINTMENT_STATUS', 'appointments', id, { status });
      return { success: true, data: true };
    })
  );
}
