import assert from 'node:assert/strict';
import test from 'node:test';
import { sendAfroMessageSms, sendAfroMessageTestSms } from '../src/services/afroMessageSms.js';

const configKeys = ['AFROMESSAGE_TOKEN', 'AFROMESSAGE_SENDER', 'AFROMESSAGE_IDENTIFIER_ID', 'DEFAULT_PHONE'];

const runWithConfig = async (config, action) => {
  const previousValues = Object.fromEntries(configKeys.map((key) => [key, process.env[key]]));
  for (const key of configKeys) {
    if (config[key] === undefined) delete process.env[key];
    else process.env[key] = config[key];
  }
  try {
    return await action();
  } finally {
    for (const key of configKeys) {
      if (previousValues[key] === undefined) delete process.env[key];
      else process.env[key] = previousValues[key];
    }
  }
};

test('AfroMessage sends only to/message by default and adds optional sender settings when configured', { concurrency: false }, async () => {
  const originalFetch = globalThis.fetch;
  let requestUrl;
  let requestOptions;
  globalThis.fetch = async (url, options) => {
    requestUrl = String(url);
    requestOptions = options;
    return {
      ok: true,
      status: 200,
      text: async () => '{"acknowledge":"success","messageId":"sms-123"}',
    };
  };

  try {
    const result = await runWithConfig({
      AFROMESSAGE_TOKEN: 'server-only-token',
      AFROMESSAGE_SENDER: '',
      AFROMESSAGE_IDENTIFIER_ID: '',
      DEFAULT_PHONE: '+251960886793',
    }, () => sendAfroMessageTestSms());

    assert.equal(requestUrl, 'https://api.afromessage.com/api/send');
    assert.equal(requestOptions.method, 'POST');
    assert.equal(requestOptions.headers.Authorization, 'Bearer server-only-token');
    assert.deepEqual(JSON.parse(requestOptions.body), {
      to: '+251960886793',
      message: 'BDU Smart Store test SMS: AfroMessage integration is working.',
    });
    assert.equal(result.accepted, true);
    assert.equal(result.recipient, '+251960886793');
    assert.deepEqual(result.providerResponse, { acknowledge: 'success', messageId: 'sms-123' });

    await runWithConfig({
      AFROMESSAGE_TOKEN: 'server-only-token',
      AFROMESSAGE_SENDER: 'BDU',
      AFROMESSAGE_IDENTIFIER_ID: '42',
      DEFAULT_PHONE: '+251960886793',
    }, () => sendAfroMessageSms({ to: '+251960886793', message: 'Configured sender test' }));
    assert.deepEqual(JSON.parse(requestOptions.body), {
      to: '+251960886793',
      message: 'Configured sender test',
      from: 'BDU',
      identifierId: '42',
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('AfroMessage provider errors preserve the response and missing configuration fails before fetch', { concurrency: false }, async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    text: async () => '{"error":"invalid token"}',
  });

  try {
    const result = await runWithConfig({
      AFROMESSAGE_TOKEN: 'invalid-test-token',
      AFROMESSAGE_SENDER: '',
      AFROMESSAGE_IDENTIFIER_ID: '',
      DEFAULT_PHONE: '+251960886793',
    }, () => sendAfroMessageSms({ to: '+251960886793', message: 'Test' }));
    assert.equal(result.accepted, false);
    assert.equal(result.providerStatus, 401);
    assert.deepEqual(result.providerResponse, { error: 'invalid token' });

    await assert.rejects(
      runWithConfig({
        AFROMESSAGE_TOKEN: '',
        AFROMESSAGE_SENDER: '',
        AFROMESSAGE_IDENTIFIER_ID: '',
        DEFAULT_PHONE: '+251960886793',
      }, () => sendAfroMessageSms({ to: '+251960886793', message: 'Test' })),
      { statusCode: 503, message: /AFROMESSAGE_TOKEN/ }
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
