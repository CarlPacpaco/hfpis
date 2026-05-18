import { useState } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { APP_FULL_NAME } from '@/lib/constants';
import { Eye, EyeOff, Shield } from 'lucide-react';

interface LoginPageProps {
  hasNoUsers: boolean;
}

export function LoginPage({ hasNoUsers }: LoginPageProps) {
  const signIn = useAuthStore((s) => s.signIn);
  const bootstrapUser = useAuthStore((s) => s.bootstrapUser);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isBootstrap = hasNoUsers;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let result;
      if (isBootstrap) {
        if (!fullName.trim()) {
          setError('Full name is required for initial setup.');
          setLoading(false);
          return;
        }
        result = await bootstrapUser(username, password, fullName, 'Doctor');
      } else {
        result = await signIn(username, password);
      }

      if (!result.success) {
        setError(result.error || 'Authentication failed');
      }
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-[400px] space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto border border-primary/20">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">{APP_FULL_NAME}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {isBootstrap ? 'Create your administrator account' : 'Sign in to continue'}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isBootstrap && (
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Juan Dela Cruz"
                className="w-full h-11 px-4 rounded-lg border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                required
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="username" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isBootstrap ? 'Choose a username' : 'Enter your username'}
              className="w-full h-11 px-4 rounded-lg border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              autoFocus
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isBootstrap ? 'Create a secure password' : 'Enter your password'}
                className="w-full h-11 px-4 pr-11 rounded-lg border border-input bg-card text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              {error}
            </div>
          )}

          <button
            id="login-submit"
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {loading ? 'Please wait...' : isBootstrap ? 'Create Account & Sign In' : 'Sign In'}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-[10px] text-muted-foreground">
          Secure clinical workstation • Context-isolated
        </p>
      </div>
    </div>
  );
}
