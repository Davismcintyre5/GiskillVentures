import axios from 'axios';
import logger from '../utils/logger.js';

const MAX_BRAND_ASSET_BYTES = 5 * 1024 * 1024;

const getImageFormat = (buffer) => {
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
};

const getImageSize = (buffer, format) => {
  try {
    if (format === 'png') {
      return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
    }
    if (format === 'jpeg') {
      let offset = 2;
      while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buffer[offset + 1];
        if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
          offset += 2;
          continue;
        }
        const length = buffer.readUInt16BE(offset + 2);
        const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
        if (isFrame) {
          return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
        }
        offset += 2 + length;
      }
    }
  } catch {
    // Size is optional: callers fall back to a plain "fit" when it is missing.
  }
  return {};
};

const getCloudinaryUrl = (value) => {
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.hostname.toLowerCase() !== 'res.cloudinary.com' ||
    url.port ||
    url.username ||
    url.password
  ) {
    throw new Error('Unsupported branding asset host');
  }
  return url;
};

const convertWebpUrlToPng = (url) => {
  const uploadPath = '/upload/';
  const uploadIndex = url.pathname.indexOf(uploadPath);
  if (uploadIndex === -1) throw new Error('Unsupported Cloudinary asset URL');

  const prefix = url.pathname.slice(0, uploadIndex + uploadPath.length);
  const segments = url.pathname.slice(uploadIndex + uploadPath.length).split('/');
  const versionIndex = segments.findIndex((segment) => /^v\d+$/.test(segment));
  const transformEnd = versionIndex === -1 ? segments.length - 1 : versionIndex;
  const transforms = segments.slice(0, transformEnd);
  let formatFound = false;

  for (let index = 0; index < transforms.length; index += 1) {
    const parts = transforms[index].split(',');
    const formatIndex = parts.findIndex((part) => /^f_[a-z0-9]+$/i.test(part));
    if (formatIndex !== -1) {
      parts[formatIndex] = 'f_png';
      formatFound = true;
      transforms[index] = parts.join(',');
      break;
    }
  }

  if (!formatFound) transforms.push('f_png');
  const suffix = segments.slice(transformEnd).join('/');
  url.pathname = `${prefix}${transforms.length ? `${transforms.join('/')}/` : ''}${suffix}`;
  return url;
};

const downloadAsset = async (url) => {
  const response = await axios.get(url.href, {
    responseType: 'arraybuffer',
    timeout: 8_000,
    maxRedirects: 0,
    maxContentLength: MAX_BRAND_ASSET_BYTES,
    maxBodyLength: MAX_BRAND_ASSET_BYTES,
    headers: { Accept: 'image/png,image/jpeg,image/webp,application/pdf' },
  });
  return Buffer.from(response.data);
};

export const loadBrandAsset = async (value, assetName, allowPdf = false, purpose = 'document') => {
  if (!value) return null;

  try {
    const url = getCloudinaryUrl(value);
    let buffer = await downloadAsset(url);
    if (allowPdf && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { type: 'pdf', buffer };
    }

    let format = getImageFormat(buffer);
    if (format === 'webp') {
      buffer = await downloadAsset(convertWebpUrlToPng(url));
      format = getImageFormat(buffer);
    }
    if (format !== 'png' && format !== 'jpeg') {
      throw new Error('Unsupported branding asset format');
    }

    return {
      type: 'image',
      dataUri: `data:image/${format};base64,${buffer.toString('base64')}`,
      ...getImageSize(buffer, format),
    };
  } catch (error) {
    const details = axios.isAxiosError(error)
      ? { status: error.response?.status, code: error.code }
      : { reason: error instanceof Error ? error.message : 'Unknown asset error' };
    logger.warn({ asset: assetName, ...details }, `Unable to load ${purpose} branding asset`);
    return null;
  }
};
