import { loadBrandAsset } from './brandAssetService.js';

export const loadDirectorSignature = async (school, documentType) => {
  const signing = school?.autoSignDocuments;
  if (!signing?.enabled || !signing[documentType]) return null;
  if (!school.directorSignatureUrl) {
    throw new Error('Automatic signing is enabled but no director signature has been uploaded');
  }

  const signature = await loadBrandAsset(
    school.directorSignatureUrl,
    'director signature',
    false,
    'document signing',
  );
  if (!signature || signature.type !== 'image') {
    throw new Error('Configured director signature could not be loaded');
  }

  return signature;
};
