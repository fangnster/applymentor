// Exactly three public endpoints on the production site. The service binding
// keeps validation, throttling, storage and withdrawal in the same Worker.
export async function onRequest({ request, env }) {
  const { origin, pathname, search } = new URL(request.url);
  const site = request.headers.get("Origin");
  const reject = (status) =>
    new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (
    origin !== "https://applymentor-web.pages.dev" ||
    search ||
    !["/v1/summary", "/v1/report", "/v1/withdraw"].includes(pathname)
  )
    return reject(404);
  if (site && site !== origin && site !== "https://fangnster.github.io")
    return reject(403);
  const method = request.method;
  if (
    method !== "OPTIONS" &&
    method !== (pathname === "/v1/summary" ? "GET" : "POST")
  )
    return reject(405);
  if (!env.FEEDBACK) return reject(503);
  const headers = new Headers();
  for (const name of ["Origin", "Content-Type", "CF-Connecting-IP"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Workers supports manual/follow on outgoing Requests. Do not follow
  // redirects with a withdrawal code or forward a redirect to the browser.
  try {
    const response = await env.FEEDBACK.fetch(
      new Request(
        "https://applymentor-feedback.applymentor.workers.dev" + pathname,
        {
          method,
          headers,
          redirect: "manual",
          ...(method === "POST" ? { body: request.body, duplex: "half" } : {}),
        },
      ),
    );
    return response.status >= 300 && response.status < 400
      ? reject(502)
      : response;
  } catch {
    return reject(503);
  }
}
