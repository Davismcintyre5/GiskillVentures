import multer from 'multer';
import ApiError from '../../utils/apiError.js';

const createUploadMiddleware = (fieldName, multiple) => {
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 25 * 1024 * 1024,
      files: multiple ? 10 : 1,
    },
  });
  const parse = multiple ? upload.array(fieldName, 10) : upload.single(fieldName);

  return (req, res, next) => {
    parse(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        return next(ApiError.badRequest(
          err.code === 'LIMIT_FILE_SIZE'
            ? 'File exceeds the 25 MB upload limit.'
            : err.code === 'LIMIT_FILE_COUNT'
              ? 'A maximum of 10 files may be uploaded.'
              : 'Invalid file upload.',
        ));
      }
      if (err) return next(err);
      return next();
    });
  };
};

export const uploadServiceRequestFiles = createUploadMiddleware('attachments', true);
export const uploadServiceWorkFile = createUploadMiddleware('file', false);
