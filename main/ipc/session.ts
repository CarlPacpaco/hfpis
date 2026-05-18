export interface SystemOperator {
  id: string;
  username: string;
  full_name: string;
  role: 'Admin' | 'Doctor' | 'Nurse' | 'Staff';
}

let activeSession: SystemOperator | null = null;

export function setSession(session: SystemOperator | null) {
  activeSession = session;
}

export function getSession() {
  return activeSession;
}
