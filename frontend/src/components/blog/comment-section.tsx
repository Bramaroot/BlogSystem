import { useEffect, useState, type FormEvent } from "react";
import { MessageCircle, Send, Check, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  authorName,
  commentPayload,
  dateLabel,
  request,
  unwrapList,
  type BlogUser,
  type Comment,
} from "@/lib/blog-api";

export function CommentSection({
  id,
  sample,
  user,
}: {
  id: string;
  sample: boolean;
  user: BlogUser | null;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [pseudo, setPseudo] = useState(user?.identifiant || "");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  useEffect(() => {
    if (user) setPseudo(user.identifiant);
  }, [user]);
  useEffect(() => {
    let active = true;
    setComments([]);
    setError("");
    setSuccess(false);
    setContent("");
    if (!sample)
      request<Comment[] | { commentaires: Comment[] }>(
        `/billets/${encodeURIComponent(id)}/commentaires`,
      )
        .then((data) => {
          if (active) setComments(unwrapList(data));
        })
        .catch((err) => {
          if (active) setError(err.message);
        });
    return () => {
      active = false;
    };
  }, [id, sample]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess(false);
    try {
      const payload = commentPayload(pseudo, content);
      setBusy(true);
      if (sample) {
        setComments((previous) => [
          ...previous,
          { id: crypto.randomUUID(), ...payload, created_at: new Date().toISOString() },
        ]);
      } else {
        await request(`/billets/${encodeURIComponent(id)}/commentaires`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const data = await request<Comment[] | { commentaires: Comment[] }>(
          `/billets/${encodeURIComponent(id)}/commentaires`,
        );
        setComments(unwrapList(data));
      }
      setContent("");
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Commentaire non enregistré.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="comments" aria-labelledby="comments-heading">
      <div className="comments-heading">
        <div>
          <h2 id="comments-heading">
            Commentaires <span className="comment-count">{comments.length}</span>
          </h2>
        </div>
      </div>
      <div className="comments-layout">
        <div className="comment-list" aria-live="polite">
          {comments.length ? (
            comments.map((comment) => (
              <article className="comment" key={comment.id}>
                <div className="comment-meta">
                  <span className="avatar">
                    {(comment.pseudo || authorName(comment)).slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <strong>{comment.pseudo || authorName(comment)}</strong>
                    <time>{dateLabel(comment.created_at || comment.date_creation)}</time>
                  </div>
                </div>
                <p>{comment.contenu}</p>
              </article>
            ))
          ) : (
            <div className="comments-empty">
              <MessageCircle size={28} />
              <p>Aucun commentaire.</p>
            </div>
          )}
        </div>
        <form className="comment-form" onSubmit={submit}>
          <h3>Laisser un commentaire</h3>
          <div className="field">
            <label htmlFor="comment-pseudo">
              <UserRound size={14} />
              Votre pseudo
            </label>
            <input
              id="comment-pseudo"
              name="pseudo"
              value={pseudo}
              onChange={(event) => setPseudo(event.target.value)}
              placeholder="Comment vous appeler ?"
              autoComplete="nickname"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="comment-content">Votre commentaire</label>
            <textarea
              id="comment-content"
              name="contenu"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="À vous la parole…"
              rows={4}
              required
            />
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="comment-success" role="status">
              <Check size={16} />
              {sample
                ? "Commentaire ajouté à cet aperçu."
                : "Votre commentaire a été envoyé et est en attente de validation."}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full">
            <Send />
            {busy ? "Publication…" : sample ? "Ajouter à l’aperçu" : "Publier le commentaire"}
          </Button>
          {sample && <p className="comment-note">Aperçu temporaire · Non enregistré.</p>}
        </form>
      </div>
    </section>
  );
}
