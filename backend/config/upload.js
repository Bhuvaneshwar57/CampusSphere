
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const supabase = require('./supabase');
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
  const allowedExts = ALLOWED_EXTENSIONS[bucket];

  const upload = multer({
    storage: multer.memoryStorage(),
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();

      if (!allowedExts.includes(ext)) {
        return cb(new Error(`File extension '${ext}' is not allowed.`));
      }

      if (file.mimetype && !ALLOWED_MIMES.has(file.mimetype)) {
        return cb(new Error(`MIME type '${file.mimetype}' is not permitted.`));
      }

      return cb(null, true);
    },
    limits: {
      fileSize: env.upload.maxFileSizeMb * 1024 * 1024,
    },
  });

  return {
    single(fieldName) {
      const parseFile = upload.single(fieldName);

      return (req, res, next) => {
        parseFile(req, res, async (parseError) => {
          if (parseError) return next(parseError);
          if (!req.file) return next();

          try {
            const ext = path.extname(req.file.originalname || '').toLowerCase();
            const filename = `${crypto.randomUUID()}${ext}`;

            const { error } = await supabase.storage
              .from(bucket)
              .upload(filename, req.file.buffer, {
                contentType: req.file.mimetype || 'application/octet-stream',
                upsert: false,
              });

            if (error) throw error;

            req.file.filename = filename;
            req.file.storageBucket = bucket;

            return next();
          } catch (error) {
            return next(error);
          }
        });
      };
    },
  };
}

module.exports = {
  uploadProfile: createUploader('profiles'),
  uploadMaterial: createUploader('materials'),
  uploadAssignment: createUploader('assignments'),
  uploadSubmission: createUploader('submissions'),
  ALLOWED_EXTENSIONS,
};
