import { registerAuthHandlers } from './auth';
import { registerPatientHandlers } from './patients';
import { registerSettingsHandlers } from './settings';
import { registerUserHandlers } from './users';
import { registerAppointmentHandlers } from './appointments';
import { registerCaseHandlers } from './cases';
import { registerAttachmentHandlers } from './attachments';
import { registerAuditHandlers } from './audit';
import { registerBackupHandlers } from './backup';
import { registerNetworkHandlers } from './network';

export function registerAllHandlers() {
  registerAuthHandlers();
  registerPatientHandlers();
  registerUserHandlers();
  registerAppointmentHandlers();
  registerCaseHandlers();
  registerAttachmentHandlers();
  registerAuditHandlers();
  registerBackupHandlers();
  registerNetworkHandlers();
  registerSettingsHandlers();
}
