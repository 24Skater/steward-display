import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { routeTree } from "./routeTree.gen";
import { currentNonce } from "./server/csp";

/** Lets the scripts the router writes into a page past the content security policy. */
const scriptNonce = createIsomorphicFn()
  .server(() => currentNonce())
  .client(() => undefined);

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    ssr: { nonce: scriptNonce() },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
