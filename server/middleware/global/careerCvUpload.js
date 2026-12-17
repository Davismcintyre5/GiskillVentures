import multer from 'multer';
import ApiError from '../../utils/apiError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const isPdf = file.mimetype === 'application/pdf'
      || (file.mimetype === 'application/octet-stream' && /\.pdf$/i.test(file.originalname));
    if (!isPdf) {
      callback(ApiError.badRequest('Upload a PDF CV.'));
      return;
    }
    callback(null, true);
  },
}).single('file');

const uploadCareerCv = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'CV exceeds the 10 MB upload limit.'
        : 'Invalid CV upload.';
      return next(ApiError.badRequest(message));
    }
    if (err) return next(err);
    if (!req.file) return next(ApiError.badRequest('Select a PDF CV to upload.'));
    return next();
  });
};

export default uploadCareerCv;
