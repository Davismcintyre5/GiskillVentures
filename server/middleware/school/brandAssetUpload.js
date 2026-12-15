import multer from 'multer';
import ApiError from '../../utils/apiError.js';

const imageAssets = new Set([
  'logoUrl',
  'logoDarkUrl',
  'logoLightUrl',
  'faviconUrl',
  'stampUrl',
  'certificateTemplateUrl',
  'receiptTemplateUrl',
  'directorSignatureUrl',
]);
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const letterheadTypes = [...imageTypes, 'application/pdf'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    const assetKey = req.params.assetKey;
    const allowedTypes = imageAssets.has(assetKey)
      ? imageTypes
      : assetKey === 'letterheadUrl'
        ? letterheadTypes
        : null;

    if (!allowedTypes) {
      callback(ApiError.badRequest('Unsupported brand asset.'));
      return;
    }

    if (!allowedTypes.includes(file.mimetype)) {
      callback(ApiError.badRequest('Unsupported file type for this brand asset.'));
      return;
    }

    callback(null, true);
  },
}).single('file');

export const uploadBrandAssetFile = (req, res, next) => {
  upload(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE'
        ? 'Brand asset exceeds the 10 MB upload limit.'
        : 'Invalid brand asset upload.';
      return next(ApiError.badRequest(message));
    }
    if (err) return next(err);
    return next();
  });
};

export default uploadBrandAssetFile;
