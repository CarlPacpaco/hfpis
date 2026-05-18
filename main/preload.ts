import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  // Auth
  login: (data: { username: string; password: string; fullName?: string; role?: string; isFirstUser?: boolean }) =>
    ipcRenderer.invoke('auth:login', data),
  logout: (data: { userId: string }) =>
    ipcRenderer.invoke('auth:logout', data),
  changePassword: (data: { userId: string; currentPassword: string; newPassword: string }) =>
    ipcRenderer.invoke('auth:change-password', data),

  // Session
  saveSession: (session: unknown) => ipcRenderer.invoke('save-session', session),
  loadSession: () => ipcRenderer.invoke('load-session'),
  clearSession: () => ipcRenderer.invoke('clear-session'),
  checkHasUser: () => ipcRenderer.invoke('check-has-user'),

  // Patients
  getPatients: () => ipcRenderer.invoke('get-patients'),
  getPatientProfile: (id: string) => ipcRenderer.invoke('get-patient-profile', id),
  createPatient: (data: unknown) => ipcRenderer.invoke('create-patient', data),
  updatePatient: (data: unknown) => ipcRenderer.invoke('update-patient', data),
  archivePatient: (id: string) => ipcRenderer.invoke('archive-patient', id),
  restorePatient: (id: string) => ipcRenderer.invoke('restore-patient', id),
  permanentDeletePatient: (id: string) => ipcRenderer.invoke('permanent-delete-patient', id),
  getArchivedRecords: () => ipcRenderer.invoke('get-archived-records'),

  // Cases
  getCaseRecord: (id: string) => ipcRenderer.invoke('get-case-record', id),
  createMedicalCase: (data: unknown) => ipcRenderer.invoke('create-medical-case', data),
  updateMedicalCase: (data: unknown) => ipcRenderer.invoke('update-medical-case', data),

  // Appointments
  getAppointments: (date: string) => ipcRenderer.invoke('get-appointments', date),
  getPatientAppointments: (patientId: string) => ipcRenderer.invoke('get-patient-appointments', patientId),
  createAppointment: (data: unknown) => ipcRenderer.invoke('create-appointment', data),
  updateAppointmentStatus: (data: unknown) => ipcRenderer.invoke('update-appointment-status', data),

  // Attachments
  getAttachments: (data: { patientId: string, caseId?: string }) => ipcRenderer.invoke('get-attachments', data),
  uploadAttachment: (data: unknown) => ipcRenderer.invoke('upload-attachment', data),
  openAttachment: (attachmentId: string) => ipcRenderer.invoke('open-attachment', attachmentId),
  deleteAttachment: (data: string) => ipcRenderer.invoke('delete-attachment', data),

  // Network
  getNetworkStatus: () => ipcRenderer.invoke('get-network-status'),
  setNetworkMode: (mode: string) => ipcRenderer.invoke('set-network-mode', mode),
  connectToHub: (hubName: string) => ipcRenderer.invoke('connect-to-hub', hubName),

  // Lab Results
  getLabResults: (patientId: string) => ipcRenderer.invoke('get-lab-results', patientId),
  createLabResult: (data: unknown) => ipcRenderer.invoke('create-lab-result', data),

  // System
  getSetting: (key: string) => ipcRenderer.invoke('get-setting', key),
  setSetting: (key: string, value: string) => ipcRenderer.invoke('set-setting', { key, value }),
  getAuditLogs: (filters: unknown) => ipcRenderer.invoke('get-audit-logs', filters),

  // Backup
  backupCreate: (data: { userId: string }) => ipcRenderer.invoke('backup:create', data),
  backupRestore: (data: { userId: string; backupKey: string }) => ipcRenderer.invoke('backup:restore', data),
} as const;

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
