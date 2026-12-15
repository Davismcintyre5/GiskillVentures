export type CourseMaterialType = 'file' | 'video' | 'link';
export type CourseMaterialSource = 'upload' | 'link';

export type CourseMaterialCourse = {
  _id: string;
  title: string;
};

export type CourseMaterial = {
  _id: string;
  course: CourseMaterialCourse | string;
  title: string;
  description: string;
  type: CourseMaterialType;
  source: CourseMaterialSource;
  url: string;
  fileName: string;
  mimeType: string;
  createdAt: string;
};

export type MaterialInputMode = 'file' | 'video-file' | 'video-link' | 'external-link';

export type CourseMaterialDraft = {
  courseId: string;
  title: string;
  description: string;
  mode: MaterialInputMode;
  url: string;
  file: File | null;
};
