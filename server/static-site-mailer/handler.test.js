'use strict';

// Run with: node --test server/static-site-mailer/   (Node 18+; no dependencies)
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHandler } = require('./handler');

const WWW = 'https://www.chaselawflorida.com';
const APEX = 'https://chaselawflorida.com';
const env = { MAIL_FROM: 'from@example.com', MAIL_TO: 'to@example.com' };
const silent = { error() {} };

function setup(sendImpl) {
  const sent = [];
  const send = sendImpl || (async (p) => { sent.push(p); return { MessageId: 'x' }; });
  return { sent, handler: createHandler({ send, env, log: silent }) };
}

const event = (body, origin = WWW, extra = {}) => ({
  httpMethod: 'POST',
  headers: { origin },
  body: typeof body === 'string' ? body : JSON.stringify(body),
  ...extra,
});

const valid = { firstname: 'Ana', lastname: 'Lopez', email: 'ana@example.com', msg: 'Closing question' };

test('valid submission from www sends one email and allows www origin', async () => {
  const { sent, handler } = setup();
  const res = await handler(event(valid));
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Access-Control-Allow-Origin'], WWW);
  assert.equal(res.headers.Vary, 'Origin');
  assert.equal(sent.length, 1);
  const p = sent[0];
  assert.equal(p.Source, env.MAIL_FROM);
  assert.deepEqual(p.Destination.ToAddresses, [env.MAIL_TO]);
  assert.deepEqual(p.ReplyToAddresses, ['ana@example.com']);
  assert.match(p.Message.Body.Text.Data, /Name: Ana Lopez/);
  assert.doesNotMatch(p.Message.Body.Text.Data, /undefined/);
});

test('apex origin is also allowed', async () => {
  const { handler } = setup();
  const res = await handler(event(valid, APEX));
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['Access-Control-Allow-Origin'], APEX);
});

test('unknown origin is rejected without sending', async () => {
  const { sent, handler } = setup();
  const res = await handler(event(valid, 'https://evil.example'));
  assert.equal(res.statusCode, 403);
  assert.equal(res.headers['Access-Control-Allow-Origin'], undefined);
  assert.equal(sent.length, 0);
});

test('header lookup is case-insensitive', async () => {
  const { handler } = setup();
  const res = await handler({ httpMethod: 'POST', headers: { Origin: WWW }, body: JSON.stringify(valid) });
  assert.equal(res.statusCode, 200);
});

test('message is optional', async () => {
  const { sent, handler } = setup();
  const res = await handler(event({ ...valid, msg: '' }));
  assert.equal(res.statusCode, 200);
  assert.match(sent[0].Message.Body.Text.Data, /\(none provided\)/);
});

test('missing required fields and bad email return 422 without sending', async () => {
  const { sent, handler } = setup();
  const res = await handler(event({ firstname: '', lastname: 'X', email: 'not-an-email' }));
  assert.equal(res.statusCode, 422);
  const body = JSON.parse(res.body);
  assert.equal(body.fields.firstname, 'required');
  assert.equal(body.fields.email, 'invalid');
  assert.equal(sent.length, 0);
});

test('header injection via newline in email is rejected', async () => {
  const { sent, handler } = setup();
  const res = await handler(event({ ...valid, email: 'a@example.com\r\nBcc: x@example.com' }));
  assert.equal(res.statusCode, 422);
  assert.equal(sent.length, 0);
});

test('overlong fields are rejected', async () => {
  const { handler } = setup();
  const res = await handler(event({ ...valid, msg: 'x'.repeat(2001) }));
  assert.equal(res.statusCode, 422);
  assert.equal(JSON.parse(res.body).fields.msg, 'too_long');
});

test('oversized body is rejected', async () => {
  const { handler } = setup();
  const res = await handler(event({ ...valid, msg: 'x'.repeat(20000) }));
  assert.equal(res.statusCode, 413);
});

test('malformed JSON returns 400', async () => {
  const { handler } = setup();
  assert.equal((await handler(event('{nope'))).statusCode, 400);
  assert.equal((await handler(event('[1,2]'))).statusCode, 400);
  assert.equal((await handler(event('null'))).statusCode, 400);
});

test('honeypot submissions are accepted silently and not sent', async () => {
  const { sent, handler } = setup();
  const res = await handler(event({ ...valid, website: 'http://spam.example' }));
  assert.equal(res.statusCode, 200);
  assert.equal(sent.length, 0);
});

test('provider failure returns 502 without leaking details or form data to logs', async () => {
  const logged = [];
  const handler = createHandler({
    env,
    send: async () => { const e = new Error('Email address is not verified: secret detail'); e.name = 'MessageRejected'; throw e; },
    log: { error: (...a) => logged.push(a.join(' ')) },
  });
  const res = await handler(event(valid));
  assert.equal(res.statusCode, 502);
  assert.doesNotMatch(res.body, /secret detail/);
  assert.equal(logged.length, 1);
  assert.doesNotMatch(logged[0], /ana@example.com|Ana|Lopez|Closing/);
});

test('missing configuration returns 500', async () => {
  const handler = createHandler({ env: {}, send: async () => {}, log: silent });
  const res = await handler(event(valid));
  assert.equal(res.statusCode, 500);
});

test('base64-encoded bodies are decoded', async () => {
  const { sent, handler } = setup();
  const body = Buffer.from(JSON.stringify(valid)).toString('base64');
  const res = await handler(event(body, WWW, { isBase64Encoded: true }));
  assert.equal(res.statusCode, 200);
  assert.equal(sent.length, 1);
});

// --- reCAPTCHA --------------------------------------------------------------
const good = { success: true, action: 'contact', hostname: 'www.chaselawflorida.com', score: 0.9 };

function captchaSetup(result, extraEnv = {}) {
  const sent = [];
  const logged = [];
  const calls = [];
  const handler = createHandler({
    env: { ...env, RECAPTCHA_SECRET: 'top-secret', ...extraEnv },
    send: async (p) => { sent.push(p); },
    verify: async (secret, token) => { calls.push([secret, token]); if (result instanceof Error) throw result; return result; },
    log: { error: (...a) => logged.push(a.join(' ')) },
  });
  return { handler, sent, logged, calls };
}
const withToken = { ...valid, recaptchaToken: 'tok' };

test('recaptcha: off when no secret is set, token ignored', async () => {
  const { handler, sent, calls } = captchaSetup(good, { RECAPTCHA_SECRET: '' });
  assert.equal((await handler(event(valid))).statusCode, 200);
  assert.equal((await handler(event(withToken))).statusCode, 200);
  assert.equal(sent.length, 2);
  assert.equal(calls.length, 0);
});

test('recaptcha: good token is accepted and never emailed', async () => {
  const { handler, sent, calls } = captchaSetup(good);
  assert.equal((await handler(event(withToken))).statusCode, 200);
  assert.deepEqual(calls, [['top-secret', 'tok']]);
  assert.equal(sent.length, 1);
  assert.doesNotMatch(JSON.stringify(sent[0]), /tok"|top-secret/);
});

test('recaptcha: bad results are rejected without sending', async () => {
  const cases = [
    [{ ...good, score: 0.1 }, 'low_score'],
    [{ ...good, score: undefined }, 'low_score'],
    [{ ...good, action: 'login' }, 'wrong_action'],
    [{ ...good, hostname: 'evil.example' }, 'wrong_hostname'],
    [{ success: false, 'error-codes': ['timeout-or-duplicate'] }, 'invalid_token'],
  ];
  for (const [result, reason] of cases) {
    const { handler, sent, logged } = captchaSetup(result);
    const res = await handler(event(withToken));
    assert.equal(res.statusCode, 403, reason);
    assert.equal(JSON.parse(res.body).error, 'captcha');
    assert.equal(res.headers['Access-Control-Allow-Origin'], WWW);
    assert.match(logged[0], new RegExp(reason));
    assert.doesNotMatch(logged.join(' '), /ana@example|Lopez|top-secret/);
    assert.equal(sent.length, 0);
  }
});

test('recaptcha: missing token is rejected without calling Google', async () => {
  const { handler, sent, calls } = captchaSetup(good);
  assert.equal((await handler(event(valid))).statusCode, 403);
  assert.equal(calls.length + sent.length, 0);
});

test('recaptcha: Google outage or wrong secret still delivers the inquiry', async () => {
  for (const r of [new Error('down'), { success: false, 'error-codes': ['invalid-input-secret'] }]) {
    const { handler, sent, logged } = captchaSetup(r);
    assert.equal((await handler(event(withToken))).statusCode, 200);
    assert.equal(sent.length, 1);
    assert.equal(logged.length, 1);
  }
});

test('recaptcha: minimum score is configurable and falls back safely', async () => {
  const mid = { ...good, score: 0.5 };
  assert.equal((await captchaSetup(mid, { RECAPTCHA_MIN_SCORE: '0.7' }).handler(event(withToken))).statusCode, 403);
  assert.equal((await captchaSetup(mid, { RECAPTCHA_MIN_SCORE: 'abc' }).handler(event(withToken))).statusCode, 200);
});
