import path from 'node:path';
import { TextDecoder } from 'node:util';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import * as XLSX from '@e965/xlsx';
import yauzl from 'yauzl';

export const MAX_ASSISTANT_ATTACHMENT_BYTES = 15 * 1024 * 1024;
export const MAX_ASSISTANT_DOCUMENT_CHARS = 12000;

const MAX_ZIP_ENTRIES = 2000;
const MAX_ZIP_ENTRY_BYTES = 15 * 1024 * 1024;
const MAX_ZIP_UNCOMPRESSED_BYTES = 30 * 1024 * 1024;

const supportedTypes = {
  '.pdf': { kind: 'pdf', mimeTypes: ['application/pdf'] },
  '.docx': { kind: 'docx', mimeTypes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'] },
  '.xlsx': { kind: 'xlsx', mimeTypes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'] },
  '.txt': { kind: 'text', mimeTypes: ['text/plain'] },
  '.png': { kind: 'image', mimeTypes: ['image/png'] },
  '.jpg': { kind: 'image', mimeTypes: ['image/jpeg'] },
  '.jpeg': { kind: 'image', mimeTypes: ['image/jpeg'] },
  '.gif': { kind: 'image', mimeTypes: ['image/gif'] },
  '.webp': { kind: 'image', mimeTypes: ['image/webp'] },
  '.wav': { kind: 'audio', mimeTypes: ['audio/wav', 'audio/x-wav'] },
  '.mp3': { kind: 'audio', mimeTypes: ['audio/mpeg', 'audio/mp3'] },
  '.m4a': { kind: 'audio', mimeTypes: ['audio/mp4', 'audio/x-m4a'] },
  '.mp4': { kind: 'audio', mimeTypes: ['audio/mp4'] },
  '.webm': { kind: 'audio', mimeTypes: ['audio/webm'] },
  '.ogg': { kind: 'audio', mimeTypes: ['audio/ogg', 'application/ogg'] },
};

const attachmentError = (message, statusCode = 400) => Object.assign(new Error(message), { statusCode });

export const getAssistantAttachmentKind = (file) => {
  const extension = path.extname(file?.originalname || file?.name || '').toLowerCase();
  const type = supportedTypes[extension];
  return type?.mimeTypes.includes(file?.mimetype) ? type.kind : null;
};

export const validateAssistantAttachment = (file) => {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer)) {
    throw attachmentError('The attachment could not be read. Please choose it again.');
  }
  if (file.buffer.length > MAX_ASSISTANT_ATTACHMENT_BYTES) {
    throw attachmentError('Attachments must be 15 MB or smaller.', 413);
  }

  const kind = getAssistantAttachmentKind(file);
  if (!kind) {
    throw attachmentError('Supported attachments are PDF, DOCX, XLSX, TXT, PNG, JPG, GIF, WEBP, and common audio files.');
  }

  const extension = path.extname(file.originalname || file.name || '').toLowerCase();
  const bytes = file.buffer;
  const isZip = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isPdf = bytes.subarray(0, 5).toString('ascii') === '%PDF-';
  const isPng = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isGif = ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii'));
  const isWebp = bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';

  if ((extension === '.pdf' && !isPdf)
    || (['.docx', '.xlsx'].includes(extension) && !isZip)
    || (extension === '.png' && !isPng)
    || (['.jpg', '.jpeg'].includes(extension) && !isJpeg)
    || (extension === '.gif' && !isGif)
    || (extension === '.webp' && !isWebp)
    || (extension === '.txt' && bytes.includes(0))) {
    throw attachmentError('The file contents do not match the selected file type.');
  }

  return kind;
};

const inspectZipArchive = (buffer) => new Promise((resolve, reject) => {
  let zipFile;
  let settled = false;
  let entryCount = 0;
  let uncompressedBytes = 0;

  const fail = (error) => {
    if (settled) return;
    settled = true;
    zipFile?.close();
    reject(error);
  };

  yauzl.fromBuffer(buffer, { lazyEntries: true, autoClose: true }, (error, archive) => {
    if (error) {
      reject(attachmentError('The office document could not be opened safely.'));
      return;
    }

    zipFile = archive;
    archive.on('error', () => fail(attachmentError('The office document could not be opened safely.')));
    archive.on('end', () => {
      if (settled) return;
      settled = true;
      resolve();
    });
    archive.on('entry', (entry) => {
      entryCount += 1;
      uncompressedBytes += entry.uncompressedSize;
      if (
        entryCount > MAX_ZIP_ENTRIES
        || entry.uncompressedSize > MAX_ZIP_ENTRY_BYTES
        || uncompressedBytes > MAX_ZIP_UNCOMPRESSED_BYTES
        || (entry.generalPurposeBitFlag & 1) !== 0
        || entry.fileName.startsWith('/')
        || entry.fileName.split(/[\\/]/).includes('..')
      ) {
        fail(attachmentError('The office document exceeds safe processing limits.'));
        return;
      }
      archive.readEntry();
    });
    archive.readEntry();
  });
});

const trimDocumentText = (text) => text.replace(/\u0000/g, '').trim().slice(0, MAX_ASSISTANT_DOCUMENT_CHARS);

export const extractAssistantDocumentText = async (file) => {
  const kind = validateAssistantAttachment(file);
  let extracted;

  if (kind === 'text') {
    try {
      extracted = new TextDecoder('utf-8', { fatal: true }).decode(file.buffer);
    } catch {
      throw attachmentError('The TXT file must use valid UTF-8 text.');
    }
  } else if (kind === 'pdf') {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText({ first: 1, last: 10 });
      extracted = result.text;
    } catch {
      throw attachmentError('The PDF could not be read. Check that it is not damaged or password-protected.');
    } finally {
      await parser.destroy();
    }
  } else if (kind === 'docx' || kind === 'xlsx') {
    await inspectZipArchive(file.buffer);
    if (kind === 'docx') {
      try {
        const result = await mammoth.extractRawText({ buffer: file.buffer });
        extracted = result.value;
      } catch {
        throw attachmentError('The DOCX document could not be read.');
      }
    } else {
      try {
        const workbook = XLSX.read(file.buffer, {
          type: 'buffer',
          cellFormula: false,
          cellHTML: false,
          cellNF: false,
          sheetRows: 100,
        });
        extracted = workbook.SheetNames.slice(0, 20)
          .map((sheetName) => `${sheetName}\n${XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName])}`)
          .join('\n\n');
      } catch {
        throw attachmentError('The XLSX workbook could not be read.');
      }
    }
  } else {
    throw attachmentError('This attachment is not a supported text document.');
  }

  const text = trimDocumentText(extracted || '');
  if (!text) throw attachmentError('No readable text was found in the attached document.');
  return text;
};
