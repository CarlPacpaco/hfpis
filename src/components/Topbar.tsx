import { useAuthStore } from '@/stores/authStore';
import { useThemeStore, THEMES } from '@/stores/themeStore';
import { LogOut, Sun, Moon, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function Topbar() {
  const operator = useAuthStore((s) => s.operator);
  const signOut = useAuthStore((s) => s.signOut);
  const currentTheme = useThemeStore((s) => s.currentTheme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  const toggleDarkMode = () => {
    if (currentTheme.type === 'light') {
      const darkTheme = THEMES.find((t) => t.type === 'dark');
      if (darkTheme) setTheme(darkTheme.id);
    } else {
      const lightTheme = THEMES.find((t) => t.type === 'light');
      if (lightTheme) setTheme(lightTheme.id);
    }
  };

  const roleColors: Record<string, string> = {
    Doctor: 'bg-blue-100 text-blue-700',
    Nurse: 'bg-emerald-100 text-emerald-700',
    Staff: 'bg-amber-100 text-amber-700',
  };

  return (
    <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6 shrink-0">
      <div />

      <div className="flex items-center gap-3">
        {/* Theme toggle */}
        <button
          id="theme-toggle"
          onClick={toggleDarkMode}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
          aria-label="Toggle theme"
        >
          {currentTheme.type === 'light' ? (
            <Moon className="w-[18px] h-[18px]" />
          ) : (
            <Sun className="w-[18px] h-[18px]" />
          )}
        </button>

        {/* User menu */}
        <div ref={menuRef} className="relative">
          <button
            id="user-menu"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-secondary transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary font-semibold text-xs">
                {operator?.full_name?.charAt(0) || '?'}
              </span>
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-sm font-medium text-foreground leading-tight">
                {operator?.full_name || 'User'}
              </p>
              <p className={`text-[10px] font-semibold inline-block px-1.5 py-0.5 rounded ${roleColors[operator?.role || ''] || 'bg-secondary text-muted-foreground'}`}>
                {operator?.role || 'Unknown'}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 bg-popover border border-border rounded-lg shadow-lg z-50 py-1">
              <button
                id="menu-signout"
                onClick={handleSignOut}
                className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
