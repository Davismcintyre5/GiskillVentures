import ContactMessage from '../../models/ContactMessage.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { buildMeta, getPagination } from '../../utils/pagination.js';

export const listStudyAbroadMessages = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { source: 'study_abroad' };
  const [items, total] = await Promise.all([
    ContactMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ContactMessage.countDocuments(filter),
  ]);
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});

export default { listStudyAbroadMessages };
