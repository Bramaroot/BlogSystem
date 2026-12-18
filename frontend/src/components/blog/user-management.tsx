import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/blog/session";
import {
  dateLabel,
  isDemoSession,
  request,
  sampleUsers,
  unwrapList,
  type ManagedUser,
  type UserRole,
} from "@/lib/blog-api";

export function UserManagement() {
  const demo = isDemoSession();
  const { user: currentUser } = useSession();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(!demo);
  const [identifiant, setIdentifiant] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("auteur");
  const [busy, setBusy] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ManagedUser | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    if (demo) {
      setUsers(structuredClone(sampleUsers));
      setLoading(false);
      return;
    }
    setLoading(true);
    request<ManagedUser[] | { utilisateurs: ManagedUser[] }>("/utilisateurs")
      .then((data) => {
        if (active) setUsers(unwrapList(data));
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Utilisateurs indisponibles.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [demo]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (demo || busy) return;
    const trimmedIdentifiant = identifiant.trim();
    if (!trimmedIdentifiant || !password) {
      setError("Identifiant et mot de passe requis.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const data = await request<{ utilisateur?: ManagedUser; message?: string }>("/utilisateurs", {
        method: "POST",
        body: JSON.stringify({
          identifiant: trimmedIdentifiant,
          mot_de_passe: password,
          role,
        }),
      });
      if (data.utilisateur) {
        setUsers((list) => [data.utilisateur as ManagedUser, ...list]);
      } else {
        const refreshed = await request<ManagedUser[] | { utilisateurs: ManagedUser[] }>(
          "/utilisateurs",
        );
        setUsers(unwrapList(refreshed));
      }
      setIdentifiant("");
      setPassword("");
      setRole("auteur");
      setSuccess(`Utilisateur « ${trimmedIdentifiant} » créé.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible.");
    } finally {
      setBusy(false);
    }
  }

  async function updateRole(target: ManagedUser, nextRole: UserRole) {
    if (demo || target.role === nextRole) return;
    setError("");
    setSuccess("");
    setRowBusyId(String(target.id));
    try {
      const data = await request<{ utilisateur?: ManagedUser }>(
        `/utilisateurs/${encodeURIComponent(String(target.id))}`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: nextRole }),
        },
      );
      const updated = data.utilisateur ?? { ...target, role: nextRole };
      setUsers((list) => list.map((u) => (u.id === target.id ? updated : u)));
      setSuccess(`Rôle de « ${target.identifiant} » mis à jour (${nextRole}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Modification impossible.");
    } finally {
      setRowBusyId(null);
    }
  }

  async function deleteUser() {
    if (!pendingDelete || demo || rowBusyId) return;
    setError("");
    setSuccess("");
    setRowBusyId(String(pendingDelete.id));
    try {
      await request(`/utilisateurs/${encodeURIComponent(String(pendingDelete.id))}`, {
        method: "DELETE",
      });
      setUsers((list) => list.filter((u) => u.id !== pendingDelete.id));
      setSuccess(`Utilisateur « ${pendingDelete.identifiant} » supprimé.`);
      setPendingDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    } finally {
      setRowBusyId(null);
    }
  }

  return (
    <section className="moderation user-management" aria-labelledby="utilisateurs-heading">
      <div className="moderation-head">
        <h2 id="utilisateurs-heading">
          <Users size={20} />
          Utilisateurs
        </h2>
        <span className="count">
          {users.length} compte{users.length > 1 ? "s" : ""}
        </span>
      </div>
      {demo && (
        <p className="notice" role="status">
          Mode fictif · Gestion des utilisateurs désactivée.
        </p>
      )}
      <form className="admin-user-form" onSubmit={createUser}>
        <input
          aria-label="Identifiant du nouvel utilisateur"
          placeholder="Identifiant"
          value={identifiant}
          onChange={(e) => setIdentifiant(e.target.value)}
          disabled={demo || busy}
          required
        />
        <input
          aria-label="Mot de passe du nouvel utilisateur"
          type="password"
          placeholder="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={demo || busy}
          required
        />
        <select
          aria-label="Rôle du nouvel utilisateur"
          value={role}
          onChange={(e) => setRole(e.target.value as UserRole)}
          disabled={demo || busy}
        >
          <option value="auteur">Auteur</option>
          <option value="admin">Admin</option>
        </select>
        <Button type="submit" disabled={demo || busy}>
          <Plus />
          {busy ? "Création…" : "Ajouter"}
        </Button>
      </form>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="comment-success" role="status">
          {success}
        </p>
      )}
      {pendingDelete && (
        <div className="admin-confirm" role="alert">
          <div>
            <strong>Supprimer cet utilisateur ?</strong>
            <p>{pendingDelete.identifiant}</p>
          </div>
          <div className="actions">
            <Button
              variant="outline"
              disabled={rowBusyId !== null}
              onClick={() => setPendingDelete(null)}
            >
              Annuler
            </Button>
            <Button variant="destructive" disabled={rowBusyId !== null} onClick={deleteUser}>
              <Trash2 />
              {rowBusyId !== null ? "Suppression…" : "Confirmer la suppression"}
            </Button>
          </div>
        </div>
      )}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th className="admin-col-num">#</th>
              <th>Identifiant</th>
              <th>Rôle</th>
              <th>Création</th>
              <th>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, index) => {
              const isSelf = String(u.id) === String(currentUser?.id);
              const isRowBusy = rowBusyId === String(u.id);
              return (
                <tr key={u.id}>
                  <td className="admin-col-num">{index + 1}</td>
                  <td className="admin-col-title">
                    {u.identifiant} {isSelf && <span className="count">(vous)</span>}
                  </td>
                  <td>
                    <select
                      className="admin-role-select"
                      aria-label={`Rôle de ${u.identifiant}`}
                      value={u.role}
                      disabled={demo || isSelf || isRowBusy}
                      onChange={(e) => void updateRole(u, e.target.value as UserRole)}
                    >
                      <option value="auteur">auteur</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="admin-col-date">{dateLabel(u.date_creation)}</td>
                  <td>
                    <div className="admin-row-actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Supprimer l’utilisateur"
                        aria-label={`Supprimer ${u.identifiant}`}
                        disabled={demo || isSelf || isRowBusy}
                        onClick={() => {
                          setPendingDelete(u);
                          setError("");
                        }}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!loading && !users.length && <p className="empty">Aucun utilisateur.</p>}
        {loading && <p className="empty">Chargement des utilisateurs…</p>}
      </div>
    </section>
  );
}
