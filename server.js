const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PORT = process.env.PORT || 3000;
const MUSIC_DIR = path.join(ROOT, "ms");
const PUBLIC_DIRS = new Set(["css", "js", "assets", "ms", "data"]);
const AUDIO_EXTENSIONS = new Set([".mp3", ".m4a", ".aac", ".wav", ".ogg", ".flac", ".opus", ".weba"]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
  ".opus": "audio/ogg",
  ".weba": "audio/webm"
};

function listMusic() {
  try {
    return fs
      .readdirSync(MUSIC_DIR)
      .filter((name) => AUDIO_EXTENSIONS.has(path.extname(name).toLowerCase()))
      .sort((a, b) => a.localeCompare(b, "vi"));
  } catch (error) {
    return [];
  }
}

function sendJson(res, body) {
  res.writeHead(200, { "Content-Type": MIME_TYPES[".json"], "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function sendStatus(res, status) {
  res.writeHead(status);
  res.end();
}

function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");
  if (!match) return null;

  const start = match[1] === "" ? size - Number(match[2]) : Number(match[1]);
  const end = match[2] === "" || match[1] === "" ? size - 1 : Number(match[2]);
  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= size) return null;

  return { start, end: Math.min(end, size - 1) };
}

function sendFile(req, res, filePath) {
  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) return sendStatus(res, 404);

    const type = MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";
    const headers = { "Content-Type": type, "Accept-Ranges": "bytes" };
    const range = parseRange(req.headers.range, stats.size);

    if (req.headers.range && !range) {
      res.writeHead(416, { "Content-Range": `bytes */${stats.size}` });
      return res.end();
    }

    if (range) {
      res.writeHead(206, {
        ...headers,
        "Content-Range": `bytes ${range.start}-${range.end}/${stats.size}`,
        "Content-Length": range.end - range.start + 1
      });
      return fs.createReadStream(filePath, range).pipe(res);
    }

    res.writeHead(200, { ...headers, "Content-Length": stats.size });
    fs.createReadStream(filePath).pipe(res);
  });
}

function resolvePath(pathname) {
  if (pathname === "/") return path.join(ROOT, "index.html");

  const relative = decodeURIComponent(pathname).replace(/^\/+/, "");
  const [first] = relative.split("/");
  if (!PUBLIC_DIRS.has(first) && relative !== "christmas-tree.html" && relative !== "christmas-tree-v2.html" && relative !== "christmas-tree-v3.html") return null;

  const target = path.join(ROOT, relative);
  return target.startsWith(ROOT + path.sep) ? target : null;
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/music") return sendJson(res, { files: listMusic() });

  let target;
  try {
    target = resolvePath(pathname);
  } catch (error) {
    return sendStatus(res, 400);
  }

  if (!target) return sendStatus(res, 404);
  sendFile(req, res, target);
});

server.listen(PORT, () => {
  console.log(`Website: http://localhost:${PORT}`);
});
