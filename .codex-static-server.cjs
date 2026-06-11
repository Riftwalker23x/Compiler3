const http = require("http");
const fs = require("fs");
const path = require("path");

const root = process.cwd();
const port = 4173;
const host = "127.0.0.1";
const types = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".webmanifest": "application/manifest+json"
};

http.createServer((req, res) => {
    const clean = decodeURIComponent(req.url.split("?")[0]);
    const target = path.normalize(path.join(root, clean === "/" ? "index.html" : clean.slice(1)));

    if (!target.startsWith(root)) {
        res.writeHead(403);
        res.end("forbidden");
        return;
    }

    fs.readFile(target, (err, data) => {
        if (err) {
            res.writeHead(404);
            res.end("not found");
            return;
        }

        res.writeHead(200, { "Content-Type": types[path.extname(target).toLowerCase()] || "application/octet-stream" });
        res.end(data);
    });
}).listen(port, host);
