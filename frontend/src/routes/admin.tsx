import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { AdminView } from "@/components/blog/admin-view";
import { pageHead } from "@/components/blog/meta";
import { isAdmin, request, unwrapList, verifyCurrentUser, type Post } from "@/lib/blog-api";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () =>
    pageHead("Administration", "Gérez les billets de Mon Blog depuis votre espace administrateur."),
  beforeLoad: async () => {
    if (!localStorage.getItem("blog_token")) throw redirect({ to: "/login" });
    const user = await verifyCurrentUser();
    if (!isAdmin(user)) throw new Error("Cet espace est réservé aux administrateurs.");
    return { admin: user };
  },
  loader: async () => unwrapList(await request<Post[] | { billets: Post[] }>("/billets")),
  component: Admin,
  pendingComponent: () => (
    <main className="page">
      <p className="empty">Vérification de l’accès…</p>
    </main>
  ),
  errorComponent: ({ error, reset }) => (
    <main className="page">
      <h1>Administration</h1>
      <p className="error" role="alert">
        {error instanceof Error ? error.message : "L’administration n’a pas pu être chargée."}
      </p>
      <div className="actions">
        <Button variant="outline" onClick={reset}>
          Réessayer
        </Button>
        <Button asChild>
          <Link to="/">Accueil</Link>
        </Button>
      </div>
    </main>
  ),
});
function Admin() {
  const posts = Route.useLoaderData();
  return <AdminView posts={posts} />;
}
