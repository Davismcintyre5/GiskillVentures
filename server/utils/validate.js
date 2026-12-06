import ApiError from './apiError.js';

export const validate = (schema, data) => {
  const result = schema.safeParse(data);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    throw ApiError.unprocessable('Validation failed', details);
  }
  return result.data;
};