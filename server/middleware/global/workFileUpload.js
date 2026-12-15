import multer from 'multer';
import ApiError from '../../utils/apiError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
}).single('file');

const uploadWorkFile = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return next(ApiError.badRequest(
        err.code === 'LIMIT_FILE_SIZE'
          ? 'File exceeds the 10 MB upload limit.'
          : 'Invalid file upload.'
      ));
    }
    if (err) return next(err);
    return next();
  });
};

export default uploadWorkFile;
