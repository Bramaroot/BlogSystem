import { createFileRoute } from "@tanstack/react-router";
import { EditorView } from "@/components/blog/views";
import { pageHead } from "@/components/blog/meta";
type FromSearch = { from?: "admin" };

export const Route = createFileRoute("/nouveau-billet")({
  validateSearch: (search: Record<string, unknown>): FromSearch =>
    search["from"] === "admin" ? { from: "admin" } : {},
  head: () => pageHead("Nouveau billet", "Écrivez et publiez un nouveau billet sur Mon Blog."),
  component: NewPost,
});
function NewPost() {
  const { from } = Route.useSearch();
  return <EditorView {...(from ? { from } : {})} />;
}
