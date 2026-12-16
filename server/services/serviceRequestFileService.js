import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { deleteAsset, uploadRaw } from './uploadService.js';

const getOriginalFilename = (filename) => {
  const baseName = String(filename || 'file').split(/[\\/]/).pop();
  return baseName.replace(/[\u0000-\u001f]/g, '').slice(0, 255) || 'file';
};

export const uploadServiceRequestFile = async (file, folder) => {
  const filename = getOriginalFilename(file.originalname);
  const extension = extname(filename);
  const safeBaseName = filename
    .slice(0, filename.length - extension.length)
    .replace(/[^\w-]/g, '_')
    .slice(0, Math.max(1, 200 - extension.length)) || 'file';
  const publicId = `${randomUUID()}-${safeBaseName}${extension}`;
  const uploaded = await uploadRaw(file.buffer, { folder, publicId });

  return {
    url: uploaded.secure_url,
    filename,
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type,
  };
};

export const deleteServiceRequestFiles = async (files) => {
  await Promise.allSettled(
    files.map((file) => deleteAsset(file.publicId, file.resourceType || 'raw')),
  );
};
