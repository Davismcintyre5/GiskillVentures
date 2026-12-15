import Module from '../../models/Module.js';
import Course from '../../models/Course.js';
import ApiError from '../../utils/apiError.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { success } from '../../utils/apiResponse.js';

export const listModules = asyncHandler(async (req, res) => {
  const courseId = req.params.courseId;
  const course = await Course.findOne({ _id: courseId, trainers: req.user.trainerRef }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');

  const modules = await Module.find({ course: courseId }).sort({ order: 1 }).lean();
  return success(res, modules, 'OK');
});

export const createModule = asyncHandler(async (req, res) => {
  const { title, description } = req.body;
  const courseId = req.params.courseId;

  const course = await Course.findOne({ _id: courseId, trainers: req.user.trainerRef }).lean();
  if (!course) throw ApiError.forbidden('You do not have access to this course');

  const count = await Module.countDocuments({ course: courseId });

  const module = await Module.create({
    course: courseId,
    title,
    description,
    order: count,
    isPublished: true,
  });

  return success(res, module, 'Module created');
});

export const updateModule = asyncHandler(async (req, res) => {
  const module = await Module.findById(req.params.id);
  if (!module) throw ApiError.notFound('Module not found');

  const allowed = ['title', 'description', 'order', 'isPublished'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) module[key] = req.body[key];
  }

  await module.save();
  return success(res, module, 'Module updated');
});

export const deleteModule = asyncHandler(async (req, res) => {
  const module = await Module.findById(req.params.id);
  if (!module) throw ApiError.notFound('Module not found');

  await module.deleteOne();
  return success(res, null, 'Module deleted');
});

export default { listModules, createModule, updateModule, deleteModule };