// Public read-only API shared with the GitHub Pages app. No credentials.
export function withPagesAccess(handler) {
  return async request => {
    const response = await handler(request);
    response.headers.set('Access-Control-Allow-Origin', 'https://zetmar-collab.github.io');
    return response;
  };
}
