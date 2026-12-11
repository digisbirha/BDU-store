import fs from 'fs/promises';

const signatures = {
  pdf: (bytes) => bytes.subarray(0, 5).toString('ascii') === '%PDF-',
  png: (bytes) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  jpeg: (bytes) => bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255])),
  zip: (bytes) => bytes.subarray(0, 2).toString('ascii') === 'PK',
  text: () => true,
};

const typeFor = (file) => file.mimetype === 'application/pdf' ? 'pdf'
  : file.mimetype === 'image/png' ? 'png'
    : file.mimetype === 'image/jpeg' ? 'jpeg'
      : file.mimetype === 'text/plain' ? 'text' : 'zip';

export const validateUploadedFile = async (req, res, next) => {
  if (!req.file) return next();
  try {
    const bytes = await fs.readFile(req.file.path);
    if (!signatures[typeFor(req.file)](bytes)) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ success: false, message: 'The uploaded file content does not match its declared type.' });
    }
    return next();
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    return next(error);
  }
};

export default validateUploadedFile;