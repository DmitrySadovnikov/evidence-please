import { mkdir, writeFile, readFile, unlink } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";

export async function ensureUploadDir(subdir?: string): Promise<string> {
  const dir = subdir ? join(UPLOAD_DIR, subdir) : UPLOAD_DIR;
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
  return dir;
}

export async function saveFile(
  caseId: string,
  filename: string,
  data: Buffer
): Promise<string> {
  const dir = await ensureUploadDir(caseId);
  const filePath = join(dir, filename);
  await writeFile(filePath, data);
  return filePath;
}

export async function savePageImage(
  caseId: string,
  documentId: string,
  pageNumber: number,
  data: Buffer
): Promise<string> {
  const dir = await ensureUploadDir(join(caseId, documentId, "pages"));
  const filePath = join(dir, `page-${pageNumber}.png`);
  await writeFile(filePath, data);
  return filePath;
}

export async function readFileBuffer(filePath: string): Promise<Buffer> {
  return readFile(filePath);
}

export async function deleteFile(filePath: string): Promise<void> {
  try {
    await unlink(filePath);
  } catch {
    // Ignore if file doesn't exist
  }
}

export function getUploadDir(): string {
  return UPLOAD_DIR;
}
