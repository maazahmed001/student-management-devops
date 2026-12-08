'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { createRequestHandler } = require('../src/app');
const { MemoryStudentStore } = require('../src/store');

async function createTestHandler() {
  const store = new MemoryStudentStore();
  await store.init();
  return createRequestHandler(store, {
    version: '1.0.0-test',
    storageMode: 'in-memory'
  });
}

function invokeHandler(handler, method, pathname, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : '';
    const req = Readable.from(payload ? [payload] : []);
    req.method = method;
    req.url = pathname;
    req.headers = { 'content-type': 'application/json' };

    let statusCode = 200;
    let responseHeaders = {};
    const chunks = [];

    const res = {
      writeHead(code, headers) {
        statusCode = code;
        responseHeaders = headers || {};
      },
      end(chunk) {
        if (chunk) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve({
          status: statusCode,
          headers: responseHeaders,
          body: raw ? JSON.parse(raw) : null
        });
      }
    };

    Promise.resolve(handler(req, res)).catch(reject);
  });
}

test('GET /api/health returns service health and version', async () => {
  const handler = await createTestHandler();
  const res = await invokeHandler(handler, 'GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.version, '1.0.0-test');
});

test('POST /api/students adds a new student and GET /api/students lists it', async () => {
  const handler = await createTestHandler();

  const createRes = await invokeHandler(handler, 'POST', '/api/students', {
    rollNumber: '02-131232-109',
    name: 'Ali Khan',
    email: 'ali.khan@student.bahria.edu.pk',
    department: 'Software Engineering'
  });
  assert.equal(createRes.status, 201);
  assert.equal(createRes.body.student.name, 'Ali Khan');
  assert.equal(createRes.body.student.rollNumber, '02-131232-109');

  const listRes = await invokeHandler(handler, 'GET', '/api/students');
  assert.equal(listRes.status, 200);
  assert.equal(listRes.body.students.length, 1);
  assert.equal(listRes.body.students[0].email, 'ali.khan@student.bahria.edu.pk');
});

test('POST /api/students rejects invalid or incomplete student payload', async () => {
  const handler = await createTestHandler();

  const res = await invokeHandler(handler, 'POST', '/api/students', {
    rollNumber: '',
    name: 'Incomplete User',
    email: 'not-an-email',
    department: ''
  });
  assert.equal(res.status, 400);
  assert.match(res.body.error, /rollNumber is required/);
  assert.match(res.body.error, /email must be a valid email address/);
});

test('PUT /api/students/:id updates an existing student record', async () => {
  const handler = await createTestHandler();

  const createRes = await invokeHandler(handler, 'POST', '/api/students', {
    rollNumber: '02-131232-001',
    name: 'Sara Ahmed',
    email: 'sara@student.bahria.edu.pk',
    department: 'Computer Science'
  });
  const { student } = createRes.body;

  const updateRes = await invokeHandler(handler, 'PUT', `/api/students/${student.id}`, {
    name: 'Sara Ahmed Siddiqui',
    department: 'Software Engineering'
  });
  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.body.student.name, 'Sara Ahmed Siddiqui');
  assert.equal(updateRes.body.student.department, 'Software Engineering');
  assert.equal(updateRes.body.student.rollNumber, '02-131232-001');
});

test('DELETE /api/students/:id deletes a student and removes it from list', async () => {
  const handler = await createTestHandler();

  const createRes = await invokeHandler(handler, 'POST', '/api/students', {
    rollNumber: '02-131232-002',
    name: 'Bilal Raza',
    email: 'bilal@student.bahria.edu.pk',
    department: 'Software Engineering'
  });
  const { student } = createRes.body;

  const delRes = await invokeHandler(handler, 'DELETE', `/api/students/${student.id}`);
  assert.equal(delRes.status, 200);

  const listRes = await invokeHandler(handler, 'GET', '/api/students');
  assert.equal(listRes.body.students.length, 0);
});
