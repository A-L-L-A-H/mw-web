import type { FileStoragePort } from '@allah-com/ports';

export interface UploadUiProps {
  readonly files: FileStoragePort;
  readonly filename: string;
  readonly body: Uint8Array;
}

export async function uploadWithPort({ files, filename, body }: UploadUiProps) {
  const mimeType = 'application/octet-stream';
  return files.upload({ filename, mimeType, body });
}
