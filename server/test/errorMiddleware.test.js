import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import errorMiddleware from '../src/middleware/errorMiddleware.js';
import localeMiddleware from '../src/middleware/localeMiddleware.js';
import { localizeAssistantAnswer } from '../src/services/assistantLocalization.js';
import { formatApiError, shouldRetryRequest } from '../../frontend/src/utils/errorHandling.js';

const invoke = (error) => {
  const result = {};
  const response = {
    headersSent: false,
    status(code) {
      result.status = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  errorMiddleware(error, { method: 'GET', originalUrl: '/api/test' }, response, () => {});
  return result;
};

test('central error middleware preserves client error status and response shape', () => {
  for (const [status, message] of [[400, 'Invalid request.'], [401, 'Authentication required.'], [403, 'Forbidden.'], [404, 'Missing resource.']]) {
    const result = invoke(Object.assign(new Error(message), { status }));
    assert.equal(result.status, status);
    assert.deepEqual(result.body, { success: false, message });
  }
});

test('central error middleware maps validation and duplicate database errors', () => {
  const validation = new mongoose.Error.ValidationError();
  validation.addError('name', new mongoose.Error.ValidatorError({ message: 'Name is required.' }));
  assert.deepEqual(invoke(validation), { status: 400, body: { success: false, message: 'Name is required.' } });

  const duplicate = Object.assign(new Error('E11000 duplicate key error'), { code: 11000 });
  assert.deepEqual(invoke(duplicate), { status: 409, body: { success: false, message: 'A record with the provided unique value already exists.' } });
});

test('central error middleware hides unexpected database details and production stack traces', () => {
  const result = invoke(Object.assign(new Error('connection string and credentials'), { name: 'MongoServerError' }));
  assert.deepEqual(result, { status: 500, body: { success: false, message: 'An unexpected server error occurred. Please try again later.' } });
  assert.equal('stack' in result.body, false);
});

test('locale middleware translates API messages and preserves structured response data', () => {
  const result = { headers: {} };
  const response = {
    statusCode: 409,
    set(name, value) {
      result.headers[name] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  const request = { headers: { 'x-language': 'am' } };

  localeMiddleware(request, response, () => {
    response.status(409).json({
      success: false,
      message: 'Request not found.',
      data: { requestCode: 'REQ-104', status: 'pending' },
    });
  });

  assert.equal(request.language, 'am');
  assert.equal(result.headers['Content-Language'], 'am');
  assert.equal(result.body.message, 'ጥያቄው አልተገኘም።');
  assert.deepEqual(result.body.data, { requestCode: 'REQ-104', status: 'pending' });

  let assetResponse;
  const assetRes = {
    statusCode: 400,
    set() { return this; },
    json(body) { assetResponse = body; return this; },
  };
  localeMiddleware({ headers: { 'x-language': 'am' } }, assetRes, () => {
    assetRes.json({ success: false, message: 'Requester signature is required.', data: { assetTag: 'AST-010' } });
  });
  assert.equal(assetResponse.message, 'የጠያቂው ፊርማ ያስፈልጋል።');

  let attachmentResponse;
  const attachmentRes = {
    statusCode: 413,
    set() { return this; },
    json(body) { attachmentResponse = body; return this; },
  };
  localeMiddleware({ headers: { 'x-language': 'am' } }, attachmentRes, () => {
    attachmentRes.json({ success: false, message: 'Attachments must be 15 MB or smaller.' });
  });
  assert.equal(attachmentResponse.message, 'የተያያዙ ፋይሎች 15 MB ወይም ከዚያ በታች መሆን አለባቸው።');
  assert.deepEqual(assetResponse.data, { assetTag: 'AST-010' });
});

test('locale middleware leaves English responses unchanged', () => {
  let body;
  const response = {
    statusCode: 400,
    set() { return this; },
    json(value) { body = value; return this; },
  };

  localeMiddleware({ headers: { 'x-language': 'en' } }, response, () => {
    response.json({ success: false, message: 'Request not found.' });
  });

  assert.deepEqual(body, { success: false, message: 'Request not found.' });
});

test('locale middleware translates password-reset responses for Amharic requests', () => {
  let body;
  const response = {
    statusCode: 200,
    set() { return this; },
    json(value) { body = value; return this; },
  };

  localeMiddleware({ headers: { 'x-language': 'am' } }, response, () => {
    response.json({
      success: true,
      message: 'If an active university account matches that email, password reset instructions have been sent.',
    });
  });

  assert.equal(body.message, 'ከዚያ ኢሜይል ጋር የሚዛመድ ንቁ የዩኒቨርሲቲ መለያ ካለ፣ የይለፍ ቃል ማስጀመሪያ መመሪያዎች ተልከዋል።');
});

test('Amharic assistant responses translate verified labels and preserve request identifiers', () => {
  const englishAnswer = 'Fact: 2 pending approvals are waiting for REQ-2026-104. Recommendation: review each request.';
  const amharicAnswer = localizeAssistantAnswer(englishAnswer, 'am');

  assert.match(amharicAnswer, /እውነታ፦/);
  assert.match(amharicAnswer, /ምክር፦/);
  assert.match(amharicAnswer, /REQ-2026-104/);
  assert.equal(localizeAssistantAnswer(englishAnswer, 'en'), englishAnswer);
});

test('frontend error formatter keeps useful business messages and retries transient requests', () => {
  const unavailable = formatApiError({ response: { status: 409, data: { message: 'Only 55 units are currently available.' } } });
  assert.equal(unavailable, 'Only 55 units are currently available.');

  const inactive = formatApiError({ response: { status: 403, data: { message: 'Your account is inactive.' } } });
  assert.equal(inactive, 'Your account is inactive.');

  const denied = formatApiError({ response: { status: 403, data: { message: 'You are not authorized to approve requests from this department.' } } });
  assert.equal(denied, 'You are not authorized to approve requests from this department.');

  assert.equal(shouldRetryRequest({ code: 'ECONNABORTED' }), true);
  assert.equal(shouldRetryRequest({ response: { status: 500 } }), true);
  assert.equal(shouldRetryRequest({ response: { status: 409 } }), false);
});

test('frontend error formatter localizes generic errors using the saved language', () => {
  const previousStorage = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => 'am' };

  try {
    assert.equal(
      formatApiError({ response: { status: 404, data: { message: 'The requested resource could not be found.' } } }),
      'የተጠየቀው መረጃ አልተገኘም።',
    );
  } finally {
    if (previousStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousStorage;
  }
});
