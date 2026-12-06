import { validate as runValidate } from '../../utils/validate.js';

export const validateBody = (schema) => (req, res, next) => {
  try {
    req.body = runValidate(schema, req.body);
    next();
  } catch (err) {
    next(err);
  }
};

export const validateQuery = (schema) => (req, res, next) => {
  try {
    req.query = runValidate(schema, req.query);
    next();
  } catch (err) {
    next(err);
  }
};

export const validateParams = (schema) => (req, res, next) => {
  try {
    req.params = runValidate(schema, req.params);
    next();
  } catch (err) {
    next(err);
  }
};