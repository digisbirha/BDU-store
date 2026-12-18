import { canonicalizeEthiopianPhone, validateEthiopianPhone } from '../../../shared/ethiopianPhone.js';

const AFROMESSAGE_SEND_URL = 'https://api.afromessage.com/api/send';
const TEST_MESSAGE = 'BDU Smart Store test SMS: AfroMessage integration is working.';

export const sendAfroMessageSms = async ({ to, message }) => {
  const token = process.env.AFROMESSAGE_TOKEN?.trim();
  if (!token) {
    throw Object.assign(new Error('AfroMessage is not configured. Set AFROMESSAGE_TOKEN on the server.'), { statusCode: 503 });
  }
  const phoneError = validateEthiopianPhone(to, { required: true });
  if (phoneError) throw Object.assign(new Error(phoneError), { statusCode: 400 });
  if (typeof message !== 'string' || !message.trim() || message.trim().length > 1000) {
    throw Object.assign(new Error('Message must contain 1 to 1000 characters.'), { statusCode: 400 });
  }

  const recipient = canonicalizeEthiopianPhone(to);
  const requestBody = { to: recipient, message: message.trim() };
  const sender = process.env.AFROMESSAGE_SENDER?.trim();
  const identifierId = process.env.AFROMESSAGE_IDENTIFIER_ID?.trim();
  if (sender) requestBody.from = sender;
  if (identifierId) requestBody.identifierId = identifierId;

  let response;
  try {
    response = await fetch(AFROMESSAGE_SEND_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    throw Object.assign(
      new Error(timedOut ? 'The AfroMessage request timed out.' : 'Unable to connect to AfroMessage.'),
      { statusCode: timedOut ? 504 : 502 }
    );
  }

  const responseText = await response.text();
  let providerResponse;
  try {
    providerResponse = responseText ? JSON.parse(responseText) : null;
  } catch {
    providerResponse = { raw: responseText };
  }

  return {
    accepted: response.ok && providerResponse?.acknowledge === 'success',
    providerStatus: response.status,
    recipient,
    providerResponse,
  };
};

export const sendAfroMessageTestSms = async () => sendAfroMessageSms({
  to: process.env.DEFAULT_PHONE || process.env.AFROMESSAGE_TEST_RECIPIENT || '',
  message: TEST_MESSAGE,
});
