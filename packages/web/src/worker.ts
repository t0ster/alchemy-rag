interface Fetcher {
  fetch(request: Request): Promise<Response>;
}

// Serves the built app and forwards /api to the model's Worker, on one origin.
export default {
  fetch(request: Request, env: { readonly ASSETS: Fetcher; readonly API: Fetcher }) {
    const { pathname } = new URL(request.url);
    return pathname === "/api" || pathname.startsWith("/api/")
      ? env.API.fetch(request)
      : env.ASSETS.fetch(request);
  },
};
