import mongoose from 'mongoose';
import Course from '../../models/Course.js';
import CourseMaterial from '../../models/CourseMaterial.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { deleteAsset, uploadImage, uploadPdf, uploadVideo } from '../../services/uploadService.js';
import logger from '../../utils/logger.js';

const requireAssignedCourse = async (trainerId, courseId) => {
  if (!mongoose.isValidObjectId(courseId)) throw ApiError.badRequest('Invalid course.');
  const course = await Course.findOne({ _id: courseId, trainers: trainerId }).select('_id').lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course.');
  return course;
};

const hasValidFileSignature = (file) => {
  const { buffer, mimetype } = file;
  if (mimetype === 'application/pdf') return buffer.subarray(0, 1024).toString('ascii').includes('%PDF-');
  if (mimetype === 'image/jpeg') return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimetype === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (mimetype === 'image/webp') {
    return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  if (mimetype === 'image/gif') {
    const header = buffer.toString('ascii', 0, 6);
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (mimetype === 'video/mp4' || mimetype === 'video/quicktime') {
    return buffer.toString('ascii', 4, 8) === 'ftyp';
  }
  if (mimetype === 'video/webm') {
    return buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
  }
  return false;
};

const getUploadedMaterial = async (file) => {
  const maxBytes = file.mimetype === 'application/pdf'
    ? 10 * 1024 * 1024
    : file.mimetype.startsWith('image/')
      ? 5 * 1024 * 1024
      : 100 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw ApiError.badRequest(
      file.mimetype === 'application/pdf'
        ? 'PDF files cannot exceed 10 MB.'
        : file.mimetype.startsWith('image/')
          ? 'Image files cannot exceed 5 MB.'
          : 'Video files cannot exceed 100 MB.',
    );
  }
  if (!hasValidFileSignature(file)) {
    throw ApiError.badRequest('File contents do not match an allowed PDF, image, or video type.');
  }

  let uploaded;
  let resourceType;
  if (file.mimetype === 'application/pdf') {
    uploaded = await uploadPdf(file.buffer, { folder: 'course-materials' });
    resourceType = 'raw';
  } else if (file.mimetype.startsWith('video/')) {
    uploaded = await uploadVideo(file.buffer, { folder: 'course-materials' });
    resourceType = 'video';
  } else {
    uploaded = await uploadImage(file.buffer, { folder: 'course-materials' });
    resourceType = 'image';
  }

  return {
    url: uploaded.secure_url,
    type: file.mimetype.startsWith('video/') ? 'video' : 'file',
    source: 'upload',
    fileName: String(file.originalname || 'material').replace(/[\\/\r\n"]/g, '_').slice(0, 255),
    mimeType: file.mimetype,
    publicId: uploaded.public_id,
    resourceType,
  };
};

const normalizeExternalUrl = (value) => {
  const normalizedValue = String(value || '').trim();
  if (!normalizedValue || normalizedValue.length > 2048) {
    throw ApiError.badRequest('Enter a valid external URL.');
  }
  let url;
  try {
    url = new URL(normalizedValue);
  } catch {
    throw ApiError.badRequest('Enter a valid external URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw ApiError.badRequest('External URLs must use HTTP or HTTPS.');
  }
  return url.toString();
};

const setMaterialContent = async (material, { source, type, url, file }) => {
  if (file) {
    const uploaded = await getUploadedMaterial(file);
    Object.assign(material, uploaded);
    return uploaded;
  }

  if (source === 'link') {
    if (!['video', 'link'].includes(type)) {
      throw ApiError.badRequest('Choose a video link or an external link.');
    }
    Object.assign(material, {
      source: 'link',
      type,
      url: normalizeExternalUrl(url),
      fileName: '',
      mimeType: '',
      publicId: '',
      resourceType: '',
    });
    return null;
  }

  if (source !== 'upload' || material.isNew || material.source !== 'upload' || type !== material.type) {
    throw ApiError.badRequest('Select a file to upload.');
  }
  return null;
};

const removeOldAsset = async (material) => {
  if (!material.publicId || !material.resourceType) return;
  const deleted = await deleteAsset(material.publicId, material.resourceType);
  if (!deleted) {
    logger.warn({ materialId: material._id, publicId: material.publicId }, 'Could not remove replaced course material file');
  }
};

export const listMaterials = asyncHandler(async (req, res) => {
  const trainerId = req.user.trainerRef;
  const courseFilter = {};
  if (req.query.courseId) {
    await requireAssignedCourse(trainerId, req.query.courseId);
    courseFilter.course = req.query.courseId;
  } else {
    const courses = await Course.find({ trainers: trainerId }).select('_id').lean();
    courseFilter.course = { $in: courses.map((course) => course._id) };
  }

  const materials = await CourseMaterial.find(courseFilter)
    .populate('course', 'title')
    .sort({ createdAt: -1 })
    .lean();
  return success(res, materials, 'OK');
});

export const createMaterial = asyncHandler(async (req, res) => {
  const { courseId, title, description } = req.body;
  await requireAssignedCourse(req.user.trainerRef, courseId);
  const normalizedTitle = String(title || '').trim();
  if (!normalizedTitle) throw ApiError.badRequest('Material title is required.');
  if (normalizedTitle.length > 160) throw ApiError.badRequest('Material titles cannot exceed 160 characters.');
  const normalizedDescription = String(description || '').trim();
  if (normalizedDescription.length > 2000) throw ApiError.badRequest('Descriptions cannot exceed 2,000 characters.');

  const material = new CourseMaterial({
    course: courseId,
    title: normalizedTitle,
    description: normalizedDescription,
    createdBy: req.user.id,
  });
  const source = String(req.body.source || (req.file ? 'upload' : 'link'));
  const type = String(req.body.type || '');
  await setMaterialContent(material, { source, type, url: req.body.url, file: req.file });
  try {
    await material.save();
  } catch (error) {
    await removeOldAsset(material);
    throw error;
  }
  return success(res, material, 'Study material created.');
});

export const updateMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.notFound('Study material not found.');
  const material = await CourseMaterial.findById(req.params.id);
  if (!material) throw ApiError.notFound('Study material not found.');

  const courseId = req.body.courseId || material.course.toString();
  await requireAssignedCourse(req.user.trainerRef, courseId);
  const oldAsset = material.publicId && material.resourceType
    ? { publicId: material.publicId, resourceType: material.resourceType }
    : null;
  const normalizedTitle = req.body.title === undefined
    ? material.title
    : String(req.body.title).trim();
  if (!normalizedTitle) throw ApiError.badRequest('Material title is required.');
  if (normalizedTitle.length > 160) throw ApiError.badRequest('Material titles cannot exceed 160 characters.');

  material.course = courseId;
  material.title = normalizedTitle;
  if (req.body.description !== undefined) {
    const description = String(req.body.description).trim();
    if (description.length > 2000) throw ApiError.badRequest('Descriptions cannot exceed 2,000 characters.');
    material.description = description;
  }
  const source = String(req.body.source || material.source);
  const type = String(req.body.type || material.type);
  const uploaded = await setMaterialContent(material, {
    source,
    type,
    url: req.body.url || (material.source === 'link' ? material.url : ''),
    file: req.file,
  });
  try {
    await material.save();
  } catch (error) {
    if (uploaded) await removeOldAsset({ ...material.toObject(), ...uploaded });
    throw error;
  }

  if (oldAsset && (uploaded || source === 'link')) {
    await removeOldAsset({ ...material.toObject(), ...oldAsset });
  }
  return success(res, material, 'Study material updated.');
});

export const deleteMaterial = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.notFound('Study material not found.');
  const material = await CourseMaterial.findById(req.params.id);
  if (!material) throw ApiError.notFound('Study material not found.');
  await requireAssignedCourse(req.user.trainerRef, material.course);

  await material.deleteOne();
  await removeOldAsset(material);
  return success(res, null, 'Study material deleted.');
});

export default { listMaterials, createMaterial, updateMaterial, deleteMaterial };
