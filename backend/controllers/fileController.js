const fs = require('fs');
const path = require('path');
const env = require('../config/env');

const VALID_BUCKETS = new Set(['profiles', 'materials', 'assignments', 'submissions']);

function serveUploadedFile(req, res) {
  const { bucket, filename } = req.params;
  if (!VALID_BUCKETS.has(bucket)) {
    return res.status(400).json({ success: false, message: 'Invalid file category.' });
  }
  const safeFilename = path.basename(filename);
  const fullPath = path.join(env.upload.dir, bucket, safeFilename);
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ success: false, message: 'File not found.' });
  }
  return res.sendFile(fullPath);
}

module.exports = { serveUploadedFile };
