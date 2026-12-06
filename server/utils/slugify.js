import { SLUG_REGEX } from './constants.js';

export const slugify = (input) => {
  if (!input) return '';
  return String(input)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

export const isValidSlug = (value) => SLUG_REGEX.test(value);

export const uniqueSlug = async (Model, base, excludeId = null) => {
  let candidate = slugify(base) || 'item';
  let suffix = 1;
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Model.exists(query);
    if (!exists) return candidate;
    candidate = `${slugify(base)}-${suffix++}`;
  }
};