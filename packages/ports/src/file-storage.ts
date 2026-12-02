export interface FileObject {
  readonly id: string;
  readonly storageKey: string;
  readonly filename: string;
  readonly mimeType: string;
  readonly size: number;
  readonly checksum: string | null;
  readonly createdAt: string | null;
}

export interface UploadFileInput {
  readonly filename: string;
  readonly mimeType: string;
  readonly body: Uint8Array;
  readonly publicId?: string;
}

export interface FileStorageCapabilityProfile {
  readonly download: boolean;
  readonly delete: boolean;
  readonly checksum: boolean;
  readonly signedUrls: boolean;
}

export interface FileStoragePort {
  readonly capabilities: FileStorageCapabilityProfile;
  upload(input: UploadFileInput): Promise<FileObject>;
  download(id: string): Promise<Uint8Array | null>;
  delete(id: string): Promise<boolean>;
  signedUrl?(id: string, expiresInSeconds: number): Promise<string>;
}
