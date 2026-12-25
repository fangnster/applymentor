import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const port = Number(process.env.APPLYTRELLIS_TEST_PORT || 18765);
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("Invalid test port");
const publicDemo = process.env.APPLYMENTOR_PUBLIC_DEMO;
const baseURL = "http://127.0.0.1:" + port;
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const python = existsSync(".venv/bin/python") ? ".venv/bin/python" : "python3";
// Never attach destructive privacy tests to an existing workspace.
const launch = `import os, tempfile, uvicorn
with tempfile.TemporaryDirectory(prefix="applytrellis-test-") as home:
    os.environ["APPLYTRELLIS_HOME"] = home
    uvicorn.run("server.main:app", host="127.0.0.1", port=${port}, access_log=False, proxy_headers=False)`;

export default defineConfig({
  testDir: "tests",
  testMatch: publicDemo ? ["recruiter.spec.ts", "web-recruit.spec.ts", "web-seeker.spec.ts"] : "*.spec.ts",
  grep: publicDemo
    ? /landing to evidence, outreach and a saved follow-up|shared demo keeps its language|web recruiter|legacy job bookmark opens/
    : undefined,
  retries: publicDemo ? 2 : 0,
  workers: 1,
  use: {
    baseURL: publicDemo ? publicDemo.replace(/\/?$/, "/") : baseURL,
    serviceWorkers: "block",
    // A keepalive fetch can outlive page.route() on reload. The entire test
    // browser (including manually created contexts) must stay on loopback.
    launchOptions: {
      ...(existsSync(chrome) ? { executablePath: chrome } : {}),
      args: publicDemo ? [] : [
        "--disable-background-networking", "--disable-quic",
        "--proxy-server=http://127.0.0.1:9",
        "--host-resolver-rules=EXCLUDE localhost, EXCLUDE 127.0.0.1, MAP * ~NOTFOUND",
      ],
    },
    // Public smoke checks need real GETs. Decline both counters before the
    // first script, even when a bookmark sends the visitor to the other host.
    storageState: publicDemo ? {
      cookies: [],
      origins: ["https://fangnster.github.io", "https://applymentor-web.pages.dev"].map(origin => ({
        origin,
        localStorage: ["applymentor.usage.v1", "applymentor.usage.v1.qa"].map(name => ({name, value: "no"})),
      })),
    } : undefined,
  },
  webServer: publicDemo
    ? undefined
    : {
        command: "node scripts/offline.mjs --paired-fixture && " + python + " -c '" + launch + "'",
        url: baseURL + "/api/v1/health",
        reuseExistingServer: false,
        gracefulShutdown: { signal: "SIGINT", timeout: 5000 },
        env: {
          APPLYTRELLIS_AI_KEY: "",
          APPLYTRELLIS_AI_MODEL: "",
          APPLYTRELLIS_GOOGLE_CLIENT_ID: "",
        },
      },
});
