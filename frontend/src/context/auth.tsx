import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, ApiError } from "../services/api";
import type { User } from "../types";
interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function refresh() {
    setLoading(true);
    setError("");
    try {
      setUser((await api<{ user: User }>("/auth/me")).user);
    } catch (error) {
      setUser(null);
      if (!(error instanceof ApiError && error.status === 401))
        setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  async function signIn(email: string, password: string) {
    const { user } = await api<{ user: User }>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    setUser(user);
    setError("");
    return user;
  }
  async function register(name: string, email: string, password: string) {
    const { user } = await api<{ user: User }>("/auth/register", {
      method: "POST",
      body: { name, email, password },
    });
    setUser(user);
    setError("");
    return user;
  }
  async function logout() {
    await api("/auth/logout", { method: "POST", body: {} });
    setUser(null);
  }
  return (
    <AuthContext.Provider
      value={{ user, loading, error, refresh, signIn, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider required");
  return value;
}
