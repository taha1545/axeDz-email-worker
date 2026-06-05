class RetryableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RetryableError';
  }
}

class NonRetryableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NonRetryableError';
  }
}

const MAX_RETRY_COUNT = 3;

module.exports = {
  RetryableError,
  NonRetryableError,
  MAX_RETRY_COUNT,
};
