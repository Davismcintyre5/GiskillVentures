import Lesson from '../../models/Lesson.js';
import Module from '../../models/Module.js';
import Course from '../../models/Course.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';
import { uploadPdf, uploadVideo } from '../../services/uploadService.js';

export const listLessons = asyncHandler(async (req, res) => {
  const moduleId = req.params.moduleId;
  const module = await Module.findById(moduleId).lean();
  if (!module) throw ApiError.notFound('Module not found');

  const course = await Course.findOne({ _id: module.course, trainers: req.user.trainerRef }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this module');

  const lessons = await Lesson.find({ module: moduleId }).sort({ order: 1 }).lean();
  return success(res, lessons, 'OK');
});

export const createLesson = asyncHandler(async (req, res) => {
  const { title, type, content, videoUrl, pdfUrl, externalLink, durationMinutes } = req.body;
  const moduleId = req.params.moduleId;

  const module = await Module.findById(moduleId);
  if (!module) throw ApiError.notFound('Module not found');

  const course = await Course.findOne({ _id: module.course, trainers: req.user.trainerRef }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this module');

  const count = await Lesson.countDocuments({ module: moduleId });

  const lesson = await Lesson.create({
    module: moduleId,
    course: module.course,
    title,
    type,
    content,
    videoUrl,
    pdfUrl,
    externalLink,
    durationMinutes: durationMinutes || 0,
    order: count,
    isPublished: true,
    createdBy: req.user.id,
  });

  return success(res, lesson, 'Lesson created');
});

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest('No file uploaded');

  const { type } = req.query;

  let result;
  if (type === 'video') {
    result = await uploadVideo(req.file.buffer, { folder: 'lessons' });
  } else {
    result = await uploadPdf(req.file.buffer, { folder: 'lessons' });
  }

  return success(res, { url: result.secure_url, publicId: result.public_id }, 'File uploaded');
});

export const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw ApiError.notFound('Lesson not found');

  const allowed = [
    'title', 'type', 'content', 'videoUrl', 'pdfUrl', 'externalLink',
    'durationMinutes', 'order', 'isPublished', 'attachments'
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) lesson[key] = req.body[key];
  }

  await lesson.save();
  return success(res, lesson, 'Lesson updated');
});

export default { listLessons, createLesson, uploadFile, updateLesson };