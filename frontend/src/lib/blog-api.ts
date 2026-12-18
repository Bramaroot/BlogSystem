export const API_URL = import.meta.env["VITE_API_URL"] || "http://localhost:3000/api";
export type UserRole = "auteur" | "admin";
export interface BlogUser {
  id: number | string;
  identifiant: string;
  role?: string;
}
export interface ManagedUser {
  id: number | string;
  identifiant: string;
  role: UserRole;
  date_creation?: string;
}
export const sampleUsers: ManagedUser[] = [
  { id: "demo-admin", identifiant: "admin", role: "admin", date_creation: "2026-12-01" },
  { id: "demo-auteur", identifiant: "camille", role: "auteur", date_creation: "2026-12-05" },
];
const DEMO_TOKEN = "mon-blog-demo-only";
export function isDemoSession() {
  return localStorage.getItem("blog_token") === DEMO_TOKEN;
}
export function demoLogin(identifiant: string, password: string) {
  if (identifiant !== "admin" || password !== "admin") return null;
  return {
    token: DEMO_TOKEN,
    user: { id: "demo-admin", identifiant: "admin", role: "admin" } satisfies BlogUser,
  };
}
export function isAdmin(user: BlogUser | null) {
  return user?.role === "admin";
}
export async function verifyCurrentUser(): Promise<BlogUser> {
  if (isDemoSession()) return { id: "demo-admin", identifiant: "admin", role: "admin" };
  const data = await request<BlogUser | { user: BlogUser } | { utilisateur: BlogUser }>("/auth/me");
  const user = "user" in data ? data.user : "utilisateur" in data ? data.utilisateur : data;
  if (user.id === undefined || !user.identifiant)
    throw new Error("Le compte connecté n’a pas pu être vérifié.");
  return user;
}
export interface Post {
  id: number | string;
  titre: string;
  slug?: string;
  contenu: string;
  media_url?: string | null;
  statut?: string;
  auteur_id?: number | string;
  utilisateur_id?: number | string;
  auteur?: string | BlogUser;
  identifiant?: string;
  created_at?: string;
  date_creation?: string;
  date_publication?: string;
}
export interface Comment {
  id: number | string;
  contenu: string;
  pseudo?: string;
  auteur?: string | BlogUser;
  identifiant?: string;
  created_at?: string;
  date_creation?: string;
}
export function commentPayload(pseudo: string, contenu: string) {
  const value = { pseudo: pseudo.trim(), contenu: contenu.trim() };
  if (!value.pseudo || !value.contenu)
    throw new Error("Renseignez votre pseudo et votre commentaire.");
  return value;
}
export function authorName(post: { auteur?: string | BlogUser; identifiant?: string }) {
  return typeof post.auteur === "string"
    ? post.auteur
    : post.auteur?.identifiant || post.identifiant || "Auteur";
}
export function canManage(post: Post, user: BlogUser | null) {
  return (
    !!user &&
    (user.role === "admin" ||
      String(
        post.auteur_id ??
          post.utilisateur_id ??
          (typeof post.auteur === "object" ? post.auteur.id : ""),
      ) === String(user.id))
  );
}
export function dateLabel(value?: string) {
  if (!value) return "Date non renseignée";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date non renseignée"
    : date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (isDemoSession()) {
    if ((options.method || "GET").toUpperCase() !== "GET")
      throw new Error("Mode fictif : aucune modification n’est enregistrée.");
    if (path === "/billets") return structuredClone(samplePosts) as T;
    throw new Error("Cette action nécessite une connexion réelle.");
  }
  const token = localStorage.getItem("blog_token");
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error(
      "Votre API est inaccessible. Vérifiez que le serveur Express est démarré et autorise cet accès (CORS).",
    );
  }
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { message?: string; error?: string };
    throw new Error(data.message || data.error || `La requête a échoué (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function uploadImage(file: File): Promise<string> {
  if (isDemoSession()) {
    throw new Error("Mode fictif : l’import d’image nécessite une connexion réelle.");
  }
  const token = localStorage.getItem("blog_token");
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const formData = new FormData();
  formData.append("image", file);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/billets/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
  } catch {
    throw new Error(
      "Votre API est inaccessible. Vérifiez que le serveur Express est démarré et autorise cet accès (CORS).",
    );
  }
  const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !data.url) {
    throw new Error(data.error || `L’import de l’image a échoué (${response.status}).`);
  }
  return data.url;
}
export const samplePosts: Post[] = [
  {
    id: "apercu-1",
    titre: "Les petits détails qui changent tout",
    auteur: "Camille",
    date_creation: "2026-12-08",
    contenu:
      "On passe parfois à côté de l’essentiel, pris dans le rythme du quotidien. Et si l’on prenait simplement le temps de regarder autrement ?\n\nUne lumière qui traverse la fenêtre, une conversation inattendue, quelques pages lues au calme. Ces petits instants ne font pas beaucoup de bruit, mais ils donnent du relief à nos journées.\n\nAujourd’hui, j’ai décidé de leur laisser un peu plus de place.",
  },
  {
    id: "apercu-2",
    titre: "Retrouver le plaisir d’écrire",
    auteur: "Thomas",
    date_creation: "2026-12-06",
    contenu:
      "Une page blanche, un café et quelques idées. Il n’en faut pas beaucoup pour commencer, mais il faut parfois se rappeler pourquoi on écrit.\n\nÉcrire, c’est mettre un peu d’ordre dans ses pensées. Sans chercher la phrase parfaite, juste en laissant les mots trouver leur chemin.",
  },
  {
    id: "apercu-3",
    titre: "Une promenade sans destination",
    auteur: "Julie",
    date_creation: "2026-12-04",
    contenu:
      "Dimanche dernier, j’ai laissé mon téléphone à la maison et je suis parti marcher. Pas d’itinéraire, pas d’objectif. Juste l’envie de prendre l’air.\n\nAu fil des rues, j’ai découvert des coins que je n’avais jamais remarqués. Parfois, il suffit de ralentir pour voir ce qui était déjà là.",
  },
  {
    id: "apercu-4",
    titre: "Ce que les livres nous laissent",
    auteur: "Alexandre",
    date_creation: "2026-12-02",
    contenu:
      "Certains livres nous accompagnent longtemps après la dernière page. Une phrase, un personnage, une façon nouvelle de comprendre le monde.\n\nJe garde un carnet de ces fragments. En les relisant, je retrouve moins l’histoire du livre que celle du moment où je l’ai lu.",
  },
];
export function unwrapList<T>(
  data: T[] | { billets?: T[]; commentaires?: T[]; utilisateurs?: T[]; data?: T[] },
): T[] {
  return Array.isArray(data)
    ? data
    : data.billets || data.commentaires || data.utilisateurs || data.data || [];
}
export type CommentStatus = "en_attente" | "valide" | "rejete";
export interface ModeratedComment extends Comment {
  statut?: CommentStatus;
  billet_id?: number | string;
  billet_titre?: string;
}
export function commentStatus(comment: ModeratedComment): CommentStatus {
  return comment.statut === "valide" || comment.statut === "rejete" ? comment.statut : "en_attente";
}
export const sampleModerationComments: ModeratedComment[] = [
  {
    id: "c-1",
    pseudo: "Léa",
    contenu: "Très joli texte, merci pour ce partage.",
    billet_id: "apercu-1",
    billet_titre: "Les petits détails qui changent tout",
    created_at: "2026-12-09",
    statut: "en_attente",
  },
  {
    id: "c-2",
    pseudo: "Marc",
    contenu: "Je me reconnais beaucoup dans ce billet.",
    billet_id: "apercu-2",
    billet_titre: "Retrouver le plaisir d’écrire",
    created_at: "2026-12-07",
    statut: "en_attente",
  },
  {
    id: "c-3",
    pseudo: "Spam42",
    contenu: "Gagnez de l’argent rapidement ici !",
    billet_id: "apercu-3",
    billet_titre: "Une promenade sans destination",
    created_at: "2026-12-05",
    statut: "rejete",
  },
  {
    id: "c-4",
    pseudo: "Inès",
    contenu: "Belle idée, ce carnet de fragments.",
    billet_id: "apercu-4",
    billet_titre: "Ce que les livres nous laissent",
    created_at: "2026-12-03",
    statut: "valide",
  },
];
