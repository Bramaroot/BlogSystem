import { useMemo, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import {
  Home,
  MessageSquare,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Trash2,
  FileText,
  Users,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommentModeration } from "@/components/blog/comment-moderation";
import { UserManagement } from "@/components/blog/user-management";
import { authorName, dateLabel, isDemoSession, request, type Post } from "@/lib/blog-api";

export function AdminView({ posts }: { posts: Post[] }) {
  const demo = isDemoSession();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("recent");
  const [pending, setPending] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const filtered = useMemo(
    () =>
      posts
        .filter((post) =>
          `${post.titre} ${authorName(post)}`
            .toLocaleLowerCase("fr")
            .includes(query.toLocaleLowerCase("fr")),
        )
        .sort((a, b) =>
          sort === "title"
            ? a.titre.localeCompare(b.titre, "fr")
            : sort === "author"
              ? authorName(a).localeCompare(authorName(b), "fr")
              : (Date.parse(b.created_at || b.date_creation || b.date_publication || "") || 0) -
                (Date.parse(a.created_at || a.date_creation || a.date_publication || "") || 0),
        ),
    [posts, query, sort],
  );
  async function remove() {
    if (!pending || busy) return;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await request(`/billets/${encodeURIComponent(String(pending.id))}`, { method: "DELETE" });
      await router.invalidate();
      setPending(null);
      setSuccess("Billet supprimé.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setBusy(false);
    }
  }
  function scrollToSection(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }
  return (
    <main className="page admin-page">
      <aside className="admin-sidebar" aria-label="Navigation admin">
        <div className="admin-label">
          <ShieldCheck size={16} />
          Admin
        </div>
        <nav>
          <a
            href="#billets"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection("billets");
            }}
          >
            <FileText size={16} />
            Billets
          </a>
          <a
            href="#moderation-heading"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection("moderation-heading");
            }}
          >
            <MessageSquare size={16} />
            Commentaires
          </a>
          <a
            href="#utilisateurs-heading"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection("utilisateurs-heading");
            }}
          >
            <Users size={16} />
            Utilisateurs
          </a>
          <Link to="/">
            <Home size={16} />
            Accueil
          </Link>
        </nav>
      </aside>
      <div className="admin-main">
        <div className="admin-header">
          <div>
            <div className="admin-label">
              <ShieldCheck size={16} />
              Administration
            </div>
            <h1>Gestion des billets</h1>
          </div>
          <Button asChild disabled={demo}>
            <Link
              to="/nouveau-billet"
              search={{ from: "admin" }}
              aria-disabled={demo}
              onClick={(event) => {
                if (demo) event.preventDefault();
              }}
            >
              <Plus />
              Nouveau billet
            </Link>
          </Button>
        </div>
        {demo && (
          <p className="notice" role="status">
            Mode fictif · Aucune modification enregistrée.
          </p>
        )}
        <div className="admin-stats">
          <div className="stat-card">
            <span className="stat-icon">
              <FileText size={20} />
            </span>
            <div>
              <strong>{posts.length}</strong>
              <span>Billets publiés</span>
            </div>
          </div>
          <div className="stat-card">
            <span className="stat-icon">
              <Users size={20} />
            </span>
            <div>
              <strong>{new Set(posts.map(authorName)).size}</strong>
              <span>Auteurs</span>
            </div>
          </div>
        </div>
        <div className="admin-toolbar" id="billets">
          <label className="admin-search">
            <Search size={18} />
            <input
              aria-label="Rechercher un billet"
              placeholder="Rechercher un titre ou un auteur"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Trier les billets"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="recent">Plus récents</option>
            <option value="title">Titre A–Z</option>
            <option value="author">Auteur A–Z</option>
          </select>
          <Button
            variant="outline"
            size="icon"
            aria-label="Actualiser"
            title="Actualiser"
            onClick={() => void router.invalidate()}
          >
            <RefreshCw />
          </Button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {success && (
          <p className="comment-success" role="status">
            {success}
          </p>
        )}
        {pending && (
          <div className="admin-confirm" role="alert">
            <div>
              <strong>Supprimer ce billet ?</strong>
              <p>{pending.titre}</p>
            </div>
            <div className="actions">
              <Button variant="outline" disabled={busy} onClick={() => setPending(null)}>
                Annuler
              </Button>
              <Button variant="destructive" disabled={busy} onClick={remove}>
                <Trash2 />
                {busy ? "Suppression…" : "Confirmer la suppression"}
              </Button>
            </div>
          </div>
        )}
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="admin-col-num">#</th>
                <th>Billet</th>
                <th>Auteur</th>
                <th>Date</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((post, index) => (
                <tr key={post.id}>
                  <td className="admin-col-num">{index + 1}</td>
                  <td className="admin-col-title">
                    <Link
                      to="/billets/$id"
                      params={{ id: String(post.id) }}
                      search={{ from: "admin" }}
                    >
                      {post.titre}
                    </Link>
                  </td>
                  <td>{authorName(post)}</td>
                  <td className="admin-col-date">
                    {dateLabel(post.created_at || post.date_creation || post.date_publication)}
                  </td>
                  <td>
                    <div className="admin-row-actions">
                      <Button asChild variant="ghost" size="icon" title="Voir le billet">
                        <Link
                          to="/billets/$id"
                          params={{ id: String(post.id) }}
                          search={{ from: "admin" }}
                          aria-label={`Voir ${post.titre}`}
                        >
                          <Eye />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        disabled={demo}
                        title="Modifier le billet"
                      >
                        <Link
                          to="/modifier-billet/$id"
                          params={{ id: String(post.id) }}
                          search={{ from: "admin" }}
                          aria-label={`Modifier ${post.titre}`}
                          aria-disabled={demo}
                          onClick={(event) => {
                            if (demo) event.preventDefault();
                          }}
                        >
                          <Pencil />
                        </Link>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Supprimer le billet"
                        aria-label={`Supprimer ${post.titre}`}
                        disabled={busy || demo}
                        onClick={() => {
                          setPending(post);
                          setError("");
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <p className="empty">{posts.length ? "Aucun résultat." : "Aucun billet."}</p>
          )}
        </div>
        <p className="count admin-result">
          {filtered.length} / {posts.length} billets
        </p>
        <CommentModeration posts={posts} />
        <UserManagement />
      </div>
    </main>
  );
}
