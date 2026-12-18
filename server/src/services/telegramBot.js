const TELEGRAM_SEND_URL = 'https://api.telegram.org/bot';

export const sendTelegramMessage = async ({ chatId, message }) => {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    throw Object.assign(new Error('Telegram is not configured. Set TELEGRAM_BOT_TOKEN on the server.'), { statusCode: 503 });
  }

  let response;
  try {
    response = await fetch(`${TELEGRAM_SEND_URL}${token}/sendMessage`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ chat_id: chatId, text: message }),
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
    throw Object.assign(
      new Error(timedOut ? 'The Telegram request timed out.' : 'Unable to connect to Telegram.'),
      { statusCode: timedOut ? 504 : 502 }
    );
  }

  const responseText = await response.text();
  let telegramResponse;
  try {
    telegramResponse = responseText ? JSON.parse(responseText) : null;
  } catch {
    telegramResponse = { ok: false, description: 'Telegram returned an invalid JSON response.', raw: responseText };
  }

  return {
    accepted: response.ok && telegramResponse?.ok === true,
    providerStatus: response.status,
    telegramResponse,
  };
};
