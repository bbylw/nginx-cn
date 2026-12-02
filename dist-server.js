// Node.js 静态服务器：服务 dist 并支持 SPA 回退
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || undefined;
const DIST = resolve(import.meta.dirname, "dist");
const DIST_PREFIX = DIST.endsWith(sep) ? DIST : DIST + sep;
const INDEX_FILE = join(DIST, "index.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

async function serveFile(res, filePath, contentType, method) {
  const body = await readFile(filePath);
  res.writeHead(200, { "content-type": contentType });
  res.end(method === "HEAD" ? undefined : body);
}

const server = createServer(async (req, res) => {
  const method = req.method ?? "GET";
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, {
      "content-type": "text/plain; charset=utf-8",
      allow: "GET, HEAD",
    });
    res.end("Method Not Allowed");
    return;
  }

  const rawPath = (req.url ?? "/").split("?")[0];
  let pathname;
  try {
    pathname = decodeURIComponent(rawPath);
  } catch {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  if (!pathname.startsWith("/") || pathname.includes("\0")) {
    res.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  const relativePath = pathname === "/" ? "/index.html" : pathname;
  const candidate = resolve(DIST, "." + relativePath);

  if (candidate === DIST || candidate.startsWith(DIST_PREFIX)) {
    try {
      const info = await stat(candidate);
      if (info.isFile()) {
        const ext = extname(candidate).toLowerCase();
        await serveFile(res, candidate, MIME[ext] || "application/octet-stream", method);
        return;
      }
    } catch {
      // 文件不存在时回退到 SPA 入口页
    }
  }

  try {
    await serveFile(res, INDEX_FILE, MIME[".html"], method);
  } catch {
    res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    res.end("Internal Server Error");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`NGINX-CN 静态服务已启动，监听端口 ${PORT}`);
});
