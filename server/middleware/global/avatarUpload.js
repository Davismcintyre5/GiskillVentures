import multer from 'multer';
import ApiError from '../../utils/apiError.js';

const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!allowedImageTypes.has(file.mimetype)) {
      callback(ApiError.badRequest('Upload a JPEG, PNG, or WebP image.'));
      return;
    }
    callback(null, true);
  },
}).single('file');

const uploadAvatarFile = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'Avatar image exceeds the 5 MB upload limit.'
        : 'Invalid avatar upload.';
      return next(ApiError.badRequest(message));
    }
    if (err) return next(err);
    return next();
  });
};

export default uploadAvatarFile;
