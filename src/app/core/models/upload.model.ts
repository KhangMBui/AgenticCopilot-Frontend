export interface UploadResponse {
  message?: string;
  filename?: string;
  document_id?: number;
  [key: string]: unknown;
}

export interface UploadedFile {
  name: string;
  size: number;
  uploadedAt: Date;
  success: boolean;
}
