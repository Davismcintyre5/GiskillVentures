import Sponsorship from '../../models/Sponsorship.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { getPagination, buildMeta } from '../../utils/pagination.js';

export const listSponsorships = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const search = String(req.query.search).trim();
    if (search) {
      filter.$or = [
        { reference: new RegExp(search, 'i') },
        { packageTitle: new RegExp(search, 'i') },
        { 'donor.name': new RegExp(search, 'i') },
        { 'donor.email': new RegExp(search, 'i') },
      ];
    }
  }

  const [items, total] = await Promise.all([
    Sponsorship.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Sponsorship.countDocuments(filter),
  ]);
  return success(res, { items, meta: buildMeta(total, page, limit) }, 'OK');
});
