import nodemailer from 'nodemailer';

export const sendGmailEmail = async ({ to, subject, text }) => {
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const user = process.env.SMTP_USER?.trim();
  const password = (process.env.SMTP_PASS || process.env.SMTP_PASSWORD || '').replace(/\s+/g, '');
  const port = Number(process.env.SMTP_PORT || 465);

  if (!user || !password) {
    throw Object.assign(new Error('Gmail SMTP is not configured. Set SMTP_USER and SMTP_PASS on the server.'), { statusCode: 503 });
  }
  if (port !== 465) {
    throw Object.assign(new Error('Gmail SMTP must use port 465 with secure TLS.'), { statusCode: 503 });
  }

  const transport = nodemailer.createTransport({
    host,
    port: 465,
    secure: true,
    auth: { user, pass: password },
  });

  try {
    const info = await transport.sendMail({
      from: user,
      to,
      subject,
      text,
    });
    const accepted = Array.isArray(info.accepted)
      && info.accepted.some((recipient) => String(recipient).toLowerCase() === to.toLowerCase());
    if (!accepted) {
      throw Object.assign(new Error(info.response || 'The SMTP server did not accept the recipient.'), {
        code: 'SMTP_RECIPIENT_REJECTED',
        response: info.response,
      });
    }

    return {
      messageId: typeof info.messageId === 'string' ? info.messageId : '',
      response: typeof info.response === 'string' ? info.response : '',
    };
  } finally {
    if (typeof transport.close === 'function') transport.close();
  }
};
