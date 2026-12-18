import { sendAfroMessageTestSms } from '../services/afroMessageSms.js';

export const testAfroMessageSms = async (req, res, next) => {
  try {
    const result = await sendAfroMessageTestSms();
    return res.status(result.accepted ? 200 : 502).json({
      success: result.accepted,
      message: result.accepted ? 'AfroMessage accepted the SMS request.' : 'AfroMessage rejected the SMS request.',
      recipient: result.recipient,
      providerStatus: result.providerStatus,
      providerResponse: result.providerResponse,
    });
  } catch (error) {
    if ([400, 503].includes(error.statusCode)) {
      return res.status(error.statusCode).json({ success: false, message: error.message });
    }
    return next(error);
  }
};
