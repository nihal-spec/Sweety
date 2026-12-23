import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, getStoredToken, TOKEN_STORAGE_KEY } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (input: { email: string; password: string }) => Promise<User>;
  register: (input: { name: string; email: string; password: string }) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function storeToken(token: string) {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Storage can be unavailable in private browsing. The session still works in memory.
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const validatedTokenRef = useRef<string | null>(null);

  const clearSession = useCallback(() => {
    validatedTokenRef.current = null;
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
    setToken(null);
    setUser(null);
    setIsLoading(false);
    queryClient.clear();
  }, [queryClient]);

  // Restore the session on first load by checking the token against /auth/me.
  useEffect(() => {
    if (!token) {
      validatedTokenRef.current = null;
      setUser(null);
      setIsLoading(false);
      return;
    }

    if (validatedTokenRef.current === token) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    api.auth
      .me()
      .then(({ user: nextUser }) => {
        if (cancelled) return;
        validatedTokenRef.current = token;
        setUser(nextUser);
      })
      .catch(() => {
        if (!cancelled) clearSession();
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, clearSession]);

  // Any authenticated request that returns 401 ends the local session.
  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener("sweety:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("sweety:unauthorized", handleUnauthorized);
  }, [clearSession]);

  const persistSession = useCallback(
    (nextToken: string, nextUser: User) => {
      queryClient.clear();
      validatedTokenRef.current = nextToken;
      storeToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setIsLoading(false);
    },
    [queryClient],
  );

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      const result = await api.auth.login(input);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const result = await api.auth.register(input);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, isLoading, login, register, logout: clearSession }),
    [user, token, isLoading, login, register, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
