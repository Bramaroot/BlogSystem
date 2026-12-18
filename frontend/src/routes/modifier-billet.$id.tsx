import { createFileRoute } from "@tanstack/react-router";
import { EditorView } from "@/components/blog/views";
import { pageHead } from "@/components/blog/meta";
type FromSearch = { from?: "admin" };

export const Route = createFileRoute("/modifier-billet/$id")({
  validateSearch: (search: Record<string, unknown>): FromSearch =>
    search["from"] === "admin" ? { from: "admin" } : {},
  head: () =>
    pageHead("Modifier un billet", "Modifiez le titre et le contenu de votre billet Mon Blog."),
  component: Edit,
});
function Edit() {
  const { id } = Route.useParams();
  const { from } = Route.useSearch();
  return <EditorView id={id} {...(from ? { from } : {})} />;
}
