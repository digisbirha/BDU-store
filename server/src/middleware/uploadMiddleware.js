import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const uploadDir = fileURLToPath(new URL('../../uploads/', import.meta.url));
const allowedMimeTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'text/plain', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);
const allowedExtensions = new Set(['.pdf', '.jpg', '.jpeg', '.png', '.txt', '.xlsx', '.docx']);

// Ensure uploads directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
  }
});

export const upload = multer({
  storage: storage,
  limits: { fileSize: Math.min(Math.max(Number(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, 1024), 25 * 1024 * 1024) },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) return cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'document'));
    cb(null, true);
  },
});

export default upload;
