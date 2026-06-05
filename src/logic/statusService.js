const db = require('../models');
const logger = require('../config/logger');

const updateStatus = async (id, status, metadata = {}) => {
  const updateValues = {
    status,
    retry_count: metadata.retryCount || 0,
  };

  if (status === 'sent') {
    updateValues.sent_at = new Date();
  }

  try {
    return db.EmailLog.update(updateValues, { where: { id } });
  } catch (error) {
    logger.error('Failed to update email status', { id, error: error.message });
    throw error;
  }
};

const markDeadLetter = async (id, errorMessage) => {
  await updateStatus(id, 'failed', { retryCount: 0 });
  logger.error('Email marked as dead letter', { id, error: errorMessage });
};

module.exports = {
  updateStatus,
  markDeadLetter,
};
