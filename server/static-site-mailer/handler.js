'use strict';

/**
 * Contact-form mailer for chaselawflorida.com (AWS Lambda + API Gateway + SES).
 *
 * Replaces the original handler, which:
 *  - printed "undefined" for the last name (typo `lasttname`),
 *  - returned Access-Control-Allow-Origin for the apex domain only, so browsers
 *    on https://www.chaselawflorida.com could not read the response (visitors
 *    saw an error even when the email was sent),
 *  - had no validation, size limits or spam handling, and returned raw SES
 *    error messages to the browser.
 *
 * Configuration (environment variables, never hard-code secrets):
 *   MAIL_FROM        verified SES sender identity
 *   MAIL_TO          recipient inbox (confirm with the firm)
 *   ALLOWED_ORIGINS  comma-separated list of site origins
 *   RECAPTCHA_SECRET     Google reCAPTCHA v3 secret key; blank turns the check off
 *   RECAPTCHA_MIN_SCORE  0.0 (bot) to 1.0 (human); default 0.3
 *
 * Form contents are never logged.
 */

const DEFAULT_ORIGINS = 'https://www.chaselawflorida.com,https://chaselawflorida.com';
const MAX_BODY_BYTES = 16000; // leaves room for the reCAPTCHA token
const LIMITS = { firstname: 100, lastname: 100, email: 254, msg: 2000 };
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;
const RECAPTCHA_URL = 'https://www.google.com/recaptcha/api/siteverify';
const RECAPTCHA_ACTION = 'contact';
const RECAPTCHA_TIMEOUT_MS = 3000;
const SUBJECT = 'Consultation request from chaselawflorida.com';

// Remove control characters (except newline/tab in multi-line text).
function clean(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}

function singleLine(value) {
  return clean(value).replace(/[\r\n\t]+/g, ' ');
}

function validate(input) {
  const data = {
    firstname: singleLine(input.firstname),
    lastname: singleLine(input.lastname),
    email: singleLine(input.email),
    msg: clean(input.msg).replace(/\r\n?/g, '\n'),
  };
  const errors = {};
  for (const field of ['firstname', 'lastname', 'email']) {
    if (!data[field]) errors[field] = 'required';
  }
  for (const [field, max] of Object.entries(LIMITS)) {
    if (data[field].length > max) errors[field] = 'too_long';
  }
  if (data.email && !errors.email && !EMAIL_RE.test(data.email)) errors.email = 'invalid';
  return { data, errors };
}

function buildEmail(data, { from, to }) {
  const text = [
    `Name: ${data.firstname} ${data.lastname}`,
    `Email: ${data.email}`,
    '',
    'Message:',
    data.msg || '(none provided)',
    '',
    '--',
    'Sent from the contact form on chaselawflorida.com',
  ].join('\n');

  return {
    Source: from,
    Destination: { ToAddresses: [to] },
    ReplyToAddresses: [data.email],
    Message: {
      Subject: { Charset: 'UTF-8', Data: SUBJECT },
      Body: { Text: { Charset: 'UTF-8', Data: text } },
    },
  };
}

function getHeader(headers, name) {
  if (!headers) return '';
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name);
  return key ? String(headers[key]) : '';
}

async function googleVerify(secret, token) {
  const res = await fetch(RECAPTCHA_URL, {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(RECAPTCHA_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * Returns '' to accept, or a short reason to reject.
 * If Google is unreachable or our secret is wrong, the submission is accepted
 * and the problem logged: losing a real inquiry is worse than one spam email.
 */
async function captchaProblem(token, { secret, minScore, hosts, verify, log }) {
  if (!token) return 'missing_token';
  let result;
  try {
    result = await verify(secret, token);
  } catch (err) {
    log.error('recaptcha unavailable, accepting submission:', (err && err.name) || 'unknown');
    return '';
  }
  if (!result || result.success !== true) {
    const codes = (result && result['error-codes']) || [];
    if (codes.some((c) => c === 'invalid-input-secret' || c === 'missing-input-secret')) {
      log.error('recaptcha misconfigured (secret key), accepting submission');
      return '';
    }
    return 'invalid_token';
  }
  if (result.action !== RECAPTCHA_ACTION) return 'wrong_action';
  if (!hosts.includes(result.hostname)) return 'wrong_hostname';
  if (!(result.score >= minScore)) return 'low_score';
  return '';
}

let sesClient;
async function sesSend(params) {
  // Provided by the Node.js 18+ Lambda runtimes (AWS SDK v3).
  const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');
  sesClient = sesClient || new SESClient({});
  return sesClient.send(new SendEmailCommand(params));
}

function createHandler({ send = sesSend, verify = googleVerify, env = process.env, log = console } = {}) {
  const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const hosts = allowed.map((o) => new URL(o).hostname);
  const secret = (env.RECAPTCHA_SECRET || '').trim();
  const parsedScore = Number.parseFloat(env.RECAPTCHA_MIN_SCORE);
  const minScore = parsedScore >= 0 && parsedScore <= 1 ? parsedScore : 0.3;

  return async function handler(event = {}) {
    const origin = getHeader(event.headers, 'origin');

    const respond = (statusCode, body) => {
      const headers = {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        Vary: 'Origin',
      };
      if (allowed.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
      return { statusCode, headers, body: JSON.stringify(body) };
    };

    if (event.httpMethod === 'OPTIONS') return respond(204, {});
    if (!allowed.includes(origin)) return respond(403, { ok: false, error: 'forbidden' });

    let raw = event.body || '';
    if (event.isBase64Encoded) raw = Buffer.from(raw, 'base64').toString('utf8');
    if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) {
      return respond(413, { ok: false, error: 'too_large' });
    }

    let input;
    try {
      input = JSON.parse(raw);
    } catch (_) {
      return respond(400, { ok: false, error: 'invalid_json' });
    }
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return respond(400, { ok: false, error: 'invalid_body' });
    }

    // Honeypot: real visitors never see this field. Accept silently, send nothing.
    if (clean(input.website)) return respond(200, { ok: true });

    const { data, errors } = validate(input);
    if (Object.keys(errors).length) {
      return respond(422, { ok: false, error: 'validation', fields: errors });
    }

    if (secret) {
      const problem = await captchaProblem(clean(input.recaptchaToken), { secret, minScore, hosts, verify, log });
      if (problem) {
        log.error('recaptcha rejected:', problem);
        return respond(403, { ok: false, error: 'captcha' });
      }
    }

    if (!env.MAIL_FROM || !env.MAIL_TO) {
      log.error('mailer misconfigured: MAIL_FROM or MAIL_TO is not set');
      return respond(500, { ok: false, error: 'server_error' });
    }

    try {
      await send(buildEmail(data, { from: env.MAIL_FROM, to: env.MAIL_TO }));
    } catch (err) {
      // Log only the error type, never the submission.
      log.error('mailer send failed:', (err && (err.name || err.code)) || 'unknown');
      return respond(502, { ok: false, error: 'send_failed' });
    }

    return respond(200, { ok: true });
  };
}

module.exports = {
  staticSiteMailer: createHandler(),
  createHandler,
  validate,
  buildEmail,
};
