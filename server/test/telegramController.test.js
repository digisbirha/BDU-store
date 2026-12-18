import assert from 'node:assert/strict';
import test from 'node:test';
import TelegramLog from '../src/models/TelegramLog.js';
import { getTelegramLogs, sendTelegram } from '../src/controllers/telegramController.js';

const configKeys = ['TELEGRAM_BOT_TOKEN', 'TELEGRAM_DEFAULT_CHAT_ID', 'TELEGRAM_CHAT_ID'];

const withSetup = async (action) => {
  const previousEnvironment = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  const originalCreate = TelegramLog.create;
  const originalFind = TelegramLog.find;
  for (const [key, value] of Object.entries({
    TELEGRAM_BOT_TOKEN: '123456:unit-test-token',
    TELEGRAM_DEFAULT_CHAT_ID: '123456789',
    TELEGRAM_CHAT_ID: '',
  })) process.env[key] = value;

  try {
    await action();
  } finally {
    globalThis.fetch = originalFetch;
    TelegramLog.create = originalCreate;
    TelegramLog.find = originalFind;
    for (const key of configKeys) {
      if (previousEnvironment[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnvironment[key];
    }
  }
};

const mockResponse = () => ({
  statusCode: 200,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

test('Telegram send calls Bot API, stores sent log, and returns the exact provider JSON', { concurrency: false }, async () => {
  await withSetup(async () => {
    const savedLogs = [];
    let requestUrl;
    let requestOptions;
    const telegramResponse = {
      ok: true,
      result: { message_id: 47, chat: { id: 123456789 }, text: 'Hello from BDU' },
    };
    TelegramLog.create = async (record) => { savedLogs.push(record); return record; };
    globalThis.fetch = async (url, options) => {
      requestUrl = String(url);
      requestOptions = options;
      return { ok: true, status: 200, text: async () => JSON.stringify(telegramResponse) };
    };

    const response = mockResponse();
    await sendTelegram({ body: { message: 'Hello from BDU' } }, response, (error) => { throw error; });

    assert.equal(requestUrl, 'https://api.telegram.org/bot123456:unit-test-token/sendMessage');
    assert.equal(requestOptions.method, 'POST');
    assert.equal(requestOptions.headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(requestOptions.body), {
      chat_id: '123456789',
      text: 'Hello from BDU',
    });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body, telegramResponse);
    assert.deepEqual(savedLogs[0], {
      chatId: '123456789',
      message: 'Hello from BDU',
      status: 'sent',
      messageId: '47',
      error: '',
      telegramResponse,
    });
  });
});

test('Telegram API rejection is returned unchanged and logged as failed', { concurrency: false }, async () => {
  await withSetup(async () => {
    let savedLog;
    const telegramResponse = { ok: false, error_code: 400, description: 'Bad Request: chat not found' };
    TelegramLog.create = async (record) => { savedLog = record; return record; };
    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      text: async () => JSON.stringify(telegramResponse),
    });

    const response = mockResponse();
    await sendTelegram({ body: { message: 'Test failure' } }, response, (error) => { throw error; });

    assert.equal(response.statusCode, 502);
    assert.deepEqual(response.body, telegramResponse);
    assert.equal(savedLog.status, 'failed');
    assert.equal(savedLog.error, 'Bad Request: chat not found');
    assert.deepEqual(savedLog.telegramResponse, telegramResponse);
  });
});

test('Telegram send validates and restricts chat IDs and message length before contacting the API', { concurrency: false }, async () => {
  await withSetup(async () => {
    let requestCount = 0;
    globalThis.fetch = async () => {
      requestCount += 1;
      return { ok: true, status: 200, text: async () => '{"ok":true}' };
    };

    const invalidChatResponse = mockResponse();
    await sendTelegram({ body: { chatId: '@someuser', message: 'Test' } }, invalidChatResponse, (error) => { throw error; });
    assert.equal(invalidChatResponse.statusCode, 400);

    const otherChatResponse = mockResponse();
    await sendTelegram({ body: { chatId: '987654321', message: 'Test' } }, otherChatResponse, (error) => { throw error; });
    assert.equal(otherChatResponse.statusCode, 403);

    const invalidMessageResponse = mockResponse();
    await sendTelegram({ body: { message: '   ' } }, invalidMessageResponse, (error) => { throw error; });
    assert.equal(invalidMessageResponse.statusCode, 400);
    assert.equal(requestCount, 0);
  });
});

test('Telegram logs query only the latest twenty records in descending order', { concurrency: false }, async () => {
  await withSetup(async () => {
    const records = Array.from({ length: 20 }, (_, index) => ({ _id: String(index) }));
    let sortOrder;
    let limit;
    TelegramLog.find = () => ({
      sort(value) { sortOrder = value; return this; },
      limit(value) { limit = value; return this; },
      lean: async () => records,
    });
    const response = mockResponse();
    await getTelegramLogs({}, response, (error) => { throw error; });
    assert.deepEqual(sortOrder, { createdAt: -1 });
    assert.equal(limit, 20);
    assert.deepEqual(response.body, { logs: records });
  });
});
