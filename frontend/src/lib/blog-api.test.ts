import { describe, it, expect, vi, afterEach } from "vitest";
import {
  canManage,
  commentPayload,
  demoLogin,
  isAdmin,
  verifyCurrentUser,
  request,
  uploadImage,
  samplePosts,
  type Post,
} from "./blog-api";
const post: Post = { id: 1, titre: "Test", contenu: "Contenu", auteur_id: 7 };
describe("Connexion fictive", () => {
  it("ouvre une session admin avec admin / admin", () => {
    expect(demoLogin("admin", "admin")?.user).toEqual({
      id: "demo-admin",
      identifiant: "admin",
      role: "admin",
    });
  });
  it("ne crée pas de session fictive pour d’autres identifiants", () => {
    expect(demoLogin("admin", "incorrect")).toBeNull();
    expect(demoLogin("autre", "admin")).toBeNull();
  });
  it("restaure la session fictive sans contacter Express", async () => {
    const login = demoLogin("admin", "admin");
    if (!login) throw new Error("Connexion manquante");
    localStorage.setItem("blog_token", login.token);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await verifyCurrentUser()).toEqual(login.user);
    expect(await request("/billets")).toEqual(samplePosts);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("bloque toutes les mutations fictives sans contacter Express", async () => {
    const login = demoLogin("admin", "admin");
    if (!login) throw new Error("Connexion manquante");
    localStorage.setItem("blog_token", login.token);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    for (const method of ["POST", "PUT", "PATCH", "DELETE"])
      await expect(request("/billets", { method })).rejects.toThrow("Mode fictif");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});
describe("Permissions des billets", () => {
  it("autorise l’auteur à gérer son billet", () =>
    expect(canManage(post, { id: 7, identifiant: "auteur" })).toBe(true));
  it("autorise un administrateur à gérer un billet", () =>
    expect(canManage(post, { id: 9, identifiant: "admin", role: "admin" })).toBe(true));
  it("refuse un autre utilisateur", () =>
    expect(canManage(post, { id: 9, identifiant: "autre" })).toBe(false));
  it("refuse un visiteur déconnecté", () => expect(canManage(post, null)).toBe(false));
});
describe("API REST", () => {
  it("envoie le JWT dans Authorization Bearer", async () => {
    localStorage.setItem("blog_token", "test-token");
    const fetchMock = vi.fn().mockResolvedValue(new Response("[]", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await request("/billets");
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(options.headers).get("Authorization")).toBe("Bearer test-token");
    expect(fetchMock.mock.calls[0]?.[0]).toBe("http://localhost:3000/api/billets");
  });
  it("ne joint pas de JWT après déconnexion", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("[]"));
    vi.stubGlobal("fetch", fetchMock);
    await request("/billets");
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(options.headers).has("Authorization")).toBe(false);
  });
});
describe("Commentaires avec pseudo", () => {
  it("transmet le pseudo et le commentaire saisis", () => {
    expect(commentPayload("  Léa  ", "  Très bel article !  ")).toEqual({
      pseudo: "Léa",
      contenu: "Très bel article !",
    });
  });
  it("refuse un pseudo vide", () => {
    expect(() => commentPayload("  ", "Un commentaire")).toThrow();
  });
  it("refuse un commentaire vide", () => {
    expect(() => commentPayload("Léa", "  ")).toThrow();
  });
});

describe("Accès administrateur", () => {
  it("autorise uniquement le rôle admin", () => {
    expect(isAdmin({ id: 1, identifiant: "admin", role: "admin" })).toBe(true);
    expect(isAdmin({ id: 2, identifiant: "membre", role: "user" })).toBe(false);
    expect(isAdmin(null)).toBe(false);
  });
  it("vérifie le rôle auprès de l’API sans faire confiance au profil local", async () => {
    localStorage.setItem(
      "blog_user",
      JSON.stringify({ id: 7, identifiant: "faux-admin", role: "admin" }),
    );
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ user: { id: 7, identifiant: "membre", role: "user" } })),
        ),
    );
    expect(isAdmin(await verifyCurrentUser())).toBe(false);
  });
});

describe("Import d’image", () => {
  it("envoie le fichier en FormData avec le JWT et retourne l’URL", async () => {
    localStorage.setItem("blog_token", "jwt-123");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ url: "http://localhost:3000/uploads/billet-1.png" }), {
        status: 201,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const file = new File(["img"], "photo.png", { type: "image/png" });

    const url = await uploadImage(file);

    expect(url).toBe("http://localhost:3000/uploads/billet-1.png");
    const [endpoint, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(endpoint).toBe("http://localhost:3000/api/billets/upload");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer jwt-123");
    expect(init.body).toBeInstanceOf(FormData);
  });
});
