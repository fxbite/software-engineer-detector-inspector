import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { WriteError } from '../errors.js';

export async function writeImage(data: Buffer, path: string): Promise<void> {
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, data);
  } catch (e) {
    throw new WriteError(`cannot write image to ${path}: ${(e as Error).message}`);
  }
}
