import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { login as loginApi, logout as logoutApi } from '@/api/public/auth';
import { refreshAccessToken, setAccessToken } from '@/api/axios';
import type { AuthUser } from '@/types/user';
import type { Role } from '@/utils/constants';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  mustResetPassword: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refetchUser: () => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => void;
  getDefaultRoute: (role: Role) => string;
}

export const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  mustResetPassword: false,
  login: async () => { throw new Error('AuthContext not initialized'); },
  logout: async () => {},
  refetchUser: async () => {},
  updateUser: () => {},
  getDefaultRoute: () => '/',
});

export const getDefaultRouteForRole = (role: Role): string => {
  switch (role) {
    case 'super_admin':
    case 'admin':
      return '/school/dashboard';
    case 'accountant':
      return '/school/fees';
    case 'trainer':
      return '/teacher/dashboard';
    case 'trainee':
      return '/trainee/dashboard';
    case 'career_applicant':
      return '/career/dashboard';
    default:
      return '/';
  }
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const tryRestoreSession = useCallback(async () => {
    try {
      const { token, user: restoredUser } = await refreshAccessToken();

      if (token && restoredUser) {
        setUser(restoredUser);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void tryRestoreSession();
  }, [tryRestoreSession]);

  useEffect(() => {
    const onLogout = () => {
      setUser(null);
      setAccessToken(null);
    };
    window.addEventListener('auth:logout', onLogout);
    return () => window.removeEventListener('auth:logout', onLogout);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginApi(email, password);
    setAccessToken(res.accessToken);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const refetchUser = useCallback(async () => {
    await tryRestoreSession();
  }, [tryRestoreSession]);

  const updateUser = useCallback((updates: Partial<AuthUser>) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : null));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      mustResetPassword: Boolean(user?.mustResetPassword),
      login,
      logout,
      refetchUser,
      updateUser,
      getDefaultRoute: getDefaultRouteForRole,
    }),
    [user, isLoading, login, logout, refetchUser, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);

export default AuthProvider;