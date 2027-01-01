// Small static file server for the E2E tests. It serves the static export like Netlify does:
// directory URLs get a trailing slash, the rules of public/_redirects apply, unknown paths get 404.html.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.env.STATIC_DIR ?? '');
const PORT = Number(process.env.PORT);

if (!process.env.STATIC_DIR || !PORT) {
  throw new Error('Set STATIC_DIR and PORT');
}

// Rules of _redirects: "from to status[!] [Language=xx,yy]"
const REDIRECTS = fs
  .readFileSync(path.join(ROOT, '_redirects'), 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'))
  .map((line) => {
    const [from, to, status, ...conditions] = line.split(/\s+/);
    const unknown = conditions.find((condition) => !condition.startsWith('Language='));
    if (unknown) throw new Error(`The test server does not know the condition "${unknown}"`);
    return {
      from,
      to,
      status: parseInt(status, 10),
      force: status.endsWith('!'),
      languages: conditions[0]?.slice('Language='.length).toLowerCase().split(','),
    };
  });

// Netlify uses the nf_lang cookie, then only the first language of the browser
function visitorLanguage(req) {
  const cookie = req.headers.cookie?.match(/(?:^|;\s*)nf_lang=([^;]+)/)?.[1];
  return (cookie ?? req.headers['accept-language']?.split(/[,;]/)[0] ?? '').trim().toLowerCase();
}

// First rule that matches, with the target path
function findRedirect(pathname, language) {
  for (const rule of REDIRECTS) {
    if (rule.languages && !rule.languages.some((value) => language === value || language.startsWith(`${value}-`))) continue;
    if (rule.from === pathname) return { ...rule, target: rule.to };
    if (rule.from.endsWith('/*') && pathname.startsWith(rule.from.slice(0, -1))) {
      return { ...rule, target: rule.to.replace(':splat', pathname.slice(rule.from.length - 1)) };
    }
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function sendFile(res, file, status = 200) {
  res.writeHead(status, { 'Content-Type': MIME_TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

function isFile(file) {
  return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false;
}

function isDirectory(file) {
  return fs.statSync(file, { throwIfNoEntry: false })?.isDirectory() ?? false;
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);
  const file = path.join(ROOT, pathname);

  if (!file.startsWith(ROOT)) {
    res.writeHead(403).end();
    return;
  }

  // Files of the build win over rules without "!"
  const redirect = findRedirect(pathname, visitorLanguage(req));
  const exists = isFile(file) || isFile(path.join(file, 'index.html'));
  if (redirect && redirect.status !== 200 && (redirect.force || !exists)) {
    res.writeHead(redirect.status, { Location: `${encodeURI(redirect.target)}${url.search}` }).end();
    return;
  }

  if (isFile(file)) {
    sendFile(res, file);
    return;
  }

  if (isDirectory(file)) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { Location: `${pathname}/${url.search}` }).end();
      return;
    }
    const index = path.join(file, 'index.html');
    if (isFile(index)) {
      sendFile(res, index);
      return;
    }
  }

  const notFound = path.join(ROOT, '404.html');
  if (isFile(notFound)) {
    sendFile(res, notFound, 404);
  } else {
    res.writeHead(404).end();
  }
}).listen(PORT);
