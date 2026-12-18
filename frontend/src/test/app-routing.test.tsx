import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("preserves from=admin search parameter on admin child routes", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const detail = router.matchRoutes("/billets/1", { from: "admin" });
    const edit = router.matchRoutes("/modifier-billet/1", { from: "admin" });
    const create = router.matchRoutes("/nouveau-billet", { from: "admin" });

    expect(detail.at(-1)?.search).toEqual({ from: "admin" });
    expect(edit.at(-1)?.search).toEqual({ from: "admin" });
    expect(create.at(-1)?.search).toEqual({ from: "admin" });
  });
});
