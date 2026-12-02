import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { FileObject, FileStorageCapabilityProfile, FileStoragePort, UploadFileInput } from '../../../ports/src/file-storage';

export interface LocalFileStorageOptions {
  readonly root: string;
}

export function createLocalFileStorageAdapter({ root }: LocalFileStorageOptions): FileStoragePort {
  const capabilities: FileStorageCapabilityProfile = {
    download: true,
    delete: true,
    checksum: true,
    signedUrls: false,
  };
  const resolve = (id: string): string => path.join(root, path.basename(id));
  return {
    capabilities,
    async upload(input: UploadFileInput): Promise<FileObject> {
      const id = input.publicId ?? createHash('sha256').update(input.filename).update(Buffer.from(input.body)).digest('hex');
      await fs.mkdir(root, { recursive: true });
      await fs.writeFile(resolve(id), input.body);
      return {
        id,
        storageKey: id,
        filename: input.filename,
        mimeType: input.mimeType,
        size: input.body.byteLength,
        checksum: id,
        createdAt: new Date().toISOString(),
      };
    },
    async download(id: string): Promise<Uint8Array | null> {
      try {
        return new Uint8Array(await fs.readFile(resolve(id)));
      } catch {
        return null;
      }
    },
    async delete(id: string): Promise<boolean> {
      try {
        await fs.unlink(resolve(id));
        return true;
      } catch {
        return false;
      }
    },
  };
}
