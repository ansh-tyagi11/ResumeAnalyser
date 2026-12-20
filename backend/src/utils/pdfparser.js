import { PDFParse } from 'pdf-parse';

export default async function extractPdfText(pdfUrl) {
    const parser = new PDFParse({ url: pdfUrl });

    try {
        const result = await parser.getText();

        return result.text;
    } finally {
        await parser.destroy();
    }
}
