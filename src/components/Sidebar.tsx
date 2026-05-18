import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { NAV_ITEMS, APP_NAME, APP_VERSION } from '@/lib/constants';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Settings,
  type LucideIcon,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  CalendarDays,
  Settings,
};

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <aside className="w-[240px] h-screen bg-sidebar border-r border-sidebar-border flex flex-col shrink-0">
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center">
          <span className="text-sidebar-primary-foreground font-bold text-sm">H</span>
        </div>
        <div className="flex flex-col">
          <span className="text-sidebar-foreground font-bold text-sm tracking-tight">{APP_NAME}</span>
          <span className="text-[10px] text-muted-foreground tracking-wide">v{APP_VERSION}</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = iconMap[item.icon];
          const isActive =
            item.path === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.path);

          return (
            <button
              key={item.path}
              id={`nav-${item.label.toLowerCase()}`}
              onClick={() => navigate(item.path)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
              )}
            >
              {Icon && <Icon className="w-[18px] h-[18px] shrink-0" />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-sidebar-border">
        <p className="text-[10px] text-muted-foreground text-center">
          Holy Family Patient
          <br />
          Information System
        </p>
      </div>
    </aside>
  );
}
