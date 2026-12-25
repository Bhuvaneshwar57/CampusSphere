const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const env = require('./env');

const ALLOWED_EXTENSIONS = {
  profiles: ['.png', '.jpg', '.jpeg', '.webp'],
  materials: ['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.txt', '.md', '.png', '.jpg', '.jpeg'],
  assignments: ['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.txt', '.zip', '.png', '.jpg', '.jpeg'],
  submissions: ['.pdf', '.doc', '.docx', '.txt', '.zip', '.py', '.c', '.cpp', '.java', '.js', '.png', '.jpg', '.jpeg'],
};

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'text/x-python',
  'text/x-c',
  'text/x-c++src',
  'application/javascript',
  'text/javascript',
  'application/zip',
  'application/x-zip-compressed',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/octet-stream',
]);

function createUploader(bucket) {
  const targetDir = path.join(env.upload.dir, bucket);
  fs.mkdirSync(targetDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, targetDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      const safeName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
      cb(null, safeName);
    },
  });

  const allowedExts = ALLOWED_EXTENSIONS[bucket] || ALLOWED_EXTENSIONS.materials;

  const fileFilter = (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!allowedExts.includes(ext)) {
      return cb(new Error(`File extension '${ext}' is not allowed for ${bucket}. Allowed: ${allowedExts.join(', ')}`));
    }
    if (file.mimetype && !ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new Error(`MIME type '${file.mimetype}' is not permitted.`));
    }
    return cb(null, true);
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: env.upload.maxFileSizeMb * 1024 * 1024,
    },
  });
}

module.exports = {
  uploadProfile: createUploader('profiles'),
  uploadMaterial: createUploader('materials'),
  uploadAssignment: createUploader('assignments'),
  uploadSubmission: createUploader('submissions'),
  ALLOWED_EXTENSIONS,
};
