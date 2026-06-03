import { PDFParse } from 'pdf-parse';

/**
 * Extract plain text from a policy PDF.
 *
 * pdf-parse v2 wraps pdf.js; we hand it the raw bytes and take the concatenated
 * document text. Page boundaries are intentionally discarded — chunking is done
 * downstream and the bot emits no source citations, so per-page structure adds
 * nothing. A parse failure (corrupt / not actually a PDF) propagates as a thrown
 * error, which the ingestion pipeline records as the document's failure reason.
 */
export async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    // Release pdf.js worker/document resources regardless of success.
    await parser.destroy();
  }
}
