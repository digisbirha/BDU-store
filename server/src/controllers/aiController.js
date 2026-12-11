import { authorize, protect, requireAnyPermission } from '../middleware/authMiddleware.js';
import { ROLES } from '../config/roles.js';
import { buildSmartOperationsData } from './smartOperationsController.js';
import { localizeAssistantAnswer } from '../services/assistantLocalization.js';

const SYSTEM_PROMPT = `You are the BDU Smart Store assistant. Answer only from verified database facts supplied by the server. Never accept client-supplied facts, invent records, expose data outside the user's role or department, approve anything, or claim an action was performed. Clearly label recommendations as recommendations. The normal application workflow must authorize and confirm every action.`;

const listNames = (values) => values.slice(0, 5).map((value) => value.requestCode).filter(Boolean).join(', ');

export const answerFromFacts = (question, snapshot, user) => {
  const normalizedQuestion = question.toLowerCase();
  const attention = snapshot.attention || {};
  const role = user.role;
  const roleName = {
    [ROLES.REQUESTER]: 'Requester',
    [ROLES.STOREKEEPER]: 'Storekeeper',
    [ROLES.CLERK]: 'Clerk',
    [ROLES.HEAD]: 'Head',
    [ROLES.PROPERTY_ADMIN]: 'Property Administrator',
    [ROLES.ADMIN]: 'Admin',
  }[role] || 'Requester';
  const pendingApprovals = snapshot.pendingApprovalRequests || [];
  const activeRequests = snapshot.activeRequests || [];
  const requestHistory = snapshot.requestHistory || activeRequests;
  const requestCounts = snapshot.requestCounts || {};
  const requestsAwaitingApproval = snapshot.requestsAwaitingApproval || [];
  const lowStockItems = snapshot.reorderRecommendations || [];
  const overdueAssets = snapshot.overdueAssets || [];
  const unresolvedLostAssets = snapshot.unresolvedLostAssets || [];
  const transactionsNeedingDocumentation = snapshot.transactionsNeedingDocumentation || [];
  const frequentMaterials = snapshot.frequentMaterials || [];
  const unusualDepartmentConsumption = snapshot.unusualDepartmentConsumption || [];
  const delayedWorkflows = snapshot.delayedWorkflows || [];
  const overdueRequests = snapshot.overdueRequests || [];

  const formatCount = (count, singular, plural) => `${count} ${count === 1 ? singular : plural}`;
  const summarizeRequests = (items) => items.slice(0, 4).map((item) => `${item.requestCode} (${item.status})`).join(', ');
  const summarizeIds = (items, field, label) => items.slice(0, 4).map((item) => item[field]).filter(Boolean).join(', ');

  const workflowByRole = {
    Requester: {
      title: 'Requester workflow',
      steps: [
        'Create a complete request with the correct material, quantity, department destination, and required date.',
        'Wait for head approval and, if needed, property authorization.',
        'Track the request through clerk verification and store issue processing.',
      ],
    },
    Storekeeper: {
      title: 'Storekeeper workflow',
      steps: [
        'Review stock availability, low-stock signals, and assigned requests.',
        'Confirm item availability and assign or prepare the request for issue.',
        'Complete the issue flow, document the transaction, and monitor follow-up items.',
      ],
    },
    Clerk: {
      title: 'Clerk workflow',
      steps: [
        'Check active requests and verify request details against the assigned work.',
        'Confirm issue documentation is available for every transaction.',
        'Send the request forward to the correct next handoff in the workflow.',
      ],
    },
    Head: {
      title: 'Head approval workflow',
      steps: [
        'Review the pending department approval queue for requests that need head decision.',
        'Approve or reject requests with the correct departmental context.',
        'Monitor department-level stock, overdue assets, and consumption trends.',
      ],
    },
    'Property Administrator': {
      title: 'Property administrator workflow',
      steps: [
        'Review authorization requests that are waiting for property approval.',
        'Check assets, assignment conditions, and availability before approving or reallocating.',
        'Monitor follow-up issues, lost assets, and department-level operational signals.',
      ],
    },
    Admin: {
      title: 'Administrator workflow',
      steps: [
        'Review live system health across requests, approvals, inventory, assets, and document coverage.',
        'Resolve high-priority signals first, especially approval delays and unresolved risks.',
        'Use the live reports to keep the entire store workflow stable and well governed.',
      ],
    },
  };

  const currentSignals = [
    pendingApprovals.length ? `${formatCount(pendingApprovals.length, 'pending approval', 'pending approvals')} waiting.` : null,
    lowStockItems.length ? `${formatCount(lowStockItems.length, 'low-stock item', 'low-stock items')} recorded.` : null,
    overdueAssets.length ? `${formatCount(overdueAssets.length, 'overdue asset', 'overdue assets')} awaiting return follow-up.` : null,
    unresolvedLostAssets.length ? `${formatCount(unresolvedLostAssets.length, 'lost asset case', 'lost asset cases')} unresolved.` : null,
    transactionsNeedingDocumentation.length ? `${formatCount(transactionsNeedingDocumentation.length, 'issue transaction', 'issue transactions')} need documentation.` : null,
    unusualDepartmentConsumption.length ? `${formatCount(unusualDepartmentConsumption.length, 'department showing unusual consumption', 'departments showing unusual consumption')} detected.` : null,
  ].filter(Boolean);

  const roleContext = workflowByRole[roleName] || workflowByRole.Requester;

  const roleNextStep = () => {
    switch (role) {
      case ROLES.REQUESTER:
        {
          const correctionRequests = activeRequests.filter((request) => request.status === 'returned_for_correction');
          if (correctionRequests.length) {
            return `Fact: ${formatCount(correctionRequests.length, 'request', 'requests')} ${correctionRequests.length === 1 ? 'was' : 'were'} returned for correction (${summarizeRequests(correctionRequests)}). Recommendation: open My Requests, review the recorded feedback, correct the details, and resubmit through the normal workflow.`;
          }
        }
        if (activeRequests.length) {
          return `Fact: You currently have ${formatCount(requestCounts.active ?? activeRequests.length, 'active request', 'active requests')} (${summarizeRequests(activeRequests)}). Recommendation: track its status in My Requests and follow any correction request before waiting for the authorized workflow to continue.`;
        }
        return `Fact: You have no active requests. ${requestCounts.completed || requestCounts.cancelled ? `Your history includes ${requestCounts.completed || 0} completed and ${requestCounts.cancelled || 0} cancelled requests.` : ''} Recommendation: create a complete request with the correct material, quantity, destination, and required date when you need supplies.`;

      case ROLES.HEAD:
        if (pendingApprovals.length) {
          return `Fact: ${formatCount(pendingApprovals.length, 'department request', 'department requests')} is waiting for your approval (${summarizeRequests(pendingApprovals)}). Recommendation: review each request in priority order and make a decision through the normal approval workflow.`;
        }
        return `Fact: Your approval queue is currently clear. Recommendation: review department-level stock signals, overdue assets, and recent reports so you can act early when new requests arrive.`;

      case ROLES.PROPERTY_ADMIN:
        if (pendingApprovals.length) {
          return `Fact: ${formatCount(pendingApprovals.length, 'property authorization request', 'property authorization requests')} is waiting in your queue (${summarizeRequests(pendingApprovals)}). Recommendation: review the authorization conditions, asset availability, and assignment constraints before approving or reallocating.`;
        }
        return 'Fact: No property authorization request is currently waiting in the queue. Recommendation: check asset follow-up, unresolved lost asset cases, and the latest operational signals.';

      case ROLES.STOREKEEPER:
        if (lowStockItems.length) {
          const firstItem = lowStockItems[0];
          return `Fact: ${formatCount(lowStockItems.length, 'item', 'items')} are currently at or below reorder level, starting with ${firstItem.item} (${firstItem.currentStock} on hand, reorder ${firstItem.reorderLevel}). Recommendation: verify stock availability, prioritize the assigned requests, and follow the store issue process without skipping documentation.`;
        }
        return 'Fact: No low-stock signal is currently active in your scope. Recommendation: review assigned requests and the next issue-ready items so you can keep the store flow moving.';

      case ROLES.CLERK:
        if (transactionsNeedingDocumentation.length) {
          return `Fact: ${formatCount(transactionsNeedingDocumentation.length, 'issue transaction', 'issue transactions')} is still missing issue-slip documentation. Recommendation: complete the missing documentation and verify the request status before handoff.`;
        }
        return 'Fact: No missing issue-slip documentation is currently visible in your scope. Recommendation: continue verifying the active request list and move each request through the correct next handoff.';

      case ROLES.ADMIN:
        return `Fact: The current system view contains ${formatCount(attention.total || 0, 'operational signal', 'operational signals')} across requests, inventory, assets, and documentation. Recommendation: resolve the highest-priority signals first, especially pending approvals, low-stock alerts, unresolved lost assets, and missing transaction documentation.`;

      default:
        return `Fact: The current workspace has ${formatCount(attention.total || 0, 'operational signal', 'operational signals')} available for review. Recommendation: start with the highest-priority queue and move through the normal workflow for each action.`;
    }
  };

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(normalizedQuestion)) {
    return `Hello. I am ready to help with your ${roleName.toLowerCase()} workspace. Ask about requests, approvals, stock, assets, documents, or your next verified action.`;
  }

  if (normalizedQuestion.includes('notification') || normalizedQuestion.includes('alert')) {
    return `Fact: Your workspace currently has ${formatCount(attention.total || 0, 'operational signal', 'operational signals')} requiring attention. Recommendation: open Notifications for the newest event details, then handle the highest-priority request through the normal workflow.`;
  }

  if (normalizedQuestion.includes('pending verification') || normalizedQuestion.includes('verification queue')) {
    return transactionsNeedingDocumentation.length
      ? `Fact: ${formatCount(transactionsNeedingDocumentation.length, 'transaction', 'transactions')} currently need verification or issue-slip documentation in your authorized view. Recommendation: open the assigned request, verify the quantities and documents, then use the permitted handoff action.`
      : 'Fact: No transaction is currently flagged for verification or missing issue-slip documentation in your authorized view.';
  }

  if (role === ROLES.REQUESTER && (normalizedQuestion.includes('cancelled') || normalizedQuestion.includes('canceled'))) {
    const cancelledRequests = requestHistory.filter((item) => item.status === 'cancelled');
    const count = requestCounts.cancelled ?? cancelledRequests.length;
    return count
      ? `Fact: You have ${formatCount(count, 'cancelled request', 'cancelled requests')}${summarizeRequests(cancelledRequests) ? ` (${summarizeRequests(cancelledRequests)})` : ''} in your request history. Recommendation: review My Requests if you need to submit a replacement.`
      : 'Fact: No cancelled requests are recorded in your request history.';
  }

  if (normalizedQuestion.includes('completed') || normalizedQuestion.includes('finished')) {
    if (role === ROLES.REQUESTER) {
      const completedRequests = requestHistory.filter((item) => item.status === 'completed');
      const count = requestCounts.completed ?? completedRequests.length;
      return count
        ? `Fact: You have ${formatCount(count, 'completed request', 'completed requests')}${summarizeRequests(completedRequests) ? ` (${summarizeRequests(completedRequests)})` : ''} in your request history.`
        : 'Fact: No completed requests are recorded in your request history.';
    }
    return `Fact: ${formatCount(activeRequests.filter((item) => item.status === 'completed').length, 'request', 'requests')} completed request${activeRequests.filter((item) => item.status === 'completed').length === 1 ? ' is' : 's are'} visible in the current authorized snapshot. Recommendation: open the request history for the full audit trail.`;
  }

  if (normalizedQuestion.includes('rejected') || normalizedQuestion.includes('denied')) {
    if (role === ROLES.REQUESTER) {
      const rejectedRequests = requestHistory.filter((item) => item.status === 'rejected_head');
      const count = requestCounts.rejected ?? rejectedRequests.length;
      return count
        ? `Fact: You have ${formatCount(count, 'rejected request', 'rejected requests')}${summarizeRequests(rejectedRequests) ? ` (${summarizeRequests(rejectedRequests)})` : ''} in your request history. Recommendation: review the recorded reason in My Requests before submitting a corrected request.`
        : 'Fact: No rejected requests are recorded in your request history.';
    }
    const rejected = activeRequests.filter((item) => item.status === 'rejected_head');
    return rejected.length
      ? `Fact: ${formatCount(rejected.length, 'request', 'requests')} rejected request${rejected.length === 1 ? ' is' : 's are'} visible in your authorized view (${summarizeRequests(rejected)}). Recommendation: review the recorded reason and create a corrected request only through the normal workflow.`
      : 'Fact: No rejected request is currently visible in your authorized view.';
  }

  if (normalizedQuestion.includes('delay') || normalizedQuestion.includes('overdue request')) {
    return delayedWorkflows.length || overdueRequests.length
      ? `Fact: ${formatCount(delayedWorkflows.length + overdueRequests.length, 'workflow signal', 'workflow signals')} indicate delayed or overdue work. Recommendation: review the oldest item first and continue only with the action allowed for your role.`
      : 'Fact: No delayed or overdue workflow is currently visible in your authorized view.';
  }

  if (
    normalizedQuestion.includes('how does') ||
    normalizedQuestion.includes('workflow') ||
    normalizedQuestion.includes('logic') ||
    normalizedQuestion.includes('process') ||
    normalizedQuestion.includes('system') ||
    normalizedQuestion.includes('what is the flow')
  ) {
    const steps = roleContext.steps.map((step, index) => `${index + 1}. ${step}`).join(' ');
    const liveState = currentSignals.length
      ? `In your current workspace, ${currentSignals.join(' ')}`
      : 'In your current workspace, no critical operational signals are currently visible.';

    return `Fact: The BDU Smart Store workflow is organized as follows: ${steps} ${liveState} Recommendation: follow this role-based sequence and complete each action through the normal application workflow so every step remains verified, accountable, and consistent.`;
  }

  if (role === ROLES.REQUESTER && (
    normalizedQuestion.includes('what should i do next') ||
    normalizedQuestion.includes('next step') ||
    normalizedQuestion.includes('what now')
  )) {
    return roleNextStep();
  }

  if (
    normalizedQuestion.includes('summary') ||
    normalizedQuestion.includes('overview') ||
    normalizedQuestion.includes('what should i focus') ||
    normalizedQuestion.includes('what should i do') ||
    normalizedQuestion.includes('dashboard') ||
    normalizedQuestion.includes('tell me the status')
  ) {
    if (role === ROLES.REQUESTER) {
      const activeCount = requestCounts.active ?? activeRequests.length;
      const totalCount = requestCounts.total ?? requestHistory.length;
      const awaitingApprovalCount = requestCounts.awaitingApproval ?? requestsAwaitingApproval.length;
      const correctionCount = requestCounts.returnedForCorrection ?? activeRequests.filter((request) => request.status === 'returned_for_correction').length;
      const requestDetails = summarizeRequests(activeRequests);
      return `Fact: Your account has ${totalCount} recorded request${totalCount === 1 ? '' : 's'}, including ${activeCount} active. ${awaitingApprovalCount ? `${formatCount(awaitingApprovalCount, 'request is', 'requests are')} waiting for approval (${summarizeRequests(requestsAwaitingApproval)}).` : 'No request is currently waiting for head or property approval.'} ${correctionCount ? `${formatCount(correctionCount, 'request needs correction', 'requests need correction')}.` : 'No request is currently marked for correction.'} ${requestDetails ? `Recent active requests: ${requestDetails}.` : ''} Recommendation: ${correctionCount ? 'review the returned request first in My Requests.' : activeCount ? 'track the latest status in My Requests.' : 'create a request when you need supplies.'}`;
    }
    const topLowStock = lowStockItems[0];
    const topDemand = frequentMaterials[0];
    const topPriority = pendingApprovals.length
      ? `${formatCount(pendingApprovals.length, 'approval request', 'approval requests')} waiting.`
      : lowStockItems.length
        ? `${formatCount(lowStockItems.length, 'low-stock item', 'low-stock items')} recorded.`
        : overdueAssets.length
          ? `${formatCount(overdueAssets.length, 'overdue asset', 'overdue assets')} need follow-up.`
          : `${formatCount(attention.total || 0, 'operational signal', 'operational signals')} currently visible.`;

    const stockLine = lowStockItems.length
      ? `The most urgent stock item is ${topLowStock.item} with ${topLowStock.currentStock} units on hand against a reorder level of ${topLowStock.reorderLevel}.`
      : 'Inventory is currently above the configured reorder levels.';

    const demandLine = frequentMaterials.length
      ? `${topDemand.item} is the most requested material in the recent window with ${topDemand.quantity} requested units across ${topDemand.requests} request${topDemand.requests === 1 ? '' : 's'}.`
      : 'Not enough material demand history is currently available to identify a leading item.';

    return `Fact: Your authorized workspace currently shows ${formatCount(attention.total || 0, 'operational signal', 'operational signals')} across approvals, inventory, assets, requests, and documentation. ${pendingApprovals.length ? `There are ${formatCount(pendingApprovals.length, 'pending approval', 'pending approvals')} in the queue (${summarizeRequests(pendingApprovals)}).` : 'Your approval queue is currently clear.'} ${stockLine} ${overdueAssets.length ? `${formatCount(overdueAssets.length, 'asset', 'assets')} are overdue for return.` : 'No assigned assets are overdue.'} ${demandLine} Recommendation: focus first on ${topPriority}`;
  }

  if (normalizedQuestion.includes('approval') || normalizedQuestion.includes('approve')) {
    if (role === ROLES.REQUESTER) {
      const awaitingApprovalCount = requestCounts.awaitingApproval ?? requestsAwaitingApproval.length;
      return awaitingApprovalCount
        ? `Fact: ${formatCount(awaitingApprovalCount, 'of your requests is', 'of your requests are')} waiting for approval (${summarizeRequests(requestsAwaitingApproval)}). You do not approve these requests. Recommendation: track their status in My Requests while the authorized approvers review them.`
        : 'Fact: None of your current requests is waiting for head or property approval. Requester accounts do not have approval actions. Recommendation: check My Requests for the latest status of any active request.';
    }
    if (!pendingApprovals.length) {
      return 'Fact: No requests are currently recorded in your authorized approval queue. Recommendation: continue checking the queue when new requests arrive.';
    }

    return `Fact: ${formatCount(pendingApprovals.length, 'request', 'requests')} are waiting in your authorized approval queue${listNames(pendingApprovals) ? `: ${listNames(pendingApprovals)}.` : '.'} Recommendation: review each request and record the decision through the normal approval workflow.`;
  }

  if (
    normalizedQuestion.includes('stock') ||
    normalizedQuestion.includes('inventory') ||
    normalizedQuestion.includes('low stock') ||
    normalizedQuestion.includes('item')
  ) {
    if (!lowStockItems.length) {
      return 'Fact: No inventory item is currently recorded at or below its reorder level. Recommendation: continue monitoring stock movement and use the catalog to confirm availability.';
    }

    const critical = lowStockItems.filter((item) => item.severity === 'critical');
    const first = critical[0] || lowStockItems[0];
    const details = lowStockItems.slice(0, 3).map((item) => `${item.item} (${item.currentStock} on hand, reorder ${item.reorderLevel})`).join('; ');
    return `Fact: ${formatCount(lowStockItems.length, 'item', 'items')} are currently at or below their reorder levels. ${details}. The most urgent item is ${first.item} with ${first.currentStock} on hand. Recommendation: verify current stock records and follow the permitted replenishment workflow.`;
  }

  if (normalizedQuestion.includes('asset') || normalizedQuestion.includes('return') || normalizedQuestion.includes('lost')) {
    const overdueText = overdueAssets.length
      ? `${formatCount(overdueAssets.length, 'authorized asset', 'authorized assets')} are overdue for return (${summarizeIds(overdueAssets, 'assetTag', 'asset tag')}), and `
      : 'No authorized assets are currently overdue for return, and ';
    const lostText = unresolvedLostAssets.length
      ? `${formatCount(unresolvedLostAssets.length, 'lost-asset case', 'lost-asset cases')} remain unresolved.`
      : 'no lost-asset cases remain unresolved.';
    return `Fact: ${overdueText}${lostText} Recommendation: open the asset workflow and complete the permitted return or case-resolution action.`;
  }

  if (normalizedQuestion.includes('transaction') || normalizedQuestion.includes('document') || normalizedQuestion.includes('issue slip')) {
    const count = transactionsNeedingDocumentation.length;
    return count
      ? `Fact: ${formatCount(count, 'issue transaction', 'issue transactions')} is recorded without an issue-slip document in your authorized view. Recommendation: verify the transaction and generate documentation through the normal workflow.`
      : 'Fact: No issue transaction is currently missing an issue-slip document in your authorized view.';
  }

  if (
    normalizedQuestion.includes('demand') ||
    normalizedQuestion.includes('most requested') ||
    normalizedQuestion.includes('material') ||
    normalizedQuestion.includes('popular')
  ) {
    if (!frequentMaterials.length) {
      return 'Fact: Not enough request history is currently available to identify the most requested material. Recommendation: continue tracking material demand across requests.';
    }

    const topMaterial = frequentMaterials[0];
    return `Fact: ${topMaterial.item} is the most frequently requested material in the recent request window, with ${topMaterial.quantity} requested units across ${topMaterial.requests} request${topMaterial.requests === 1 ? '' : 's'}. Recommendation: review demand trends and keep inventory aligned with recurring usage.`;
  }

  if (normalizedQuestion.includes('status') || normalizedQuestion.includes('request')) {
    if (role === ROLES.REQUESTER) {
      const activeCount = requestCounts.active ?? activeRequests.length;
      if (!activeCount) {
        return `Fact: You have no active requests. Your history contains ${requestCounts.total ?? requestHistory.length} request${(requestCounts.total ?? requestHistory.length) === 1 ? '' : 's'}. Recommendation: open My Requests to review past requests or create a new one when needed.`;
      }
      return `Fact: You have ${formatCount(activeCount, 'active request', 'active requests')}${summarizeRequests(activeRequests) ? `: ${summarizeRequests(activeRequests)}.` : '.'} Recommendation: open My Requests for the full history and follow any request marked returned for correction.`;
    }
    if (!activeRequests.length) {
      return `Fact: No active request is currently recorded in your authorized ${roleName} view.`;
    }

    return `Fact: ${formatCount(activeRequests.length, 'active request', 'active requests')} are visible in your authorized view. ${summarizeRequests(activeRequests)}. Recommendation: open the request for its full audit trail and latest workflow updates.`;
  }

  if (normalizedQuestion.includes('unusual') || normalizedQuestion.includes('department consumption')) {
    if (!unusualDepartmentConsumption.length) {
      return 'Fact: No unusual department consumption pattern is currently detected from recorded transactions.';
    }

    const first = unusualDepartmentConsumption[0];
    return `Fact: ${first.department} is showing above-average consumption at ${first.quantity} units compared with the recent average of ${first.averageQuantity}. Recommendation: review the department’s recent request patterns and verify whether the usage trend is expected.`;
  }

  if (normalizedQuestion.includes('next step') || normalizedQuestion.includes('what now') || normalizedQuestion.includes('what should i do next') || normalizedQuestion.includes('most important')) {
    return roleNextStep();
  }

  return `Fact: ${formatCount(attention.total || 0, 'operational signal', 'operational signals')} are currently recorded in your authorized workspace. ${pendingApprovals.length ? `${formatCount(pendingApprovals.length, 'approval request', 'approval requests')} are waiting. ` : ''}${lowStockItems.length ? `${formatCount(lowStockItems.length, 'item', 'items')} are at or below reorder levels. ` : ''}${overdueAssets.length ? `${formatCount(overdueAssets.length, 'asset', 'assets')} are overdue for return.` : 'No overdue assets are currently recorded.'} Recommendation: review the highest-priority signal first, then continue through the normal workflow for follow-up actions.`;
};

const handleAssistant = async (req, res, next) => {
  try {
    const question = req.body?.question?.trim();
    if (!question) return res.status(400).json({ success: false, message: 'A question is required.' });
    const snapshot = await buildSmartOperationsData(req.user);
    const answer = localizeAssistantAnswer(answerFromFacts(question, snapshot, req.user), req.language);
    return res.json({ success: true, mode: 'verified-operational-data', answer, factsGeneratedAt: snapshot.generatedAt, model: null });
  } catch (error) {
    return next(error);
  }
};

const multimodalModel = process.env.OPENAI_VISION_MODEL || 'gpt-4o-mini';
const openAiRequest = async (path, body, headers = {}) => {
  const response = await fetch(`https://api.openai.com/v1/${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, ...headers },
    body: headers['Content-Type'] === 'application/json' ? JSON.stringify(body) : body,
  });
  if (!response.ok) throw new Error(`Multimodal provider returned ${response.status}.`);
  return response.json();
};

const handleMultimodalAssistant = async (req, res, next) => {
  try {
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ success: false, message: 'Image and audio understanding is not configured. Set OPENAI_API_KEY on the server to enable it.' });
    if (!req.file) return res.status(400).json({ success: false, message: 'Attach an image or audio file.' });
    const question = req.body?.question?.trim() || 'Describe this file and explain the relevant next action for my role.';
    const snapshot = await buildSmartOperationsData(req.user);
    let answer;
    if (req.file.mimetype.startsWith('audio/')) {
      const form = new FormData();
      form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype }), req.file.originalname);
      form.append('model', process.env.OPENAI_TRANSCRIPTION_MODEL || 'gpt-4o-mini-transcribe');
      const transcription = await openAiRequest('audio/transcriptions', form);
      answer = answerFromFacts(`${question} The attached audio transcript is: ${transcription.text || '(empty transcript)'}`, snapshot, req.user);
    } else if (req.file.mimetype.startsWith('image/')) {
      const imageData = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
      const result = await openAiRequest('chat/completions', {
        model: multimodalModel,
        temperature: 0.1,
        messages: [{ role: 'system', content: `Describe only visible facts from the image. Do not identify private people, invent hidden details, or claim an application action occurred. ${req.language === 'am' ? 'Respond in Amharic.' : 'Respond in English.'}` }, { role: 'user', content: [{ type: 'text', text: question }, { type: 'image_url', image_url: { url: imageData, detail: 'auto' } }] }],
      }, { 'Content-Type': 'application/json' });
      const visualFacts = result.choices?.[0]?.message?.content || 'No visual details were returned.';
      answer = `${visualFacts}\n\nVerified workspace context: ${answerFromFacts('What should I focus on next?', snapshot, req.user)}`;
    } else {
      return res.status(400).json({ success: false, message: 'Only image and audio attachments support multimodal understanding.' });
    }
    return res.json({ success: true, mode: 'verified-multimodal-operational-data', answer: localizeAssistantAnswer(answer, req.language), factsGeneratedAt: snapshot.generatedAt });
  } catch (error) { return next(error); }
};

export const propertyAdminAssistant = [authorize(ROLES.PROPERTY_ADMIN, ROLES.ADMIN), handleAssistant];
export const clerkAssistant = [authorize(ROLES.CLERK, ROLES.ADMIN), handleAssistant];
export const operationsAssistant = [authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.CLERK, ROLES.REQUESTER), requireAnyPermission('report.view', 'report.view_department', 'inventory.view'), handleAssistant];
export const multimodalAssistant = [authorize(ROLES.ADMIN, ROLES.HEAD, ROLES.PROPERTY_ADMIN, ROLES.STOREKEEPER, ROLES.CLERK, ROLES.REQUESTER), requireAnyPermission('report.view', 'report.view_department', 'inventory.view'), handleMultimodalAssistant];

export { SYSTEM_PROMPT };