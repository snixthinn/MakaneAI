// dev-server.js — Zero-dependency local server for running static files + /api/* Vercel functions
// Usage: node dev-server.js
const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function readRawBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", () => resolve(""));
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(parsed.pathname);

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");

  if (pathname === "/") {
    res.writeHead(302, { Location: "/login.html" });
    res.end();
    return;
  }

  // Handle /api/* serverless functions
  if (pathname.startsWith("/api/")) {
    const relPath = pathname.replace(/^\/+/, "") + ".js";
    const apiFile = path.resolve(ROOT, relPath);
    if (!apiFile.startsWith(path.join(ROOT, "api") + path.sep) || path.basename(apiFile).startsWith("_") || !fs.existsSync(apiFile)) {
      res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: false, error: "API route not found" }));
      return;
    }

    const query = {};
    parsed.searchParams.forEach((v, k) => { query[k] = v; });
    const rawBody = await readRawBody(req);
    let body = rawBody;
    if ((req.headers["content-type"] || "").includes("application/json") && rawBody) {
      try { body = JSON.parse(rawBody); } catch (_) {}
    }

    req.query = query;
    req.body = body;

    let statusCode = 200;
    const wrappedRes = {
      status(code) { statusCode = code; return wrappedRes; },
      setHeader(k, v) { res.setHeader(k, v); },
      json(obj) {
        if (!res.headersSent) {
          res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
        }
        res.end(JSON.stringify(obj));
      },
      end(chunk) {
        if (!res.headersSent) res.writeHead(statusCode);
        res.end(chunk);
      }
    };

    try {
      const handler = require(apiFile);
      await handler(req, wrappedRes);
    } catch (err) {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      }
      res.end(JSON.stringify({ ok: false, error: err.message || "Internal server error" }));
    }
    return;
  }

  // Static files
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, "");
  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Makan.ai local server running at http://localhost:${PORT}/login.html`);
});
