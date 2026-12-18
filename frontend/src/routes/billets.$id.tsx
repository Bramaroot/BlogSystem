import { createFileRoute } from "@tanstack/react-router";
import { DetailView } from "@/components/blog/views";
import { pageHead } from "@/components/blog/meta";
type FromSearch = { from?: "admin" };

export const Route = createFileRoute("/billets/$id")({
  validateSearch: (search: Record<string, unknown>): FromSearch =>
    search["from"] === "admin" ? { from: "admin" } : {},
  head: () =>
    pageHead("Lire un billet", "Lisez un billet de Mon Blog et participez à la conversation."),
  component: Detail,
});
function Detail() {
  const { id } = Route.useParams();
  const { from } = Route.useSearch();
  return <DetailView id={id} {...(from ? { from } : {})} />;
}
