import multer from 'multer';
import { HttpError } from './error.js';

const ALLOWED = new Map([
  ['application/pdf', 'pdf'],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'docx'],
]);

export const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED.has(file.mimetype) || /\.(pdf|docx)$/i.test(file.originalname)) return cb(null, true);
    cb(new HttpError(400, 'Only PDF and DOCX files are supported'));
  },
}).single('resume');
