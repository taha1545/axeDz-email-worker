const logger = require('../config/logger');
const emailProvider = require('../services/emailProvider');
const db = require('../models');
const { RetryableError, NonRetryableError, MAX_RETRY_COUNT } = require('./errors');
const { validatePayload } = require('./payloadValidator');
const { updateStatus, markDeadLetter } = require('./statusService');
const { isRetryableError } = require('./retryPolicy');

class EmailWorkerLogic {

  constructor() {
    this.maxRetries = MAX_RETRY_COUNT;
  }

  async ensureDatabase() {
    await db.sequelize.authenticate();
  }

  async processEmail(rawPayload) {
    let payload;
    //validation
    try {
      payload = validatePayload(rawPayload);
    } catch (error) {
      logger.error('Email payload validation failed', { error: error.message, payload: rawPayload });
      throw error;
    }
    //
    try {
      //email provider and db
      const result = await emailProvider.send(payload);
      await updateStatus(payload.id, 'sent', { retryCount: payload.retry_count });
      logger.info('Email sent successfully', {
        id: payload.id,
        to: payload.to_email,
        messageId: result.messageId,
      });
      return { success: true };
      //error 
    } catch (error) {
      if (error.name === 'NonRetryableError') {
        throw error;
      }
      const errorMessage = error.message || 'Unknown email provider error';
      const retryable = isRetryableError(error);
      const nextRetry = payload.retry_count + 1;
      logger.error('Email provider error', {
        id: payload.id,
        error: errorMessage,
        retryable,
        nextRetry,
      });
      // update status failed
      await updateStatus(payload.id, 'failed', { retryCount: nextRetry });
      if (retryable && nextRetry <= this.maxRetries) {
        throw new RetryableError(errorMessage);
      }
      throw new NonRetryableError(`Final failure: ${errorMessage}`);
    }
  }

  async markDeadLetter(id, errorMessage) {
    await markDeadLetter(id, errorMessage);
  }
}

module.exports = new EmailWorkerLogic();
