export const APP_NAME = 'HFPIS';
export const APP_FULL_NAME = 'Holy Family Patient Information System';
export const APP_VERSION = '2.0.0';

export const ROLES = ['Doctor', 'Nurse', 'Staff'] as const;
export type Role = (typeof ROLES)[number];

export const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: 'LayoutDashboard' },
  { label: 'Patients', path: '/patients', icon: 'Users' },
  { label: 'Schedule', path: '/schedule', icon: 'CalendarDays' },
  { label: 'Settings', path: '/settings', icon: 'Settings' },
] as const;

export const STATUS_COLORS = {
  Scheduled: 'bg-blue-100 text-blue-700',
  Completed: 'bg-emerald-100 text-emerald-700',
  Cancelled: 'bg-red-100 text-red-700',
  'No-show': 'bg-amber-100 text-amber-700',
} as const;
