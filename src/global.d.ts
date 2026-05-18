export {};

interface IpcResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

declare global {
  interface Window {
    electronAPI: {
      // Auth
      login: (data: {
        username: string;
        password: string;
        fullName?: string;
        role?: string;
        isFirstUser?: boolean;
      }) => Promise<{ success: boolean; user?: { id: string; username: string; full_name: string; role: string }; error?: string }>;
      logout: (data: { userId: string }) => Promise<IpcResponse>;
      changePassword: (data: {
        userId: string;
        currentPassword: string;
        newPassword: string;
      }) => Promise<IpcResponse>;

      // Session
      saveSession: (session: unknown) => Promise<void>;
      loadSession: () => Promise<{ user: SystemOperator | null } | null>;
      clearSession: () => Promise<void>;
      checkHasUser: () => Promise<boolean>;

      // Patients
      getPatients: () => Promise<IpcResponse<Patient[]>>;
      getPatientProfile: (id: string) => Promise<IpcResponse<{ patient: Patient; cases: MedicalCase[] }>>;
      createPatient: (data: Partial<Patient>) => Promise<IpcResponse<string>>;
      updatePatient: (data: Partial<Patient>) => Promise<IpcResponse>;

      // Cases & Vitals
      createMedicalCase: (data: Partial<MedicalCase>) => Promise<IpcResponse<string>>;
      updateMedicalCase: (data: Partial<MedicalCase>) => Promise<IpcResponse>;
      getMedicalCase: (id: string) => Promise<IpcResponse<{ case: MedicalCase & { doctor_name?: string }; vitals: any[] }>>;
      saveVitals: (data: any) => Promise<IpcResponse<string>>;
      archivePatient: (id: string) => Promise<IpcResponse>;
      restorePatient: (id: string) => Promise<IpcResponse>;
      permanentDeletePatient: (id: string) => Promise<IpcResponse>;
      getArchivedRecords: () => Promise<IpcResponse<{ patients: Patient[]; cases: MedicalCase[] }>>;


      // Appointments
      getAppointments: (date?: string) => Promise<IpcResponse<Appointment[]>>;
      getPatientAppointments: (patientId: string) => Promise<IpcResponse<Appointment[]>>;
      createAppointment: (data: Partial<Appointment>) => Promise<IpcResponse<string>>;
      updateAppointmentStatus: (data: { id: string; status: string }) => Promise<IpcResponse>;

      // Attachments
      getAttachments: (data: { patientId: string; caseId?: string }) => Promise<IpcResponse<Attachment[]>>;
      uploadAttachment: (data: {
        patientId: string;
        caseId?: string;
        sourcePath: string;
        fileName: string;
        mimeType: string;
      }) => Promise<IpcResponse<{ attachmentId: string }>>;
      openAttachment: (attachmentId: string) => Promise<IpcResponse>;
      deleteAttachment: (attachmentId: string) => Promise<IpcResponse>;

      // Lab Results
      getLabResults: (patientId: string) => Promise<IpcResponse<LabResult[]>>;
      createLabResult: (data: Partial<LabResult>) => Promise<IpcResponse<string>>;

      // System
      getSetting: (key: string) => Promise<string | null>;
      setSetting: (key: string, value: string) => Promise<IpcResponse>;
      getAuditLogs: (filters: AuditLogFilters) => Promise<IpcResponse<{ logs: AuditLog[]; total: number }>>;
      exportAuditLogs: (filters: AuditLogFilters) => Promise<IpcResponse<string>>;

      // Backup
      backupCreate: (data: { userId: string }) => Promise<IpcResponse<{ filePath: string; backupKey: string }>>;
      backupRestore: (data: { userId: string; backupKey: string }) => Promise<IpcResponse>;

      // Network
      getNetworkMode: () => Promise<IpcResponse<'Standalone' | 'Hub' | 'Node'>>;
      setNetworkMode: (mode: 'Standalone' | 'Hub' | 'Node') => Promise<IpcResponse<'Standalone' | 'Hub' | 'Node'>>;
      getNetworkStatus: () => Promise<IpcResponse<{
        mode: 'Standalone' | 'Hub' | 'Node';
        isHubRunning: boolean;
        discoveredHubs: Array<{ name: string; host: string; port: number; addresses: string[] }>;
        activeHub: any;
      }>>;
      connectToHub: (hubName: string) => Promise<IpcResponse>;
    };
  }

  interface SystemOperator {
    id: string;
    username: string;
    full_name: string;
    role: 'Admin' | 'Doctor' | 'Nurse' | 'Staff';
  }

  interface Patient {
    id: string;
    full_name: string;
    dob: string;
    sex: 'Male' | 'Female' | 'Other';
    civil_status?: string;
    philhealth_id?: string;
    blood_type?: string;
    occupation?: string;
    nationality?: string;
    religion?: string;
    place_of_birth?: string;
    address?: string;
    contact_number?: string;
    email?: string;
    mother_name?: string;
    father_name?: string;
    spouse_name?: string;
    emergency_contact_name?: string;
    emergency_contact_number?: string;
    known_allergies?: string;
    current_medications?: string;
    archived: number;
    archived_at?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;
    latest_diagnosis?: string;
  }

  interface MedicalCase {
    id: string;
    patient_id: string;
    chief_complaint: string;
    diagnosis?: string;
    icd10_code?: string;
    notes?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;
    attachments?: Attachment[];
    vitals?: Vitals;
  }

  interface Vitals {
    id: string;
    case_id: string;
    patient_id: string;
    bp_systolic?: number;
    bp_diastolic?: number;
    temperature?: number;
    heart_rate?: number;
    weight?: number;
    height?: number;
    recorded_by?: string;
    recorded_at: string;
  }

  interface LabResult {
    id: string;
    case_id?: string;
    patient_id: string;
    test_name: string;
    test_category: string;
    value: number;
    unit: string;
    reference_range_low?: number;
    reference_range_high?: number;
    is_abnormal: number;
    notes?: string;
    recorded_by?: string;
    recorded_at: string;
  }

  interface Appointment {
    id: string;
    patient_id: string;
    patient_name?: string;
    scheduled_at: string;
    status: 'Scheduled' | 'Completed' | 'Cancelled' | 'No-show';
    notes?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;
  }

  interface Attachment {
    id: string;
    case_id?: string;
    patient_id: string;
    file_name: string;
    file_path: string;
    file_size?: number;
    mime_type?: string;
    checksum?: string;
    uploaded_by?: string;
    uploaded_at: string;
  }

  interface AuditLog {
    id: string;
    user_id?: string;
    username?: string;
    action: string;
    target_table?: string;
    target_id?: string;
    metadata?: string;
    created_at: string;
  }

  interface AuditLogFilters {
    username?: string;
    action?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }
}
