export interface PatientModel {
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

export interface MedicalCaseModel {
  id: string;
  patient_id: string;
  chief_complaint: string;
  diagnosis?: string;
  icd10_code?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  attachments?: AttachmentModel[];
  vitals?: VitalsModel;
}

export interface VitalsModel {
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

export interface LabResultModel {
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

export interface AppointmentModel {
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

export interface AttachmentModel {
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

export interface AuditLogModel {
  id: string;
  user_id?: string;
  username?: string;
  action: string;
  target_table?: string;
  target_id?: string;
  metadata?: string;
  created_at: string;
}
