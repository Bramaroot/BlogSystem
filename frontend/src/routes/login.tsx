import { createFileRoute } from "@tanstack/react-router";
import { AuthView } from "@/components/blog/views";
import { pageHead } from "@/components/blog/meta";
export const Route = createFileRoute("/login")({
  head: () => pageHead("Connexion", "Connectez-vous à Mon Blog avec votre identifiant."),
  component: AuthView,
});
