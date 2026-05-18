import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppShell } from '@/components/AppShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PatientIndexPage } from '@/features/patients/PatientIndexPage';
import { PatientProfilePage } from '@/features/patients/PatientProfilePage';
import { RegistrationPage } from '@/features/patients/RegistrationPage';
import { EditPatientPage } from '@/features/patients/EditPatientPage';
import { ClinicalEntryPage } from '@/features/cases/ClinicalEntryPage';
import { CaseDetailPage } from '@/features/cases/CaseDetailPage';
import { SchedulerPage } from '@/features/schedule/SchedulerPage';
import { AuditLogsPage } from '@/features/settings/AuditLogsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

export default function App() {
  const loading = useAuthStore((s) => s.loading);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const initialize = useAuthStore((s) => s.initialize);
  const initializeTheme = useThemeStore((s) => s.initialize);

  const [hasUser, setHasUser] = useState<boolean | null>(null);

  useEffect(() => {
    const init = async () => {
      await initializeTheme();
      await initialize();
      try {
        const exists = await window.electronAPI.checkHasUser();
        setHasUser(exists);
      } catch {
        setHasUser(false);
      }
    };
    init();
  }, [initialize, initializeTheme]);

  if (loading || hasUser === null) {
    return (
      <div className="h-screen w-screen bg-background flex flex-col items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin mb-4" />
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
          Initializing...
        </p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <HashRouter>
        <Routes>
          {/* Public */}
          <Route
            path="/login"
            element={
              !isAuthenticated ? (
                <LoginPage hasNoUsers={hasUser === false} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />

          {/* Protected — wrapped in AppShell */}
          <Route
            element={isAuthenticated ? <AppShell /> : <Navigate to="/login" replace />}
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/patients" element={<PatientIndexPage />} />
            <Route path="/patient/:id" element={<PatientProfilePage />} />
            <Route path="/patient/:id/edit" element={<EditPatientPage />} />
            <Route path="/register" element={<RegistrationPage />} />
            <Route path="/patient/:id/new-case" element={<ClinicalEntryPage />} />
            <Route path="/patient/:id/case/:caseId" element={<CaseDetailPage />} />
            <Route path="/patient/:id/case/:caseId/edit" element={<ClinicalEntryPage />} />
            <Route path="/schedule" element={<SchedulerPage />} />
            <Route path="/settings/audit-logs" element={<AuditLogsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ErrorBoundary>
  );
}
