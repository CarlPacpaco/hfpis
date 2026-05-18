import { ipcMain } from 'electron';
import { getDb, logActivity } from '../database';
import { withAuth } from './utils';
import { z } from 'zod';

const MedicalCaseSchema = z.object({
  id: z.string().optional(),
  patient_id: z.string(),
  chief_complaint: z.string().optional().nullable(),
  diagnosis: z.string().optional().nullable(),
  icd10_code: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const VitalsSchema = z.object({
  id: z.string().optional(),
  case_id: z.string(),
  patient_id: z.string(),
  bp_systolic: z.number().optional().nullable(),
  bp_diastolic: z.number().optional().nullable(),
  temperature: z.number().optional().nullable(),
  heart_rate: z.number().optional().nullable(),
  weight: z.number().optional().nullable(),
  height: z.number().optional().nullable(),
});

export function registerCaseHandlers() {
  ipcMain.handle(
    'create-medical-case',
    withAuth(['Admin', 'Doctor', 'Nurse', 'Staff'], MedicalCaseSchema, async (_, d, operator) => {
      const id = `CASE-${Date.now()}`;
      const db = getDb();
      
      db.prepare(`
        INSERT INTO medical_cases (id, patient_id, chief_complaint, diagnosis, icd10_code, notes, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, d.patient_id, d.chief_complaint, d.diagnosis, d.icd10_code, d.notes, operator.id
      );

      logActivity(operator.id, 'CREATE_CASE', 'medical_cases', id, { patientId: d.patient_id });
      return { success: true, data: id };
    })
  );

  ipcMain.handle(
    'update-medical-case',
    withAuth(['Admin', 'Doctor'], MedicalCaseSchema, async (_, d, operator) => {
      if (!d.id) throw new Error('Case ID required');
      
      getDb().prepare(`
        UPDATE medical_cases 
        SET chief_complaint = ?, diagnosis = ?, icd10_code = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(d.chief_complaint, d.diagnosis, d.icd10_code, d.notes, d.id);

      logActivity(operator.id, 'UPDATE_CASE', 'medical_cases', d.id, { changes: 'Content updated' });
      return { success: true, data: true };
    })
  );

  ipcMain.handle(
    'get-medical-case',
    withAuth('ALL', z.string(), async (_, caseId) => {
      const db = getDb();
      const medCase = db.prepare(`
        SELECT m.*, u.full_name as doctor_name 
        FROM medical_cases m
        LEFT JOIN users u ON m.created_by = u.id
        WHERE m.id = ?
      `).get(caseId);

      if (!medCase) throw new Error('Case not found');

      const vitals = db.prepare(`SELECT * FROM vitals WHERE case_id = ? ORDER BY recorded_at DESC`).all(caseId);
      
      return { success: true, data: { case: medCase, vitals } };
    })
  );

  ipcMain.handle(
    'save-vitals',
    withAuth(['Admin', 'Doctor', 'Nurse'], VitalsSchema, async (_, d, operator) => {
      const id = d.id || `VIT-${Date.now()}`;
      const db = getDb();
      
      if (d.id) {
        // Update existing vitals
        db.prepare(`
          UPDATE vitals 
          SET bp_systolic = ?, bp_diastolic = ?, temperature = ?, heart_rate = ?, weight = ?, height = ?
          WHERE id = ?
        `).run(d.bp_systolic, d.bp_diastolic, d.temperature, d.heart_rate, d.weight, d.height, id);
        logActivity(operator.id, 'UPDATE_VITALS', 'vitals', id, { caseId: d.case_id });
      } else {
        // Insert new vitals
        db.prepare(`
          INSERT INTO vitals (id, case_id, patient_id, bp_systolic, bp_diastolic, temperature, heart_rate, weight, height, recorded_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(id, d.case_id, d.patient_id, d.bp_systolic, d.bp_diastolic, d.temperature, d.heart_rate, d.weight, d.height, operator.id);
        logActivity(operator.id, 'CREATE_VITALS', 'vitals', id, { caseId: d.case_id });
      }
      
      return { success: true, data: id };
    })
  );
}
