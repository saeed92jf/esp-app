// src/modules/forms/utils/pdf-client.ts
import { PDFDocument } from "pdf-lib";

export interface AcroFormFieldPreview {
  name: string;
  type: string;
}

/**
 * Inspects an uploaded AcroForm PDF entirely on the client via pdf-lib
 * so administrators see detected fillable PDF fields immediately.
 */
export async function inspectPdfAcroformFields(file: File): Promise<{
  pageCount: number;
  fields: AcroFormFieldPreview[];
}> {
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const form = doc.getForm();
  const rawFields = form.getFields();

  const fields: AcroFormFieldPreview[] = rawFields.map((f) => ({
    name: f.getName(),
    type: f.constructor?.name || "PDFTextField",
  }));

  return {
    pageCount: doc.getPageCount(),
    fields,
  };
}
