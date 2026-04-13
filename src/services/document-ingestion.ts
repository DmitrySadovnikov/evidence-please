import { readFileBuffer, savePageImage } from "@/lib/storage";
import sharp from "sharp";

export interface IngestedPage {
  pageNumber: number;
  imagePath: string;
  width: number;
  height: number;
}

export async function ingestDocument(
  caseId: string,
  documentId: string,
  filePath: string,
  mimeType: string
): Promise<IngestedPage[]> {
  if (mimeType === "application/pdf") {
    return ingestPdf(caseId, documentId, filePath);
  }

  if (mimeType.startsWith("image/")) {
    return ingestImage(caseId, documentId, filePath);
  }

  throw new Error(`Unsupported mime type: ${mimeType}`);
}

async function ingestImage(
  caseId: string,
  documentId: string,
  filePath: string
): Promise<IngestedPage[]> {
  const buffer = await readFileBuffer(filePath);
  const metadata = await sharp(buffer).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;

  // Convert to PNG for consistency
  const pngBuffer = await sharp(buffer).png().toBuffer();
  const imagePath = await savePageImage(caseId, documentId, 1, pngBuffer);

  return [{ pageNumber: 1, imagePath, width, height }];
}

async function ingestPdf(
  caseId: string,
  documentId: string,
  filePath: string
): Promise<IngestedPage[]> {
  // Dynamic import for pdfjs-dist (legacy build works in Node)
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");

  const data = await readFileBuffer(filePath);
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(data) });
  const pdf = await loadingTask.promise;
  const pages: IngestedPage[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 }); // 2x for better OCR quality

    // Use canvas to render
    const { createCanvas } = await import("canvas");
    const canvas = createCanvas(viewport.width, viewport.height);
    const context = canvas.getContext("2d");

    await page.render({
      canvasContext: context as unknown as CanvasRenderingContext2D,
      viewport,
      canvas: canvas as unknown as HTMLCanvasElement,
    }).promise;

    const pngBuffer = canvas.toBuffer("image/png");
    const imagePath = await savePageImage(caseId, documentId, i, pngBuffer);

    pages.push({
      pageNumber: i,
      imagePath,
      width: Math.round(viewport.width),
      height: Math.round(viewport.height),
    });
  }

  return pages;
}
