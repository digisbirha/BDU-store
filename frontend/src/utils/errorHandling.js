const amharicErrorMessages = {
  'Authentication required.': 'ማረጋገጫ ያስፈልጋል።',
  'The connection was interrupted. Please try again.': 'ግንኙነቱ ተቋርጧል። እባክዎ እንደገና ይሞክሩ።',
  'The request could not be completed right now. Please try again.': 'ጥያቄውን አሁን ማከናወን አልተቻለም። እባክዎ እንደገና ይሞክሩ።',
  'The requested resource could not be found.': 'የተጠየቀው መረጃ አልተገኘም።',
  'The submitted data is invalid.': 'የቀረበው መረጃ ትክክል አይደለም።',
  'This request conflicts with the current state.': 'ጥያቄው ከአሁኑ ሁኔታ ጋር ይጋጫል።',
  'You are not authorized to perform this action.': 'ይህን ተግባር ለማከናወን ፈቃድ የለዎትም።',
};

const localizedError = (message, status) => {
  let language;
  try {
    language = localStorage.getItem('language') === 'am' ? 'am' : 'en';
  } catch {
    return message;
  }
  if (language !== 'am') return message;
  if (amharicErrorMessages[message]) return amharicErrorMessages[message];
  if (status === 401) return amharicErrorMessages['Authentication required.'];
  if (status === 403) return amharicErrorMessages['You are not authorized to perform this action.'];
  if (status === 404) return amharicErrorMessages['The requested resource could not be found.'];
  if (status === 409) return amharicErrorMessages['This request conflicts with the current state.'];
  if (status === 422) return amharicErrorMessages['The submitted data is invalid.'];
  if (status >= 500) return amharicErrorMessages['The request could not be completed right now. Please try again.'];
  return message;
};

export const formatApiError = (error) => {
  const payload = error?.response?.data ?? error?.data ?? error;
  const status = error?.response?.status ?? error?.statusCode ?? error?.status;

  if (payload && typeof payload === 'object') {
    if (typeof payload.message === 'string' && payload.message.trim()) {
      return localizedError(payload.message, status);
    }

    if (Array.isArray(payload.errors) && payload.errors.length > 0) {
      const combined = payload.errors
        .map((entry) => typeof entry === 'string' ? entry : entry?.message)
        .filter(Boolean)
        .join(' ');

      if (combined) return localizedError(combined, status);
    }
  }

  if (typeof payload === 'string' && payload.trim()) {
    return localizedError(payload, status);
  }

  if (status === 401) return localizedError('Authentication required.', status);
  if (status === 403) return localizedError('You are not authorized to perform this action.', status);
  if (status === 404) return localizedError('The requested resource could not be found.', status);
  if (status === 409) return localizedError('This request conflicts with the current state.', status);
  if (status === 422) return localizedError('The submitted data is invalid.', status);
  if (status >= 500) return localizedError('The request could not be completed right now. Please try again.', status);

  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT' || error?.code === 'ERR_NETWORK') {
    return localizedError('The connection was interrupted. Please try again.', status);
  }

  if (typeof error?.message === 'string' && error.message.trim()) {
    return localizedError(error.message, status);
  }

  return localizedError('Something went wrong. Please try again.', status);
};

export const shouldRetryRequest = (error) => {
  const status = error?.response?.status ?? error?.statusCode ?? error?.status;
  const code = error?.code ?? error?.cause?.code;

  if (['ECONNABORTED', 'ETIMEDOUT', 'ERR_NETWORK'].includes(code)) return true;
  if (status === 408 || status === 429) return true;
  if (status >= 500 && status < 600) return true;

  return false;
};

export default {
  formatApiError,
  shouldRetryRequest,
};
