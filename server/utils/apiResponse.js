export const success = (res, data = null, message = 'Success', meta = null, statusCode = 200) => {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

export const created = (res, data = null, message = 'Created', meta = null) => {
  return success(res, data, message, meta, 201);
};

export const noContent = (res) => res.status(204).send();

export const error = (res, statusCode, message, details = null) => {
  const body = { success: false, message };
  if (details) body.details = details;
  return res.status(statusCode).json(body);
};