const isRetryableError = (error) => {
  if (!error) return true;

  if (['ECONNRESET', 'ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND'].includes(error.code)) {
    return true;
  }

  if (error.response) {
    const status = error.response.status;
    if (status >= 500 || status === 429) return true;
    if (status === 401 || status === 403) return true;
    return false;
  }

  return true;
};

module.exports = {
  isRetryableError,
};
