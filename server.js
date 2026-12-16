import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest } from './api/handler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = process.env.PORT || 3000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2'
};

function serveFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname.startsWith('/api/')) {
    return handleApiRequest(req, res);
  }

  if (pathname.startsWith('/uploads/')) {
    const uploadFile = path.join(PUBLIC_DIR, pathname);
    if (uploadFile.startsWith(path.join(PUBLIC_DIR, 'uploads')) && fs.existsSync(uploadFile) && fs.statSync(uploadFile).isFile()) {
      return serveFile(res, uploadFile);
    }
  }

  const candidate = path.join(DIST_DIR, pathname === '/' ? 'index.html' : pathname);
  if (candidate.startsWith(DIST_DIR) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return serveFile(res, candidate);
  }

  const indexFile = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexFile)) {
    return serveFile(res, indexFile);
  }

  res.writeHead(404);
  res.end('Not found. Run npm run build first.');
});

server.listen(PORT, () => {
  console.log(`Animesh Kumar Portfolio server running at http://localhost:${PORT}`);
});
