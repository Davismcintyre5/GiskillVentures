export const pick = (source, allowed) => {
  if (!source || typeof source !== 'object') return {};
  const out = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      out[key] = source[key];
    }
  }
  return out;
};

export const omit = (source, blocked) => {
  if (!source || typeof source !== 'object') return {};
  const out = { ...source };
  for (const key of blocked) delete out[key];
  return out;
};