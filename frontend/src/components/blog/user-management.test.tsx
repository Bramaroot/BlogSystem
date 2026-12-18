import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserManagement } from "./user-management";

vi.mock("@/components/blog/session", () => ({
  useSession: () => ({
    user: { id: 2, identifiant: "admin", role: "admin" },
    ready: true,
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("Gestion des utilisateurs (Admin)", () => {
  it("affiche la liste numérotée et permet de créer un utilisateur", async () => {
    const initial = [
      { id: 2, identifiant: "admin", role: "admin", date_creation: "2026-12-18" },
      { id: 1, identifiant: "brama", role: "auteur", date_creation: "2026-12-09" },
    ];
    const fetchMock = vi.fn().mockImplementation((_url: string, options?: RequestInit) => {
      if (options?.method === "POST") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              utilisateur: {
                id: 3,
                identifiant: "claire",
                role: "auteur",
                date_creation: "2026-12-18",
              },
            }),
            { status: 201 },
          ),
        );
      }
      return Promise.resolve(new Response(JSON.stringify(initial), { status: 200 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(<UserManagement />);

    expect(await screen.findByText("brama")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Identifiant du nouvel utilisateur"), {
      target: { value: "claire" },
    });
    fireEvent.change(screen.getByLabelText("Mot de passe du nouvel utilisateur"), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));

    expect(await screen.findByText("claire")).toBeInTheDocument();
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:3000/api/utilisateurs",
        expect.objectContaining({ method: "POST" }),
      ),
    );
  });
});
