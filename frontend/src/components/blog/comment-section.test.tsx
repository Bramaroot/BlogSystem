import { fireEvent, render, screen, cleanup, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommentSection } from "./comment-section";
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("Commentaires du billet", () => {
  it("ajoute le pseudo et le contenu à l’aperçu sans envoyer de requête de sauvegarde", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<CommentSection id="apercu-1" sample user={null} />);
    fireEvent.change(screen.getByLabelText("Votre pseudo"), { target: { value: "Léa" } });
    fireEvent.change(screen.getByLabelText("Votre commentaire"), {
      target: { value: "Une belle réflexion." },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: "Ajouter à l’aperçu" }).closest("form") as HTMLFormElement,
    );
    expect(await screen.findByText("Une belle réflexion.")).toBeInTheDocument();
    expect(screen.getByText("Léa")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("envoie le pseudo au serveur et affiche le commentaire relu avec une session connectée", async () => {
    let saved = false;
    const fetchMock = vi.fn().mockImplementation((_url: string, options: RequestInit) => {
      if (options.method === "POST") {
        saved = true;
        return Promise.resolve(new Response("{}"));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify(
            saved ? [{ id: 5, pseudo: "Plume", contenu: "Merci pour ce billet." }] : [],
          ),
        ),
      );
    });
    vi.stubGlobal("fetch", fetchMock);
    render(<CommentSection id="1" sample={false} user={{ id: 7, identifiant: "alice" }} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByLabelText("Votre pseudo"), { target: { value: "Plume" } });
    fireEvent.change(screen.getByLabelText("Votre commentaire"), {
      target: { value: "Merci pour ce billet." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Publier le commentaire" }));
    expect(await screen.findByText("Merci pour ce billet.")).toBeInTheDocument();
    const mutation = fetchMock.mock.calls.find(
      (call) => (call[1] as RequestInit).method === "POST",
    );
    expect(JSON.parse(String((mutation?.[1] as RequestInit).body))).toEqual({
      pseudo: "Plume",
      contenu: "Merci pour ce billet.",
    });
  });
});
