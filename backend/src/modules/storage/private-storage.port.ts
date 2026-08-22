import { ReadStream } from "node:fs";

export const PRIVATE_STORAGE = Symbol("PRIVATE_STORAGE");

export type StoredObject = {
  stream: ReadStream;
  size: number;
  absolutePath: string;
};

export interface PrivateStoragePort {
  put(key: string, data: Buffer): Promise<void>;
  open(key: string): Promise<StoredObject>;
  delete(key: string): Promise<void>;
}
