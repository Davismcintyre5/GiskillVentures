import { PAGE_SIZE } from './constants.js';

export const getPagination = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(
    PAGE_SIZE.MAX,
    Math.max(1, parseInt(query.limit, 10) || PAGE_SIZE.DEFAULT),
  );
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit) || 1,
  hasNext: page * limit < total,
  hasPrev: page > 1,
});

export const paginateQuery = async (Model, filter, query, projection = null) => {
  const { page, limit, skip } = getPagination(query);
  const [items, total] = await Promise.all([
    Model.find(filter, projection).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Model.countDocuments(filter),
  ]);
  return { items, meta: buildMeta(total, page, limit) };
};