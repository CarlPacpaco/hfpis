import { useThemeStore, THEMES } from '@/stores/themeStore';
import { Check } from 'lucide-react';
import { BackupManager } from './BackupManager';
import { NetworkManager } from './NetworkManager';

export function SettingsPage() {
  const currentTheme = useThemeStore((s) => s.currentTheme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const borderRadius = useThemeStore((s) => s.borderRadius);
  const setBorderRadius = useThemeStore((s) => s.setBorderRadius);

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Customize your workspace</p>
      </div>

      {/* Theme Selection */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">Theme</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => setTheme(theme.id)}
              className={`relative p-4 rounded-xl border-2 transition-colors ${
                currentTheme.id === theme.id
                  ? 'border-primary'
                  : 'border-border hover:border-primary/30'
              }`}
            >
              {currentTheme.id === theme.id && (
                <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
              <div className="flex gap-1.5 mb-3">
                <div
                  className="w-6 h-6 rounded-md border"
                  style={{ backgroundColor: theme.colors['--background'], borderColor: theme.colors['--border'] }}
                />
                <div
                  className="w-6 h-6 rounded-md"
                  style={{ backgroundColor: theme.colors['--primary'] }}
                />
                <div
                  className="w-6 h-6 rounded-md"
                  style={{ backgroundColor: theme.colors['--card'] }}
                />
              </div>
              <p className="text-xs font-medium text-foreground text-left">{theme.name}</p>
              <p className="text-[10px] text-muted-foreground text-left capitalize">{theme.type}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Border Radius */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Border Radius
        </h2>
        <div className="flex items-center gap-4 max-w-xs">
          <input
            type="range"
            min="0"
            max="1"
            step="0.125"
            value={borderRadius}
            onChange={(e) => setBorderRadius(parseFloat(e.target.value))}
            className="flex-1"
          />
          <span className="text-sm font-mono text-muted-foreground w-16 text-right">
            {borderRadius}rem
          </span>
        </div>
        <div
          className="w-24 h-12 bg-primary rounded-lg"
          style={{ borderRadius: `${borderRadius}rem` }}
        />
      </section>

      {/* Backup and Recovery */}
      <section className="space-y-4 pt-6 border-t mt-8">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Data Management & Disaster Recovery
        </h2>
        <BackupManager />
      </section>

      {/* Network Topology */}
      <section className="space-y-4 pt-6 border-t mt-8 pb-12">
        <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Network Topology
        </h2>
        <NetworkManager />
      </section>
    </div>
  );
}
