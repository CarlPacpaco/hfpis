import { create } from 'zustand';

interface AuthState {
  operator: SystemOperator | null;
  loading: boolean;
  isAuthenticated: boolean;

  initialize: () => Promise<void>;
  signIn: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  bootstrapUser: (username: string, password: string, fullName: string, role: string) => Promise<{ success: boolean; error?: string }>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  operator: null,
  loading: true,
  isAuthenticated: false,

  initialize: async () => {
    try {
      const result = await window.electronAPI.loadSession();
      if (result?.user) {
        set({ operator: result.user, isAuthenticated: true, loading: false });
      } else {
        set({ loading: false });
      }
    } catch (err) {
      console.error('Auth initialization failed:', err);
      set({ loading: false });
    }
  },

  signIn: async (username, password) => {
    try {
      const result = await window.electronAPI.login({ username, password });
      if (result.success && result.user) {
        const user = result.user as unknown as SystemOperator;
        set({ operator: user, isAuthenticated: true });
        await window.electronAPI.saveSession(user);
        return { success: true };
      }
      return { success: false, error: result.error };
    } catch (err: any) {
      return { success: false, error: err.message || 'Authentication failed' };
    }
  },

  signOut: async () => {
    const { operator } = get();
    try {
      if (operator) {
        await window.electronAPI.logout({ userId: operator.id });
      }
      await window.electronAPI.clearSession();
    } catch (err) {
      console.error('Signout error:', err);
    }
    set({ operator: null, isAuthenticated: false });
  },

  changePassword: async (currentPassword, newPassword) => {
    const { operator } = get();
    if (!operator) return { success: false, error: 'Not authenticated' };
    try {
      return await window.electronAPI.changePassword({
        userId: operator.id,
        currentPassword,
        newPassword,
      });
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },

  bootstrapUser: async (username, password, fullName, role) => {
    try {
      const result = await window.electronAPI.login({
        username,
        password,
        fullName,
        role,
        isFirstUser: true,
      });
      if (result.success && result.user) {
        const user = result.user as unknown as SystemOperator;
        set({ operator: user, isAuthenticated: true });
        await window.electronAPI.saveSession(user);
        return { success: true };
      }
      return { success: false, error: result.error };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  },
}));
