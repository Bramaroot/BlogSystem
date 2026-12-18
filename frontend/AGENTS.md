## Blog frontend

- Keep TanStack Router for navigation; the application uses TanStack Start + TanStack Router rather than React Router DOM.
- Keep REST calls and JWT handling in a browser-side API module; the Express service owns authentication and persistence.
- Use the global stylesheet as the single visual system, with reusable blog views and navbar components.
- Show explicit sample content only when the external API is unavailable or a clearly marked demo session is active, and never mutate sample posts as if they were saved.
- Keep comment loading and submission in the reusable CommentSection; temporary sample comments stay in component state and real comments are read back from Express.
- Verify real restored sessions and admin-route access through Express `/auth/me`; local profile storage is not an authorization source, and Express must enforce roles on every mutation.
- Keep the admin interface on `/admin` with a client-only route guard because its JWT is browser-stored; do not fetch real admin data until Express confirms the role.
- A reserved demo session may open the sample-only dashboard without Express; intercept its reads and reject all mutations before networking so fictitious access never authorizes real data.
- Comment moderation lives in CommentModeration on `/admin`; real decisions call Express `PUT /commentaires/:id` with `{statut}`, demo decisions stay in component state.
