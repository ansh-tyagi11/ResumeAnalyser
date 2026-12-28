import { PDFParse } from 'pdf-parse';

export default async function extractPdfText(source) {
    const parser = Buffer.isBuffer(source)
        ? new PDFParse({ data: source })
        : new PDFParse({ url: source });

    try {
        const result = await parser.getText();

        return result.text;
    } finally {
        await parser.destroy();
    }
}
