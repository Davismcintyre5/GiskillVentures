import { Readable } from 'node:stream';
import cloudinary, { cloudinaryFolder } from '../config/cloudinary.js';
import logger from '../utils/logger.js';

const uploadBuffer = (
  buffer,
  { folder, resourceType = 'auto', publicId, tags, format, deliveryType } = {},
) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: cloudinaryFolder(folder),
        resource_type: resourceType,
        public_id: publicId,
        tags,
        format,
        ...(deliveryType ? { type: deliveryType } : {}),
        overwrite: false,
      },
      (err, result) => (err ? reject(err) : resolve(result)),
    );
    Readable.from(buffer).pipe(stream);
  });

export const uploadImage = (buffer, { folder = 'images', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'image', publicId });

export const uploadPdf = (buffer, { folder = 'pdfs', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'raw', publicId, format: 'pdf' });

export const uploadPrivatePdf = (buffer, { folder = 'pdfs', publicId } = {}) =>
  uploadBuffer(buffer, {
    folder,
    resourceType: 'raw',
    publicId,
    format: 'pdf',
    deliveryType: 'authenticated',
  });

export const uploadRaw = (buffer, { folder = 'files', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'raw', publicId });

export const uploadVideo = (buffer, { folder = 'videos', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'video', publicId });

export const uploadJson = (buffer, { folder = 'backups', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'raw', publicId, format: 'json' });

export const deleteAsset = async (publicId, resourceType = 'image', deliveryType) => {
  try {
    const options = { resource_type: resourceType };
    if (deliveryType) options.type = deliveryType;
    const result = await cloudinary.uploader.destroy(publicId, options);
    return result.result === 'ok';
  } catch (err) {
    logger.error({ err, publicId }, 'Cloudinary delete failed');
    return false;
  }
};

export const signedUrl = (
  publicId,
  { resourceType = 'image', deliveryType = 'authenticated', expiresInSeconds = 7 * 24 * 60 * 60 } = {},
) =>
  cloudinary.utils.private_download_url(publicId, resourceType === 'raw' ? 'pdf' : 'auto', {
    resource_type: resourceType,
    type: deliveryType,
    expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
  });

export default {
  uploadImage,
  uploadPdf,
  uploadPrivatePdf,
  uploadRaw,
  uploadVideo,
  uploadJson,
  deleteAsset,
  signedUrl,
};