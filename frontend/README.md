# Mon Blog

Frontend React en français pour une API REST Express/MySQL. Le projet utilise Vite, React 19, TanStack Start et TanStack Router.

## Lancer localement

```sh
npm install
npm run dev
```

Démarrer séparément votre API Express sur `http://localhost:3000/api`. Pour une autre adresse, définir `VITE_API_URL` dans un fichier `.env.local`, puis relancer Vite. Le serveur Express doit autoriser l’origine du frontend via CORS, les méthodes GET/POST/PUT/DELETE et les en-têtes Content-Type et Authorization. Une API localhost n’est pas joignable depuis un site publié HTTPS : utiliser une URL publique HTTPS dans ce cas.

## Arborescence principale

```text
src/
  components/blog/
    navbar.tsx          Navigation selon la connexion
    session.tsx         Session JWT côté navigateur
    comment-section.tsx Commentaires et formulaire avec pseudo
    admin-view.tsx      Recherche, tri et gestion des billets
    views.tsx           Liste, détail, formulaires et commentaires
    meta.ts             Métadonnées de chaque page
  lib/
    blog-api.ts         fetch, types, permissions et exemples
    blog-api.test.ts    Tests JWT et auteur/admin
  routes/
    __root.tsx          Navigation et pied de page communs
    index.tsx           /
    admin.tsx           /admin (administrateurs uniquement)
    login.tsx           /login
    register.tsx        /register
    billets.$id.tsx     /billets/:id
    nouveau-billet.tsx  /nouveau-billet
    modifier-billet.$id.tsx  /modifier-billet/:id
  styles.css            Fichier unique de présentation
```

## Administration

Une connexion avec le rôle `admin` ouvre `/admin`. L’espace propose recherche par titre/auteur, tri, actualisation, création, modification et suppression confirmée des billets. Aucun billet d’exemple n’est utilisé dans la gestion. Les comptes non administrateurs n’y ont pas accès.

La route et les sessions restaurées vérifient le compte auprès de `GET /api/auth/me`, attendu sous la forme `{ user: { id, identifiant, role } }`, `{ utilisateur: {...} }` ou l’objet utilisateur directement. Ce chemin est à confirmer avec votre API. Le JWT doit être vérifié côté Express, ainsi que le rôle sur chaque mutation ; le frontend seul ne peut garantir ces droits.

## Contrat API attendu

- `GET /billets` : tableau de billets, ou `{ billets: [...] }`.
- `GET /billets/:id` : billet, ou `{ billet: {...} }`.
- `POST /billets`, `PUT /billets/:id` : `{ titre, contenu }`. La création peut renvoyer le billet avec son `id` ; sans identifiant retourné, retour à l’accueil.
- `DELETE /billets/:id` : succès HTTP, y compris 204.
- `GET /billets/:id/commentaires` : tableau, ou `{ commentaires: [...] }`.
- `POST /billets/:id/commentaires` : `{ pseudo, contenu }`. Ces deux chemins sont supposés, car le brief ne précise pas les endpoints de commentaires.
- `POST /auth/login` : `{ identifiant, mot_de_passe }` ; réponse `{ token, user: { id, identifiant, role? } }` ou `utilisateur` à la place de `user`.
- `POST /auth/register` : `{ identifiant, mot_de_passe }` ; après succès, l’utilisateur est invité à se connecter.

Un billet contient `id`, `titre`, `contenu`, `auteur_id` (ou `utilisateur_id`), `auteur` (identifiant ou objet utilisateur), `created_at` (ou `date_creation`). Un commentaire contient `id`, `contenu`, `pseudo`, `auteur` ou `identifiant`, et `created_at`.

Le token JWT est stocké dans localStorage et envoyé dans `Authorization: Bearer <token>`. Aucun profil supplémentaire ni nouvelle base de données n’est créé. La visibilité des commandes utilise l’identifiant de l’auteur et le rôle `admin` ; **l’API doit toujours valider le JWT et vérifier les autorisations sur chaque mutation**, car les informations du navigateur ne sont pas fiables pour la sécurité.

Quand l’API est inaccessible, l’accueil affiche des exemples clairement indiqués, sans simuler un enregistrement. Le formulaire des exemples ajoute uniquement un commentaire temporaire en mémoire, perdu en quittant la page. Les véritables erreurs de connexion ou de publication sont affichées dans les formulaires.

## Tests

```sh
npm test -- --maxWorkers=2
```

Les tests couvrent les droits auteur/admin, l’interdiction pour les visiteurs et autres utilisateurs, l’en-tête JWT et le routage de l’accueil. Le parcours complet a aussi été vérifié au navigateur avec une API simulée ; la connexion à votre serveur réel reste à vérifier.
