const { NonRetryableError } = require('./errors');

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmails = (value) => {
  if (value == null) return null;
  return Array.isArray(value) ? value : [value];
};

const validateEmails = (emails, fieldName) => {

  if (!emails || !Array.isArray(emails) || emails.length === 0) {
    throw new NonRetryableError(`Missing required field: ${fieldName}`);
  }

  const invalidEmail = emails.find((email) => typeof email !== 'string' || !emailRegex.test(email.trim()));
  if (invalidEmail) {
    throw new NonRetryableError(`Invalid ${fieldName} format: ${invalidEmail}`);
  }

  return emails.map((email) => email.trim());
};

const validatePayload = (payload) => {
  
  if (!payload || typeof payload !== 'object') {
    throw new NonRetryableError('Invalid payload: must be an object');
  }

  const {
    id,
    api_key_id,
    to_number,
    to_email,
    toEmail,
    subject,
    body,
    message,
    body_type = 'text',
    bodyType,
    cc,
    bcc,
    provider,
    callback_url,
    callbackUrl,
    callbackData,
    callback_data,
    senderName,
    sender_name,
  } = payload;

  if (!id) throw new NonRetryableError('Missing required field: id');
  if (!api_key_id) throw new NonRetryableError('Missing required field: api_key_id');
  // Accept `to_number` (your requested field) as an alias for recipient email(s)
  const rawTo = to_number || to_email || toEmail;
  if (!rawTo) throw new NonRetryableError('Missing required field: to_number / to_email');
  if (!subject) throw new NonRetryableError('Missing required field: subject');
  if (!body && !message) throw new NonRetryableError('Missing required field: body or message');

  const normalizedTo = validateEmails(normalizeEmails(rawTo), 'to_email');
  const normalizedCc = cc ? validateEmails(normalizeEmails(cc), 'cc') : null;
  const normalizedBcc = bcc ? validateEmails(normalizeEmails(bcc), 'bcc') : null;

  const allowedBodyTypes = ['text', 'html'];
  const normalizedBodyType = bodyType || body_type;
  if (!allowedBodyTypes.includes(normalizedBodyType)) {
    throw new NonRetryableError(`Invalid body_type: ${normalizedBodyType}. Must be one of ${allowedBodyTypes.join(', ')}`);
  }

  return {
    id,
    api_key_id,
    provider: provider || null,
    to_email: normalizedTo,
    subject: String(subject),
    body: String(body || message),
    body_type: normalizedBodyType,
    cc: normalizedCc,
    bcc: normalizedBcc,
    callback_url: callback_url || callbackUrl || null,
    callbackData: callbackData || callback_data || payload.clientCorrelator || id,
    senderName: senderName || sender_name || null,
    retry_count: Number(payload.retry_count || 0),
  };
};

module.exports = {
  validatePayload,
};
