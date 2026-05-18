import { useState, useEffect } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { Users, CalendarDays, Activity, FileText } from 'lucide-react';

interface StatCard {
  label: string;
  value: string | number;
  icon: typeof Users;
  color: string;
}

export function DashboardPage() {
  const operator = useAuthStore((s) => s.operator);
  const [stats, setStats] = useState<StatCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const patientsRes = await window.electronAPI.getPatients();
        const today = new Date().toISOString().split('T')[0];
        const appointmentsRes = await window.electronAPI.getAppointments(today);

        const patientCount = patientsRes.success ? (patientsRes.data?.length || 0) : 0;
        const appointmentCount = appointmentsRes.success ? (appointmentsRes.data?.length || 0) : 0;

        setStats([
          { label: 'Total Patients', value: patientCount, icon: Users, color: 'text-blue-500 bg-blue-50' },
          { label: "Today's Appointments", value: appointmentCount, icon: CalendarDays, color: 'text-emerald-500 bg-emerald-50' },
          { label: 'Active Cases', value: '—', icon: Activity, color: 'text-amber-500 bg-amber-50' },
          { label: 'Records Updated', value: '—', icon: FileText, color: 'text-violet-500 bg-violet-50' },
        ]);
      } catch (err) {
        console.error('Failed to load dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {getGreeting()}, {operator?.full_name?.split(' ')[0] || 'Doctor'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Here's your clinical overview for today.
        </p>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-card border border-border rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="bg-card border border-border rounded-xl p-5 flex items-start justify-between"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {stat.label}
                </p>
                <p className="text-3xl font-bold text-foreground tabular-nums">
                  {stat.value}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-sm font-semibold text-foreground mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickAction
            label="Register Patient"
            path="/patients?action=register"
            icon={<Users className="w-5 h-5" />}
          />
          <QuickAction
            label="View Schedule"
            path="/schedule"
            icon={<CalendarDays className="w-5 h-5" />}
          />
          <QuickAction
            label="Patient Index"
            path="/patients"
            icon={<FileText className="w-5 h-5" />}
          />
          <QuickAction
            label="Settings"
            path="/settings"
            icon={<Activity className="w-5 h-5" />}
          />
        </div>
      </div>
    </div>
  );
}

function QuickAction({ label, path, icon }: { label: string; path: string; icon: React.ReactNode }) {
  return (
    <a
      href={`#${path}`}
      className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:bg-secondary/50 transition-colors text-center"
    >
      <div className="text-primary">{icon}</div>
      <span className="text-xs font-medium text-foreground">{label}</span>
    </a>
  );
}
