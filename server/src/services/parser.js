import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import { HttpError } from '../middleware/error.js';

export async function extractText(file) {
  const isPdf = file.mimetype === 'application/pdf' || /\.pdf$/i.test(file.originalname);
  let text = '';
  if (isPdf) {
    const parser = new PDFParse({ data: file.buffer });
    try {
      text = (await parser.getText()).text;
    } finally {
      await parser.destroy();
    }
  } else {
    text = (await mammoth.extractRawText({ buffer: file.buffer })).value;
  }
  text = normalize(text);
  if (text.length < 80) {
    throw new HttpError(422, 'Could not read text from this file. If it is a scanned PDF, please upload a text-based PDF or DOCX.');
  }
  return { text, fileType: isPdf ? 'pdf' : 'docx' };
}

export function normalize(text) {
  return text
    .replace(/\r/g, '')
    .replace(/[\u2022\u25CF\u25AA\u25E6\u2023\u2043\uf0b7]/g, '•')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
