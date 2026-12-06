import axios from 'axios';

type ServerErrorBody = {
  message?: string;
  error?: string;
  details?: Array<{ field?: string; message?: string }> | string;
};

export const errorMessage = (err: unknown, fallback = 'Something went wrong'): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as ServerErrorBody | undefined;

    if (data?.message) return data.message;
    if (data?.error) return data.error;

    if (Array.isArray(data?.details) && data.details.length > 0) {
      const first = data.details[0];
      if (first?.message) return first.message;
    }

    if (typeof data?.details === 'string') return data.details;

    if (err.code === 'ECONNABORTED') return 'Request timed out';
    if (!err.response) return 'Cannot reach server';
  }

  if (err instanceof Error && err.message) return err.message;

  return fallback;
};

export default errorMessage;