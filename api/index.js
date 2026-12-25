'use strict';

const { app } = require('@azure/functions');
const { TableClient } = require('@azure/data-tables');
const { actions: ai, workflowSpec } = require('./coach');
const { randomBytes, createHash, scrypt, timingSafeEqual } = require('node:crypto');
const derive = require('node:util').promisify(scrypt);

const TOTAL = 48;
const LESSONS = 12;
const table = TableClient.fromConnectionString(process.env.AzureWebJobsStorage, 'CourseAccounts');
const hash = value => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const passwordKey = (password, salt) => derive(password, salt, 64, {
  N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024
});
let ready;

class Notice extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function get(partition, key) {
  try {
    return await table.getEntity(partition, key);
  } catch (error) {
    if (error.statusCode !== 404) throw error;
    return null;
  }
}

// Conditional writes protect progress and simultaneous phone/desktop sessions.
async function change(partitionKey, rowKey, edit) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await get(partitionKey, rowKey);
    const values = edit(row);
    if (!values) return row;
    const next = { partitionKey, rowKey, ...values };
    try {
      if (row) await table.updateEntity(next, 'Merge', { etag: row.etag });
      else await table.createEntity(next);
      return { ...row, ...values };
    } catch (error) {
      if (![409, 412].includes(error.statusCode)) throw error;
    }
  }
  throw new Notice(503, 'Saving is busy. Please try again in a moment.');
}

async function limit(key, maximum, minutes, message, cost = 1) {
  await change('limits', key, row => {
    const now = Date.now();
    if (!row || now >= row.until) return { count: cost, until: now + minutes * 60000 };
    if (row.count + cost > maximum) {
      throw new Notice(429, message || `Too many attempts. Try again in ${Math.ceil((row.until - now) / 60000)} min.`);
    }
    return { count: row.count + cost };
  });
}

function active(row) {
  return row ? JSON.parse(row.sessions).filter(s => s.until > Date.now()) : [];
}

async function enter(action, { name, password }) {
  if (typeof name !== 'string' || !/^[a-zA-Z0-9_]{3,24}$/.test(name) ||
      typeof password !== 'string' || password.trim().length < 6 || password.length > 128) {
    throw new Notice(400, 'Use a username of 3–24 letters, numbers or underscores and a password of 6–128 characters.');
  }
  const id = hash(name.toLowerCase());
  const token = secret();
  const session = { id: hash(token), until: Date.now() + 90 * 86400000 };
  let saved;
  if (action === 'register') {
    await limit('registrations', 20, 60);
    const salt = secret();
    const verifier = (await passwordKey(password, salt)).toString('hex');
    saved = await change('learners', id, row => {
      if (row) throw new Notice(409, 'That username is taken. Sign in if it is yours, or choose another.');
      return { name, salt, verifier, completed: 0, sessions: JSON.stringify([session]) };
    });
  } else {
    await limit('signins', 80, 5);
    const row = await get('learners', id);
    if (row) await limit(id, 10, 5);
    const actual = await passwordKey(password, row ? row.salt : secret());
    if (!row || !timingSafeEqual(actual, Buffer.from(row.verifier, 'hex'))) {
      throw new Notice(401, 'The username or password does not match. Check both and try again.');
    }
    saved = await change('learners', id, current => ({
      sessions: JSON.stringify([...active(current).slice(-5), session])
    }));
  }
  return { token: `${id}.${token}`, name: saved.name, completed: saved.completed, notebook: JSON.parse(saved.notebook || '{}') };
}

async function account(action, auth, body, context) {
  const { step } = body;
  const match = /^Bearer ([0-9a-f]{64})\.([A-Za-z0-9_-]{43})$/.exec(auth || '');
  const expired = new Notice(401, 'Please sign in again. Your saved steps are still here.');
  if (!match) throw expired;
  const sid = hash(match[2]);
  const editing = action === 'saveWorkflow' || action === 'removeWorkflow';
  const saved = await change('learners', match[1], row => {
    const sessions = active(row);
    if (!sessions.some(s => s.id === sid)) throw expired;
    if (action === 'logout') return { sessions: JSON.stringify(sessions.filter(s => s.id !== sid)) };
    if (editing) {
      const list = JSON.parse(row.workflows || '[]');
      const index = list.findIndex(item => item.id === body.id);
      if (body.id !== undefined && (index < 0 || body.version !== list[index].version)) {
        throw new Notice(409, 'This workflow changed on another device. Reopen My workflows before editing.');
      }
      if (action === 'removeWorkflow') {
        if (index < 0) throw new Notice(400, 'Choose a saved workflow to remove.');
        list.splice(index, 1);
      } else {
        const spec = workflowSpec(body.workflow);
        if (!spec) throw new Notice(400, 'Give the workflow a name, a job and a rule for when to stop.');
        if (index < 0 && list.length >= 12) throw new Notice(400, 'You have 12 workflows. Remove one before adding another.');
        const item = { ...spec, id: body.id ?? randomBytes(12).toString('hex'), version: (list[index]?.version || 0) + 1 };
        if (index < 0) list.push(item);
        else list[index] = item;
      }
      const workflows = JSON.stringify(list);
      if (workflows.length > 30000) throw new Notice(400, 'Please shorten your saved instructions.');
      return { workflows };
    }
    if (action === 'saveNote') {
      const note = typeof body.text === 'string' ? body.text.trim() : '';
      if (!Number.isInteger(body.lesson) || body.lesson < 1 || body.lesson > LESSONS || !note || note.length > 1200) {
        throw new Notice(400, 'Write a shorter note.');
      }
      return { notebook: JSON.stringify({ ...JSON.parse(row.notebook || '{}'), [body.lesson]: note }) };
    }
    if (action === 'progress') {
      if (!Number.isInteger(step) || step < 1 || step > TOTAL || step > row.completed + 1) {
        throw new Notice(409, 'Your other device may be ahead. Reopen the course and try again.');
      }
      if (step > row.completed) return { completed: step };
    }
    return null;
  });
  const result = { name: saved.name, completed: saved.completed, notebook: JSON.parse(saved.notebook || '{}') };
  if (editing || action === 'workflows') result.workflows = JSON.parse(saved.workflows || '[]');
  const job = ai[action];
  if (job) {
    const input = job.prepare(body);
    if (!input) throw new Notice(400, 'That message is empty or too long. Shorten it and try again.');
    if (!process.env.COURSE_AI_ORIGIN) throw new Notice(503, 'Live AI is switched off at the moment. You can still read the lessons.');
    // Reserve each attempt before inference, including timeouts. Registration cannot reset the shared cap.
    const [kind, minute, day, shared] = job.words ? ['words', 40, 400, 6000] : ['coach', 20, 150, 1500];
    await limit(`${kind}-minute-${match[1]}`, minute, 1, 'That was quick. Wait a minute, then try again.', job.cost);
    await limit(`${kind}-day-${match[1]}`, day, 1440, 'You have used today’s live AI. Come back tomorrow, or practise in ChatGPT.', job.cost);
    await limit(`${kind}-shared`, shared, 31 * 1440, 'This course has used its AI allowance for the month. You can still practise in ChatGPT.', job.cost);
    try {
      result[job.field] = await job.run(input);
    } catch (error) {
      context.error('AI request failed', action, error.name, error.status, error.code, error.reason);
      if (error.status === 429) throw new Notice(429, 'The AI service is busy. Try again in a minute.');
      if (error.status === 400) throw new Notice(400, 'AI could not answer that. Try different words.');
      throw new Notice(503, 'No complete reply came back. Try again.');
    }
  }
  return result;
}

app.http('course', {
  route: 'course/{action}', methods: ['POST'], authLevel: 'anonymous',
  async handler(request, context) {
    const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    try {
      const { action } = request.params;
      if (!['register', 'login', 'me', 'progress', 'logout', 'saveNote', 'workflows', 'saveWorkflow', 'removeWorkflow'].includes(action) &&
          !Object.hasOwn(ai, action)) {
        throw new Notice(404, 'Unknown request.');
      }
      const maxBytes = Object.hasOwn(ai, action) ? ai[action].bytes || 12000 : ['saveWorkflow', 'saveNote'].includes(action) ? 6000 : 2048;
      if (!request.headers.get('content-type')?.startsWith('application/json') ||
          Number(request.headers.get('content-length')) > maxBytes) {
        throw new Notice(400, 'Invalid request.');
      }
      const text = await request.text();
      let body;
      try { body = JSON.parse(text); } catch { throw new Notice(400, 'Invalid request.'); }
      if (!body || typeof body !== 'object' || Buffer.byteLength(text) > maxBytes) throw new Notice(400, 'Invalid request.');
      ready ??= table.createTable().catch(error => { ready = undefined; throw error; });
      await ready;
      const jsonBody = ['login', 'register'].includes(action)
        ? await enter(action, body)
        : await account(action, request.headers.get('authorization'), body, context);
      return { status: 200, headers, jsonBody };
    } catch (error) {
      if (error instanceof Notice) return { status: error.status, headers, jsonBody: { error: error.message } };
      context.error('Course storage error', error.code, error.statusCode);
      return { status: 503, headers, jsonBody: { error: 'The course could not reach storage. Please try again.' } };
    }
  }
});
