
import { CanvasFactory } from 'pdf-parse/worker';
import { PDFParse } from 'pdf-parse';

export default async function extractPdfText(source) {
    const parser = Buffer.isBuffer(source)
        ? new PDFParse({ data: source, CanvasFactory })
        : new PDFParse({ url: source, CanvasFactory });

    try {
        const result = await parser.getText();
        return result.text;
    } finally {
        await parser.destroy();
    }
}
