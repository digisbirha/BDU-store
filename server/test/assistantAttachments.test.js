import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import PDFDocument from 'pdfkit';
import JSZip from 'jszip';
import * as XLSX from '@e965/xlsx';
import {
  extractAssistantDocumentText,
  getAssistantAttachmentKind,
  validateAssistantAttachment,
} from '../src/services/assistantAttachments.js';

const attachment = (originalname, mimetype, buffer) => ({ originalname, mimetype, buffer });

const createPdf = async (text) => {
  const document = new PDFDocument();
  const chunks = [];
  document.on('data', (chunk) => chunks.push(chunk));
  const finished = once(document, 'end');
  document.text(text);
  document.end();
  await finished;
  return Buffer.concat(chunks);
};

const createDocx = async (text) => {
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p><w:sectPr/></w:body></w:document>`);
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
};

test('assistant attachment types require a supported extension and matching MIME type', () => {
  assert.equal(getAssistantAttachmentKind(attachment('report.pdf', 'application/pdf', Buffer.from('%PDF-'))), 'pdf');
  assert.equal(getAssistantAttachmentKind(attachment('report.pdf', 'text/plain', Buffer.from('%PDF-'))), null);
  assert.equal(getAssistantAttachmentKind(attachment('report.exe', 'application/pdf', Buffer.from('%PDF-'))), null);
});

test('assistant attachment validation rejects spoofed and oversized files', () => {
  assert.throws(
    () => validateAssistantAttachment(attachment('report.pdf', 'application/pdf', Buffer.from('not a PDF'))),
    /contents do not match/i,
  );
  assert.throws(
    () => validateAssistantAttachment(attachment('report.txt', 'text/plain', Buffer.alloc(15 * 1024 * 1024 + 1, 65))),
    /15 MB or smaller/i,
  );
});

test('assistant extracts text from supported document formats', async () => {
  const text = await extractAssistantDocumentText(attachment('note.txt', 'text/plain', Buffer.from('Verified note text.', 'utf8')));
  assert.equal(text, 'Verified note text.');

  const pdfBuffer = await createPdf('Verified PDF report content.');
  const pdfText = await extractAssistantDocumentText(attachment('report.pdf', 'application/pdf', pdfBuffer));
  assert.match(pdfText, /Verified PDF report content/);

  const docxBuffer = await createDocx('Verified DOCX note.');
  const docxText = await extractAssistantDocumentText(attachment(
    'note.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    docxBuffer,
  ));
  assert.match(docxText, /Verified DOCX note/);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Item', 'Quantity'], ['Paper', 12]]), 'Stock');
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  const spreadsheetText = await extractAssistantDocumentText(attachment(
    'stock.xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  ));
  assert.match(spreadsheetText, /Stock/);
  assert.match(spreadsheetText, /Paper/);
  assert.match(spreadsheetText, /12/);
});
