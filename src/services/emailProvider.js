const { Resend } = require('resend');
const logger = require('../config/logger');

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const DEFAULT_FROM = process.env.DEFAULT_FROM;

class EmailProvider {

  constructor() {
    this.client = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;
  }

  _normalizeAddress(address) {
    if (!address) return undefined;
    return Array.isArray(address) ? address : [String(address).trim()];
  }

  async _sendWebhookNotification(url, payload) {
    //
    if (!url) return;
    //
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      logger.info('Email webhook notification sent', { url, status: response.status });
    } catch (error) {
      logger.warn('Failed to send email webhook notification', { url, error: error.message });
    }
  }

  async send(payload) {
    //
    if (!this.client) throw new Error('Resend client not configured (RESEND_API_KEY missing)');
    //
    const toArray = this._normalizeAddress(payload.to_email);
    const subject = payload.subject || '';
    const html = payload.body || '';
    const from = DEFAULT_FROM;
    //
    try {
      const result = await this.client.emails.send({
        from,
        to: toArray,
        subject,
        html,
      });
      const callbackPayload = {
        id: payload.id,
        status: 'sent',
        callbackData: payload.callbackData,
        to: payload.to_email,
        subject,
        messageId: result.id,
        raw: result,
      };
      await this._sendWebhookNotification(payload.callback_url, callbackPayload);
      //
      return {
        success: true,
        messageId: result.id,
        raw: result,
      };
      //
    } catch (error) {
      const callbackPayload = {
        id: payload.id,
        status: 'failed',
        callbackData: payload.callbackData,
        to: payload.to_email,
        subject,
        error: error.message,
      };
      await this._sendWebhookNotification(payload.callback_url, callbackPayload);
      logger.error('Email send failed', { error: error.message });
      throw error;
    }
  }
}

module.exports = new EmailProvider();
