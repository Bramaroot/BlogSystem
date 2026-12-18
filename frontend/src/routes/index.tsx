import { createFileRoute } from "@tanstack/react-router";
import { HomeView } from "@/components/blog/views";
import { pageHead } from "@/components/blog/meta";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead("Accueil", "Découvrez les derniers billets, histoires et réflexions de Mon Blog."),
  component: HomeView,
});
