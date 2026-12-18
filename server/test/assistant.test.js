import assert from 'node:assert/strict';
import test from 'node:test';
import { answerFromFacts, responseModeGuidance, searchPublicWeb } from '../src/controllers/aiController.js';
import { ROLES } from '../src/config/roles.js';
import { REQUEST_STATUSES } from '../src/constants/statuses.js';

const requester = { role: ROLES.REQUESTER };
const requesterSnapshot = {
  attention: { total: 2 },
  activeRequests: [
    { requestCode: 'REQ-101', status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL },
    { requestCode: 'REQ-102', status: REQUEST_STATUSES.RETURNED_FOR_CORRECTION },
  ],
  requestHistory: [
    { requestCode: 'REQ-101', status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL },
    { requestCode: 'REQ-102', status: REQUEST_STATUSES.RETURNED_FOR_CORRECTION },
    { requestCode: 'REQ-099', status: REQUEST_STATUSES.COMPLETED },
    { requestCode: 'REQ-098', status: REQUEST_STATUSES.HEAD_REJECTED },
    { requestCode: 'REQ-097', status: REQUEST_STATUSES.CANCELLED },
  ],
  requestCounts: { total: 5, active: 2, completed: 1, cancelled: 1, rejected: 1, returnedForCorrection: 1 },
  requestsAwaitingApproval: [{ requestCode: 'REQ-101', status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL }],
  pendingApprovalRequests: [],
  reorderRecommendations: [],
};

test('requester summaries focus on their own requests', () => {
  const answer = answerFromFacts('Give me a summary of my dashboard.', requesterSnapshot, requester);

  assert.match(answer, /2 active/);
  assert.match(answer, /REQ-101/);
  assert.match(answer, /needs correction/);
  assert.doesNotMatch(answer, /low-stock/);
});

test('requester approval questions describe waiting requests without granting approval actions', () => {
  const answer = answerFromFacts('Which of my requests are waiting for approval?', requesterSnapshot, requester);

  assert.match(answer, /REQ-101/);
  assert.match(answer, /You do not approve these requests/);
  assert.match(answer, /My Requests/);
});

test('requester next-step answers prioritize returned requests', () => {
  const answer = answerFromFacts('What should I do next?', requesterSnapshot, requester);

  assert.match(answer, /REQ-102/);
  assert.match(answer, /review the recorded feedback/);
});

test('requester completed, rejected, and cancelled answers use request history', () => {
  const completed = answerFromFacts('How many requests have I completed?', requesterSnapshot, requester);
  const rejected = answerFromFacts('Were any of my requests rejected?', requesterSnapshot, requester);
  const cancelled = answerFromFacts('Do I have any cancelled requests?', requesterSnapshot, requester);

  assert.match(completed, /1 completed request/);
  assert.match(completed, /REQ-099/);
  assert.match(rejected, /1 rejected request/);
  assert.match(rejected, /REQ-098/);
  assert.match(cancelled, /1 cancelled request/);
  assert.match(cancelled, /REQ-097/);
});

test('staff approval answers keep the existing approval-queue behavior', () => {
  const answer = answerFromFacts('What approvals need action?', {
    attention: { total: 1 },
    pendingApprovalRequests: [{ requestCode: 'REQ-201', status: REQUEST_STATUSES.PENDING_HEAD_APPROVAL }],
    activeRequests: [],
  }, { role: ROLES.HEAD });

  assert.match(answer, /authorized approval queue/);
  assert.match(answer, /REQ-201/);
});

test('thinking mode requests a useful rationale without private chain-of-thought', () => {
  const guidance = responseModeGuidance('thinking');

  assert.match(guidance, /verified facts/i);
  assert.match(guidance, /next steps/i);
  assert.match(guidance, /Do not reveal private chain-of-thought/i);
});

test('deep research mode stays within authorized evidence and does not claim web search', () => {
  const guidance = responseModeGuidance('deep-research');

  assert.match(guidance, /authorized database facts/i);
  assert.match(guidance, /Distinguish facts from recommendations/i);
  assert.match(guidance, /Do not claim to search the public web/i);
});

test('public web mode requires supplied sources and avoids private workspace data', () => {
  const guidance = responseModeGuidance('web-search');

  assert.match(guidance, /supplied public search results/i);
  assert.match(guidance, /supplied titles and URLs/i);
  assert.match(guidance, /do not reveal or infer private workspace data/i);
});

test('public web search sends only the query to Brave and returns bounded safe sources', async () => {
  const originalApiKey = process.env.BRAVE_SEARCH_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.BRAVE_SEARCH_API_KEY = 'test-brave-key';
  let requestUrl;
  globalThis.fetch = async (input, options) => {
    requestUrl = new URL(input);
    assert.equal(options.method, undefined);
    assert.equal(options.body, undefined);
    assert.equal(options.headers['X-Subscription-Token'], 'test-brave-key');
    return {
      ok: true,
      json: async () => ({
        web: {
          results: [
            { title: 'Source 1', url: 'https://example.com/1', description: 'Public result 1' },
            { title: 'Source 2', url: 'https://example.com/2', description: 'Public result 2' },
            { title: 'Unsafe', url: 'javascript:alert(1)', description: 'Must be ignored' },
            { title: 'Source 4', url: 'https://example.com/4', description: 'Public result 4' },
            { title: 'Source 5', url: 'https://example.com/5', description: 'Public result 5' },
            { title: 'Source 6', url: 'https://example.com/6', description: 'Must be outside the result limit' },
          ],
        },
      }),
    };
  };

  try {
    const sources = await searchPublicWeb('public query only');
    assert.equal(requestUrl.searchParams.get('q'), 'public query only');
    assert.deepEqual([...requestUrl.searchParams.keys()].sort(), ['count', 'q', 'safesearch']);
    assert.equal(sources.length, 4);
    assert.ok(sources.every((source) => source.url.startsWith('https://')));
    assert.ok(sources.every((source) => !source.url.includes('example.com/6')));
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.BRAVE_SEARCH_API_KEY;
    else process.env.BRAVE_SEARCH_API_KEY = originalApiKey;
  }
});

test('standard mode adds no extra response instructions', () => {
  assert.equal(responseModeGuidance('standard'), '');
  assert.equal(responseModeGuidance('unexpected'), '');
});
