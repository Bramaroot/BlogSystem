import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  ImagePlus,
  Info,
  LoaderCircle,
  Plus,
  Save,
  Trash2,
  Pencil,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  request,
  uploadImage,
  demoLogin,
  isDemoSession,
  samplePosts,
  unwrapList,
  authorName,
  canManage,
  dateLabel,
  isAdmin,
  type Post,
  type BlogUser,
} from "@/lib/blog-api";
import { useSession } from "./session";
import { CommentSection } from "./comment-section";

function ApiNotice() {
  return (
    <div className="notice" role="status">
      <Info size={17} />
      <span>
        {isDemoSession()
          ? "Mode fictif · Billets d’exemple."
          : "API indisponible · Billets d’exemple."}
      </span>
    </div>
  );
}
function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <p className="error" role="alert">
      {message}
    </p>
  ) : null;
}
function Author({ name }: { name: string }) {
  return (
    <span className="author">
      <span className="avatar">{name.slice(0, 1).toUpperCase()}</span>
      {name}
    </span>
  );
}

export function HomeView() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const { user } = useSession();
  useEffect(() => {
    let active = true;
    request<Post[] | { billets: Post[] }>("/billets")
      .then((data) => {
        if (active) {
          setPosts(unwrapList(data));
          setDemo(isDemoSession());
        }
      })
      .catch(() => {
        if (active) {
          setDemo(true);
          setPosts(samplePosts);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <main className="page">
      <div className="page-heading">
        <h1>Mon Blog</h1>
      </div>
      <div className="section-heading">
        <h2>Les derniers billets</h2>
        <span className="count">
          {!loading && `${posts.length} billet${posts.length > 1 ? "s" : ""}`}
        </span>
        {user && (
          <Button asChild size="sm">
            <Link to="/nouveau-billet">
              <Plus />
              Nouveau billet
            </Link>
          </Button>
        )}
      </div>
      {demo && <ApiNotice />}
      {loading ? (
        <p className="empty">Chargement des billets…</p>
      ) : !posts.length ? (
        <p className="empty">Aucun billet pour le moment.</p>
      ) : (
        <div className="post-grid">
          {posts.map((post) => (
            <Link
              key={post.id}
              to="/billets/$id"
              params={{ id: String(post.id) }}
              className="post-card"
            >
              <div className="post-top">
                <span className="post-label">
                  <FileText size={14} />
                  Billet
                </span>
                <time>
                  {dateLabel(post.created_at || post.date_creation || post.date_publication)}
                </time>
              </div>
              <h3>{post.titre}</h3>
              {post.media_url && (
                <img src={post.media_url} alt={post.titre} className="post-cover" />
              )}
              <p className="excerpt">
                {post.contenu.slice(0, 160)}
                {post.contenu.length > 160 ? "…" : ""}
              </p>
              <div className="card-bottom">
                <Author name={authorName(post)} />
                <span className="read-link">
                  Lire le billet
                  <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

export function AuthView() {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const identifiant = String(form.get("identifiant") || "").trim();
    const mot_de_passe = String(form.get("mot_de_passe") || "");
    try {
      if (isDemoSession()) localStorage.removeItem("blog_token");
      const data = await request<{ token?: string; user?: BlogUser; utilisateur?: BlogUser }>(
        "/auth/login",
        { method: "POST", body: JSON.stringify({ identifiant, mot_de_passe }) },
      );
      const user = data.user || data.utilisateur;
      if (!data.token || !user)
        throw new Error(
          "La réponse de connexion doit contenir un token et un utilisateur (user ou utilisateur).",
        );
      signIn(data.token, user);
      await navigate({ to: isAdmin(user) ? "/admin" : "/" });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Une erreur est survenue.";
      const fictive = message.startsWith("Votre API est inaccessible")
        ? demoLogin(identifiant, mot_de_passe)
        : null;
      if (fictive) {
        signIn(fictive.token, fictive.user);
        await navigate({ to: "/admin" });
        return;
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page">
      <div className="form-page">
        <Link to="/" className="back">
          <ArrowLeft size={15} />
          Retour à l’accueil
        </Link>
        <h1>Connexion</h1>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="identifiant">Identifiant</label>
            <input
              id="identifiant"
              name="identifiant"
              placeholder="Votre identifiant"
              required
              autoComplete="username"
            />
          </div>
          <div className="field">
            <label htmlFor="mot_de_passe">Mot de passe</label>
            <input
              id="mot_de_passe"
              name="mot_de_passe"
              type="password"
              placeholder="Votre mot de passe"
              required
              autoComplete="current-password"
            />
          </div>
          <ErrorMessage message={error} />
          <Button type="submit" disabled={busy} className="w-full" size="lg">
            {busy && <LoaderCircle />}Se connecter
            <ArrowRight />
          </Button>
        </form>
      </div>
    </main>
  );
}

export function DetailView({ id, from }: { id: string; from?: "admin" }) {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { user } = useSession();
  const navigate = useNavigate();
  const sample = id.startsWith("apercu-");
  const backTo = from === "admin" ? "/admin" : "/";
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    if (sample) {
      setPost(samplePosts.find((p) => String(p.id) === id) || null);
      setLoading(false);
      return;
    }
    request<Post | { billet: Post }>(`/billets/${encodeURIComponent(id)}`)
      .then((data) => {
        if (active) setPost("billet" in data ? data.billet : data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, sample]);
  async function remove() {
    setBusy(true);
    setError("");
    try {
      await request(`/billets/${encodeURIComponent(id)}`, { method: "DELETE" });
      await navigate({ to: backTo });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page">
      <div className="article article-detail">
        <Link to={backTo} className="back">
          <ArrowLeft size={15} />
          {from === "admin" ? "Retour à l’administration" : "Tous les billets"}
        </Link>
        {sample && <ApiNotice />}
        <ErrorMessage message={error} />
        {loading ? (
          <p>Chargement du billet…</p>
        ) : post ? (
          <>
            <h1>{post.titre}</h1>
            <div className="article-meta">
              <Author name={authorName(post)} />
              <time>
                {dateLabel(post.created_at || post.date_creation || post.date_publication)}
              </time>
            </div>
            {!sample && canManage(post, user) && (
              <div className="actions">
                <Button asChild variant="outline">
                  <Link
                    to="/modifier-billet/$id"
                    params={{ id }}
                    search={from === "admin" ? { from: "admin" } : {}}
                  >
                    <Pencil />
                    Modifier
                  </Link>
                </Button>
                <Button variant="destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 />
                  Supprimer
                </Button>
              </div>
            )}
            {confirmDelete && (
              <div className="notice" role="alert">
                <span>Supprimer définitivement ce billet ?</span>
                <Button variant="destructive" disabled={busy} onClick={remove}>
                  Supprimer
                </Button>
                <Button variant="outline" onClick={() => setConfirmDelete(false)}>
                  Annuler
                </Button>
              </div>
            )}
            {post.media_url && (
              <img src={post.media_url} alt={post.titre} className="article-cover" />
            )}
            <div className="article-content">
              {post.contenu.split(/\n\n+/).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
            <CommentSection id={id} sample={sample} user={user} />
          </>
        ) : (
          !error && <p className="empty">Billet introuvable.</p>
        )}
      </div>
    </main>
  );
}

export function EditorView({ id, from }: { id?: string; from?: "admin" }) {
  const { user, ready } = useSession();
  const navigate = useNavigate();
  const backTo = from === "admin" ? "/admin" : "/";
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [allowed, setAllowed] = useState(!id);
  useEffect(() => {
    if (!id || !user) return;
    let active = true;
    request<Post | { billet: Post }>(`/billets/${encodeURIComponent(id)}`)
      .then((data) => {
        if (!active) return;
        const post = "billet" in data ? data.billet : data;
        setAllowed(canManage(post, user));
        setTitle(post.titre);
        setContent(post.contenu);
        setMediaUrl(post.media_url || "");
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user]);
  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const url = await uploadImage(file);
      setMediaUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Import d’image impossible.");
    } finally {
      setUploading(false);
    }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!user || !allowed || !title.trim() || !content.trim() || uploading) return;
    setBusy(true);
    setError("");
    try {
      const data = await request<Post | { billet: Post } | undefined>(
        id ? `/billets/${encodeURIComponent(id)}` : "/billets",
        {
          method: id ? "PUT" : "POST",
          body: JSON.stringify({
            titre: title.trim(),
            contenu: content.trim(),
            media_url: mediaUrl.trim() || null,
          }),
        },
      );
      const result = data && ("billet" in data ? data.billet : data);
      if (from === "admin") await navigate({ to: "/admin" });
      else if (result?.id || id)
        await navigate({ to: "/billets/$id", params: { id: String(result?.id || id) } });
      else await navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Enregistrement impossible.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page">
      <div className="article">
        <Link to={backTo} className="back">
          <ArrowLeft size={15} />
          {from === "admin" ? "Retour à l’administration" : "Retour à l’accueil"}
        </Link>
        <h1>{id ? "Modifier le billet" : "Nouveau billet"}</h1>
        {!ready ? (
          <p>Chargement…</p>
        ) : !user ? (
          <>
            <p className="intro">Connectez-vous pour écrire un billet.</p>
            <div className="actions">
              <Button asChild>
                <Link to="/login">
                  Se connecter
                  <ArrowRight />
                </Link>
              </Button>
            </div>
          </>
        ) : loading ? (
          <p>Chargement du billet…</p>
        ) : !allowed ? (
          <ErrorMessage
            message={error || "Seul l’auteur du billet ou un administrateur peut le modifier."}
          />
        ) : (
          <form onSubmit={submit} className="mt-8">
            <div className="field">
              <label htmlFor="titre">Titre</label>
              <input
                id="titre"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Donnez un titre à votre billet"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="media_url">Image (optionnelle)</label>
              <div className="image-controls">
                <input
                  id="media_url"
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://… ou importer un fichier ci-contre"
                />
                <label className="image-upload-btn">
                  <ImagePlus size={16} />
                  {uploading ? "Import…" : "Importer une image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleImageUpload}
                    disabled={uploading || busy}
                    hidden
                  />
                </label>
                {mediaUrl && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setMediaUrl("")}
                    disabled={uploading || busy}
                  >
                    <X />
                    Retirer
                  </Button>
                )}
              </div>
              {mediaUrl && <img src={mediaUrl} alt="Aperçu du billet" className="image-preview" />}
            </div>
            <div className="field">
              <label htmlFor="contenu">Contenu</label>
              <textarea
                id="contenu"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Écrivez votre billet…"
                rows={12}
                required
              />
            </div>
            <ErrorMessage message={error} />
            <div className="actions">
              <Button type="submit" disabled={busy}>
                <Save />
                {busy
                  ? "Enregistrement…"
                  : id
                    ? "Enregistrer les modifications"
                    : "Publier le billet"}
              </Button>
              <Button asChild variant="outline">
                <Link to={backTo}>Annuler</Link>
              </Button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
