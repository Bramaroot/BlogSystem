import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { BookOpen, Plus, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "./session";
import { isAdmin } from "@/lib/blog-api";
export function Navbar() {
  const { user, signOut } = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const inAdmin = pathname.startsWith("/admin");
  return (
    <header className="navbar">
      <div className="nav-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <BookOpen size={21} />
          </span>
          Mon Blog
        </Link>
        <nav className="nav-links" aria-label="Navigation principale">
          <Link to="/" activeOptions={{ exact: true }}>
            Accueil
          </Link>
          {user ? (
            <>
              {isAdmin(user) && <Link to="/admin">Administration</Link>}
              <span>{user.identifiant}</span>
              <Button asChild>
                <Link to="/nouveau-billet" search={inAdmin ? { from: "admin" } : {}}>
                  <Plus />
                  Nouveau billet
                </Link>
              </Button>
              <Button
                variant="ghost"
                aria-label="Déconnexion"
                title="Déconnexion"
                onClick={() => {
                  signOut();
                  void navigate({ to: "/login", replace: true });
                }}
              >
                <LogOut />
                <span className="hidden sm:inline">Déconnexion</span>
              </Button>
            </>
          ) : (
            <Button asChild>
              <Link to="/login">Connexion</Link>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
