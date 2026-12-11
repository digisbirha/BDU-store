import assert from 'node:assert/strict';
import test from 'node:test';
import { answerFromFacts } from '../src/controllers/aiController.js';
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
