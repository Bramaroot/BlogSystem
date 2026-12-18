import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { verifyCurrentUser, type BlogUser } from "@/lib/blog-api";
interface Session {
  user: BlogUser | null;
  ready: boolean;
  signIn: (token: string, user: BlogUser) => void;
  signOut: () => void;
}
const SessionContext = createContext<Session | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<BlogUser | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    if (!localStorage.getItem("blog_token")) {
      setReady(true);
      return;
    }
    verifyCurrentUser()
      .then((value) => {
        if (active) setUser(value);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  function signIn(token: string, value: BlogUser) {
    localStorage.setItem("blog_token", token);
    localStorage.setItem("blog_user", JSON.stringify(value));
    setUser(value);
  }
  function signOut() {
    localStorage.removeItem("blog_token");
    localStorage.removeItem("blog_user");
    setUser(null);
  }
  return (
    <SessionContext.Provider value={{ user, ready, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}
export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("SessionProvider manquant");
  return session;
}
