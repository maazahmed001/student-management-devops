'use strict';

const fs = require('fs');
const http = require('http');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function validateStudentInput(body, partial = false) {
  const errors = [];
  const fields = ['rollNumber', 'name', 'email', 'department'];

  for (const field of fields) {
    const value = body[field];
    if (!partial && (typeof value !== 'string' || !value.trim())) {
      errors.push(`${field} is required`);
    } else if (partial && value !== undefined && (typeof value !== 'string' || !value.trim())) {
      errors.push(`${field} must be a non-empty string`);
    }
  }

  if (typeof body.email === 'string' && body.email.trim() && !body.email.includes('@')) {
    errors.push('email must be a valid email address');
  }

  return errors;
}

function serveStatic(res, reqPath) {
  const relativePath = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const fullPath = path.resolve(PUBLIC_DIR, relativePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    sendJson(res, 404, { error: 'Not found' });
    return;
  }

  const ext = path.extname(fullPath);
  const content = fs.readFileSync(fullPath);
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Content-Length': content.length
  });
  res.end(content);
}

function createRequestHandler(store, options = {}) {
  const appVersion = options.version || process.env.APP_VERSION || '1.0.0';
  const storageMode = options.storageMode || (process.env.DATABASE_URL ? 'postgresql' : 'in-memory');

  return async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const pathname = url.pathname;
      const method = req.method;

      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          status: 'ok',
          version: appVersion,
          storage: storageMode
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/students') {
        const students = await store.getAll();
        sendJson(res, 200, { students });
        return;
      }

      if (method === 'POST' && pathname === '/api/students') {
        const body = await readJsonBody(req);
        const errors = validateStudentInput(body, false);
        if (errors.length > 0) {
          sendJson(res, 400, { error: errors.join(', ') });
          return;
        }
        const created = await store.create(body);
        sendJson(res, 201, { student: created });
        return;
      }

      const studentMatch = pathname.match(/^\/api\/students\/(\d+)$/);
      if (studentMatch) {
        const id = Number(studentMatch[1]);

        if (method === 'GET') {
          const student = await store.getById(id);
          if (!student) {
            sendJson(res, 404, { error: 'Student not found' });
            return;
          }
          sendJson(res, 200, { student });
          return;
        }

        if (method === 'PUT') {
          const body = await readJsonBody(req);
          const errors = validateStudentInput(body, true);
          if (errors.length > 0) {
            sendJson(res, 400, { error: errors.join(', ') });
            return;
          }
          const updated = await store.update(id, body);
          if (!updated) {
            sendJson(res, 404, { error: 'Student not found' });
            return;
          }
          sendJson(res, 200, { student: updated });
          return;
        }

        if (method === 'DELETE') {
          const deleted = await store.remove(id);
          if (!deleted) {
            sendJson(res, 404, { error: 'Student not found' });
            return;
          }
          sendJson(res, 200, { deleted });
          return;
        }
      }

      if (method === 'GET') {
        serveStatic(res, pathname);
        return;
      }

      sendJson(res, 404, { error: 'Route not found' });
    } catch (err) {
      if (err.message === 'Invalid JSON payload' || err.message === 'Payload too large') {
        sendJson(res, 400, { error: err.message });
        return;
      }
      sendJson(res, 500, { error: 'Internal server error' });
    }
  };
}

function createApp(store, options = {}) {
  return http.createServer(createRequestHandler(store, options));
}

module.exports = {
  createApp,
  createRequestHandler,
  validateStudentInput
};
