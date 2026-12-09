import axios from 'axios';

export const errorMessage = (err: unknown, fallback = 'Something went wrong'): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (data?.message) return data.message;
    if (data?.error) return data.error;
    if (Array.isArray(data?.details) && data.details.length > 0) {
      return data.details[0]?.message || fallback;
    }
    if (err.code === 'ECONNABORTED') return 'Request timed out';
    if (!err.response) return 'Cannot reach server';
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

export default errorMessage;