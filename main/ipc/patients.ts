import { ipcMain } from 'electron';
import { getDb, logActivity } from '../database';
import { triggerImmediateSync } from '../network/sync';
import { withAuth } from './utils';
import { z } from 'zod';

const PatientSchema = z.object({
  id: z.string().optional().nullable(),
  full_name: z.string().min(2),
  dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sex: z.enum(['Male', 'Female', 'Other']),
  civil_status: z.string().optional().nullable(),
  philhealth_id: z.string().optional().nullable(),
  blood_type: z.string().optional().nullable(),
  occupation: z.string().optional().nullable(),
  nationality: z.string().optional().nullable(),
  religion: z.string().optional().nullable(),
  place_of_birth: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  contact_number: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  mother_name: z.string().optional().nullable(),
  father_name: z.string().optional().nullable(),
  spouse_name: z.string().optional().nullable(),
  emergency_contact_name: z.string().optional().nullable(),
  emergency_contact_number: z.string().optional().nullable(),
  known_allergies: z.string().optional().nullable(),
  current_medications: z.string().optional().nullable(),
  chief_complaint: z.string().optional().nullable(),
});

export function registerPatientHandlers() {
  ipcMain.handle(
    'get-patients',
    withAuth('ALL', null, async () => {
      const data = getDb().prepare(`
        SELECT p.*,
        (SELECT diagnosis FROM medical_cases WHERE patient_id = p.id ORDER BY created_at DESC LIMIT 1) as latest_diagnosis
        FROM patients p
        WHERE p.archived = 0 AND p.deleted_at IS NULL
        ORDER BY p.full_name ASC
      `).all();
      return { success: true, data };
    })
  );

  ipcMain.handle(
    'get-patient-profile',
    withAuth('ALL', z.string(), async (_, id) => {
      const db = getDb();
      const patient = db.prepare('SELECT * FROM patients WHERE id = ?').get(id);
      const cases = db.prepare('SELECT * FROM medical_cases WHERE patient_id = ? AND deleted_at IS NULL ORDER BY created_at DESC').all(id).map((c: any) => ({
        ...c,
        attachments: db.prepare('SELECT * FROM attachments WHERE case_id = ? AND deleted_at IS NULL').all(c.id),
        vitals: db.prepare('SELECT * FROM vitals WHERE case_id = ? AND deleted_at IS NULL').get(c.id),
      }));
      return { success: true, data: { patient, cases } };
    })
  );

  ipcMain.handle(
    'create-patient',
    withAuth(['Admin', 'Doctor', 'Nurse', 'Staff'], PatientSchema, async (_, d, operator) => {
      const id = `PAT-${Date.now()}`;
      const db = getDb();
      
      db.prepare(`
        INSERT INTO patients (
          id, full_name, dob, sex, civil_status, philhealth_id, blood_type,
          occupation, nationality, religion, place_of_birth, address,
          contact_number, email, mother_name, father_name, spouse_name,
          emergency_contact_name, emergency_contact_number, known_allergies,
          current_medications, created_by, sync_status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
      `).run(
        id, d.full_name, d.dob, d.sex, d.civil_status, d.philhealth_id, d.blood_type,
        d.occupation, d.nationality, d.religion, d.place_of_birth, d.address,
        d.contact_number, d.email, d.mother_name, d.father_name, d.spouse_name,
        d.emergency_contact_name, d.emergency_contact_number, d.known_allergies,
        d.current_medications, operator.id
      );

      if (d.chief_complaint) {
        const caseId = `CASE-${Date.now()}`;
        db.prepare(`
          INSERT INTO medical_cases (id, patient_id, chief_complaint, notes, created_by, sync_status)
          VALUES (?, ?, ?, ?, ?, 'pending')
        `).run(caseId, id, d.chief_complaint, 'Initial registration intake.', operator.id);
        logActivity(operator.id, 'CREATE_CASE', 'medical_cases', caseId, { patientId: id, note: 'Intake' });
      }

      logActivity(operator.id, 'CREATE_PATIENT', 'patients', id, { name: d.full_name });
      triggerImmediateSync();
      return { success: true, data: id };
    })
  );

  ipcMain.handle(
    'update-patient',
    withAuth(['Admin', 'Doctor', 'Nurse', 'Staff'], PatientSchema, async (_, d, operator) => {
      if (!d.id) return { success: false, error: 'Patient ID is required for updates' };
      getDb().prepare(`
        UPDATE patients SET
          full_name = ?, dob = ?, sex = ?, civil_status = ?, philhealth_id = ?, blood_type = ?,
          occupation = ?, nationality = ?, religion = ?, place_of_birth = ?,
          address = ?, contact_number = ?, email = ?,
          mother_name = ?, father_name = ?, spouse_name = ?,
          emergency_contact_name = ?, emergency_contact_number = ?,
          updated_at = CURRENT_TIMESTAMP,
          sync_status = 'pending'
        WHERE id = ?
      `).run(
        d.full_name, d.dob, d.sex, d.civil_status, d.philhealth_id, d.blood_type,
        d.occupation, d.nationality, d.religion, d.place_of_birth,
        d.address, d.contact_number, d.email,
        d.mother_name, d.father_name, d.spouse_name,
        d.emergency_contact_name, d.emergency_contact_number,
        d.id
      );
      logActivity(operator.id, 'UPDATE_PATIENT', 'patients', d.id, {});
      triggerImmediateSync();
      return { success: true, data: true };
    })
  );

  ipcMain.handle(
    'archive-patient',
    withAuth(['Admin', 'Doctor'], z.string(), async (_, id, operator) => {
      getDb().prepare(`
        UPDATE patients SET 
          archived = 1, 
          archived_at = CURRENT_TIMESTAMP,
          sync_status = 'pending' 
        WHERE id = ?
      `).run(id);
      logActivity(operator.id, 'ARCHIVE_PATIENT', 'patients', id, {});
      triggerImmediateSync();
      return { success: true, data: true };
    })
  );

  ipcMain.handle(
    'restore-patient',
    withAuth(['Admin', 'Doctor'], z.string(), async (_, id, operator) => {
      getDb().prepare(`
        UPDATE patients SET 
          archived = 0, 
          archived_at = NULL,
          sync_status = 'pending' 
        WHERE id = ?
      `).run(id);
      logActivity(operator.id, 'RESTORE_PATIENT', 'patients', id, {});
      triggerImmediateSync();
      return { success: true, data: true };
    })
  );

  ipcMain.handle(
    'get-archived-records',
    withAuth(['Admin', 'Doctor'], null, async () => {
      const patients = getDb().prepare('SELECT * FROM patients WHERE archived = 1 AND deleted_at IS NULL ORDER BY archived_at DESC').all();
      return { success: true, data: { patients, cases: [] } };
    })
  );

  ipcMain.handle(
    'permanent-delete-patient',
    withAuth(['Admin'], z.string(), async (_, id, operator) => {
      const db = getDb();
      // Soft delete for sync propagation
      db.prepare("UPDATE patients SET deleted_at = CURRENT_TIMESTAMP, sync_status = 'pending' WHERE id = ?").run(id);
      logActivity(operator.id, 'PERMANENT_DELETE_PATIENT', 'patients', id, {});
      triggerImmediateSync();
      return { success: true, data: true };
    })
  );
}
