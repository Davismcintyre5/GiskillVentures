import logger from './logger.js';

export const dispatch = (fn, context = {}) => {
  Promise.resolve()
    .then(fn)
    .catch((err) => {
      logger.error({ err, ...context }, 'dispatch failed');
    });
};

export const dispatchAll = (items, fn, context = {}) => {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    dispatch(() => fn(item), { ...context, item: item?.id ?? item?._id ?? null });
  }
};