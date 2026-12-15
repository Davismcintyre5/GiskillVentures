import multer from 'multer';
import ApiError from '../../utils/apiError.js';

const allowedTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      callback(ApiError.badRequest('Upload a PDF, image, or supported video file.'));
      return;
    }
    callback(null, true);
  },
}).single('file');

const uploadCourseMaterialFile = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return next(ApiError.badRequest(
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Material files cannot exceed 100 MB.'
          : 'Invalid material file upload.',
      ));
    }
    if (err) return next(err);
    return next();
  });
};

export default uploadCourseMaterialFile;
