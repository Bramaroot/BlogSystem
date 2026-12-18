import { useEffect, useState } from "react";
import { Check, X, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  authorName,
  commentStatus,
  dateLabel,
  isDemoSession,
  request,
  sampleModerationComments,
  unwrapList,
  type CommentStatus,
  type ModeratedComment,
  type Post,
} from "@/lib/blog-api";

const labels: Record<CommentStatus, string> = {
  en_attente: "En attente",
  valide: "Validé",
  rejete: "Rejeté",
};

export function CommentModeration({ posts }: { posts: Post[] }) {
  const demo = isDemoSession();
  const [comments, setComments] = useState<ModeratedComment[]>([]);
  const [filter, setFilter] = useState<CommentStatus | "tous">("en_attente");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (demo) {
      setComments(structuredClone(sampleModerationComments));
      return;
    }
    Promise.all(
      posts.map((post) =>
        request<ModeratedComment[] | { commentaires: ModeratedComment[] }>(
          `/billets/${encodeURIComponent(String(post.id))}/commentaires`,
        ).then((data) =>
          unwrapList(data).map((c) => ({ ...c, billet_id: post.id, billet_titre: post.titre })),
        ),
      ),
    )
      .then((lists) => {
        if (active) setComments(lists.flat());
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Commentaires indisponibles.");
      });
    return () => {
      active = false;
    };
  }, [posts, demo]);
  async function moderate(comment: ModeratedComment, statut: CommentStatus) {
    setError("");
    setBusy(String(comment.id));
    try {
      if (!demo)
        await request(`/commentaires/${encodeURIComponent(String(comment.id))}`, {
          method: "PUT",
          body: JSON.stringify({ statut }),
        });
      setComments((list) => list.map((c) => (c.id === comment.id ? { ...c, statut } : c)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Modération impossible.");
    } finally {
      setBusy(null);
    }
  }
  const count = (s: CommentStatus) => comments.filter((c) => commentStatus(c) === s).length;
  const shown = comments.filter((c) => filter === "tous" || commentStatus(c) === filter);
  return (
    <section className="moderation" aria-labelledby="moderation-heading">
      <div className="moderation-head">
        <h2 id="moderation-heading">
          <MessageSquare size={20} />
          Commentaires
        </h2>
        <div className="moderation-tabs" role="tablist">
          {(["en_attente", "valide", "rejete", "tous"] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={filter === s}
              className={filter === s ? "active" : ""}
              onClick={() => setFilter(s)}
            >
              {s === "tous" ? "Tous" : labels[s]}{" "}
              <span>{s === "tous" ? comments.length : count(s)}</span>
            </button>
          ))}
        </div>
      </div>
      {demo && (
        <p className="notice" role="status">
          Mode fictif · Décisions non enregistrées.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="moderation-list">
        {shown.map((c) => {
          const s = commentStatus(c);
          return (
            <article key={c.id} className="moderation-item">
              <div className="moderation-body">
                <div className="moderation-meta">
                  <strong>{c.pseudo || authorName(c)}</strong>
                  <span>{dateLabel(c.created_at || c.date_creation)}</span>
                  <span className={`status status-${s}`}>{labels[s]}</span>
                </div>
                <p>{c.contenu}</p>
                {c.billet_titre && <small>Sur « {c.billet_titre} »</small>}
              </div>
              <div className="moderation-actions">
                <Button
                  size="sm"
                  disabled={busy === String(c.id) || s === "valide"}
                  onClick={() => moderate(c, "valide")}
                >
                  <Check />
                  Valider
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy === String(c.id) || s === "rejete"}
                  onClick={() => moderate(c, "rejete")}
                >
                  <X />
                  Rejeter
                </Button>
              </div>
            </article>
          );
        })}
        {!shown.length && <p className="empty">Aucun commentaire.</p>}
      </div>
    </section>
  );
}
