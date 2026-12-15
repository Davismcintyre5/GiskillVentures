import { request } from '../axios';
import type { ApiResponse } from '@/types/common';
import type { School } from '@/types/school';

export const getSchool = async () => {
  const res = await request<ApiResponse<School>>({ url: '/school/school', method: 'GET' });
  return res.data;
};

export const updateSchool = async (payload: Partial<School>) => {
  const res = await request<ApiResponse<School>>({ url: '/school/school', method: 'PATCH', data: payload });
  return res.data;
};

export type SchoolBrandAssetKey =
  | 'logoUrl'
  | 'logoDarkUrl'
  | 'logoLightUrl'
  | 'faviconUrl'
  | 'stampUrl'
  | 'certificateTemplateUrl'
  | 'receiptTemplateUrl'
  | 'directorSignatureUrl'
  | 'letterheadUrl';

export const uploadSchoolBrandAsset = async (assetKey: SchoolBrandAssetKey, file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await request<ApiResponse<{ url: string; publicId: string }>>({
    url: `/school/school/assets/${assetKey}`,
    method: 'POST',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};