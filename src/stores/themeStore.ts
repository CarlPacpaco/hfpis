import { create } from 'zustand';

export interface ThemeDefinition {
  id: string;
  name: string;
  type: 'light' | 'dark';
  colors: Record<string, string>;
}

export const THEMES: ThemeDefinition[] = [
  {
    id: 'clinical-default',
    name: 'Clinical Precision',
    type: 'light',
    colors: {
      '--background': '#f8fafc',
      '--foreground': '#0f172a',
      '--card': '#ffffff',
      '--card-foreground': '#0f172a',
      '--popover': '#ffffff',
      '--popover-foreground': '#0f172a',
      '--primary': '#2563eb',
      '--primary-foreground': '#ffffff',
      '--secondary': '#f1f5f9',
      '--secondary-foreground': '#475569',
      '--muted': '#f8fafc',
      '--muted-foreground': '#64748b',
      '--accent': '#eff6ff',
      '--accent-foreground': '#1e40af',
      '--destructive': '#ef4444',
      '--destructive-foreground': '#ffffff',
      '--success': '#10b981',
      '--success-foreground': '#ffffff',
      '--warning': '#f59e0b',
      '--warning-foreground': '#ffffff',
      '--border': '#e2e8f0',
      '--input': '#e2e8f0',
      '--ring': '#2563eb',
      '--sidebar': '#ffffff',
      '--sidebar-foreground': '#0f172a',
      '--sidebar-primary': '#2563eb',
      '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-accent': '#eff6ff',
      '--sidebar-accent-foreground': '#1e40af',
      '--sidebar-border': '#e2e8f0',
      '--sidebar-ring': '#2563eb',
    },
  },
  {
    id: 'midnight-surgeon',
    name: 'Midnight Surgeon',
    type: 'dark',
    colors: {
      '--background': '#020617',
      '--foreground': '#f1f5f9',
      '--card': '#0f172a',
      '--card-foreground': '#f1f5f9',
      '--popover': '#0f172a',
      '--popover-foreground': '#f1f5f9',
      '--primary': '#3b82f6',
      '--primary-foreground': '#ffffff',
      '--secondary': '#1e293b',
      '--secondary-foreground': '#94a3b8',
      '--muted': '#1e293b',
      '--muted-foreground': '#64748b',
      '--accent': '#1d4ed8',
      '--accent-foreground': '#ffffff',
      '--destructive': '#f43f5e',
      '--destructive-foreground': '#ffffff',
      '--success': '#34d399',
      '--success-foreground': '#020617',
      '--warning': '#fbbf24',
      '--warning-foreground': '#020617',
      '--border': '#1e293b',
      '--input': '#1e293b',
      '--ring': '#3b82f6',
      '--sidebar': '#020617',
      '--sidebar-foreground': '#f1f5f9',
      '--sidebar-primary': '#3b82f6',
      '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-accent': '#1e293b',
      '--sidebar-accent-foreground': '#ffffff',
      '--sidebar-border': '#1e293b',
      '--sidebar-ring': '#3b82f6',
    },
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    type: 'dark',
    colors: {
      '--background': '#000000',
      '--foreground': '#fafaf9',
      '--card': '#1c1917',
      '--card-foreground': '#fafaf9',
      '--popover': '#1c1917',
      '--popover-foreground': '#fafaf9',
      '--primary': '#d4af37',
      '--primary-foreground': '#000000',
      '--secondary': '#292524',
      '--secondary-foreground': '#d6d3d1',
      '--muted': '#1c1917',
      '--muted-foreground': '#a8a29e',
      '--accent': '#eab308',
      '--accent-foreground': '#000000',
      '--destructive': '#ef4444',
      '--destructive-foreground': '#ffffff',
      '--success': '#10b981',
      '--success-foreground': '#ffffff',
      '--warning': '#f59e0b',
      '--warning-foreground': '#000000',
      '--border': '#292524',
      '--input': '#292524',
      '--ring': '#d4af37',
      '--sidebar': '#000000',
      '--sidebar-foreground': '#fafaf9',
      '--sidebar-primary': '#d4af37',
      '--sidebar-primary-foreground': '#000000',
      '--sidebar-accent': '#292524',
      '--sidebar-accent-foreground': '#eab308',
      '--sidebar-border': '#292524',
      '--sidebar-ring': '#d4af37',
    },
  },
  {
    id: 'monochrome-lab',
    name: 'Monochrome Lab',
    type: 'light',
    colors: {
      '--background': '#ffffff',
      '--foreground': '#000000',
      '--card': '#ffffff',
      '--card-foreground': '#000000',
      '--popover': '#ffffff',
      '--popover-foreground': '#000000',
      '--primary': '#000000',
      '--primary-foreground': '#ffffff',
      '--secondary': '#f3f4f6',
      '--secondary-foreground': '#000000',
      '--muted': '#f9fafb',
      '--muted-foreground': '#6b7280',
      '--accent': '#000000',
      '--accent-foreground': '#ffffff',
      '--destructive': '#000000',
      '--destructive-foreground': '#ffffff',
      '--success': '#000000',
      '--success-foreground': '#ffffff',
      '--warning': '#000000',
      '--warning-foreground': '#ffffff',
      '--border': '#000000',
      '--input': '#000000',
      '--ring': '#000000',
      '--sidebar': '#ffffff',
      '--sidebar-foreground': '#000000',
      '--sidebar-primary': '#000000',
      '--sidebar-primary-foreground': '#ffffff',
      '--sidebar-accent': '#f3f4f6',
      '--sidebar-accent-foreground': '#000000',
      '--sidebar-border': '#000000',
      '--sidebar-ring': '#000000',
    },
  },
];

interface ThemeState {
  currentTheme: ThemeDefinition;
  borderRadius: number;

  initialize: () => Promise<void>;
  setTheme: (themeId: string) => Promise<void>;
  setBorderRadius: (radius: number) => Promise<void>;
}

function applyTheme(theme: ThemeDefinition) {
  const root = document.documentElement;
  for (const [key, value] of Object.entries(theme.colors)) {
    root.style.setProperty(key, value);
  }
}

function applyRadius(radius: number) {
  document.documentElement.style.setProperty('--radius', `${radius}rem`);
}

export const useThemeStore = create<ThemeState>((set) => ({
  currentTheme: THEMES[0],
  borderRadius: 0.5,

  initialize: async () => {
    try {
      const themeId = await window.electronAPI.getSetting('active_theme');
      const radius = await window.electronAPI.getSetting('border_radius');

      const theme = themeId ? THEMES.find((t) => t.id === themeId) || THEMES[0] : THEMES[0];
      const r = radius ? parseFloat(radius) : 0.5;

      applyTheme(theme);
      applyRadius(r);
      set({ currentTheme: theme, borderRadius: r });
    } catch (err) {
      console.error('Failed to initialize theme:', err);
      applyTheme(THEMES[0]);
    }
  },

  setTheme: async (themeId) => {
    const theme = THEMES.find((t) => t.id === themeId);
    if (!theme) return;
    applyTheme(theme);
    set({ currentTheme: theme });
    await window.electronAPI.setSetting('active_theme', themeId);
  },

  setBorderRadius: async (radius) => {
    applyRadius(radius);
    set({ borderRadius: radius });
    await window.electronAPI.setSetting('border_radius', radius.toString());
  },
}));
