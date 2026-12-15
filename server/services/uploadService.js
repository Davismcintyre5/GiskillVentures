import { Readable } from 'node:stream';
import cloudinary, { cloudinaryFolder } from '../config/cloudinary.js';
import logger from '../utils/logger.js';

const uploadBuffer = (buffer, { folder, resourceType = 'auto', publicId, tags, format } = {}) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: cloudinaryFolder(folder),
        resource_type: resourceType,
        public_id: publicId,
        tags,
        format,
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

export const uploadRaw = (buffer, { folder = 'files', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'raw', publicId });

export const uploadVideo = (buffer, { folder = 'videos', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'video', publicId });

export const uploadJson = (buffer, { folder = 'backups', publicId } = {}) =>
  uploadBuffer(buffer, { folder, resourceType: 'raw', publicId, format: 'json' });

export const deleteAsset = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    return result.result === 'ok';
  } catch (err) {
    logger.error({ err, publicId }, 'Cloudinary delete failed');
    return false;
  }
};

export const signedUrl = (publicId, { resourceType = 'image', expiresInSeconds = 7 * 24 * 60 * 60 } = {}) =>
  cloudinary.utils.private_download_url(publicId, 'auto', {
    resource_type: resourceType,
    expires_at: Math.floor(Date.now() / 1000) + expiresInSeconds,
  });

export default { uploadImage, uploadPdf, uploadRaw, uploadVideo, uploadJson, deleteAsset, signedUrl };