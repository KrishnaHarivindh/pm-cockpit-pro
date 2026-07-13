const fs = require("fs");
const path = require("path");
const multer = require("multer");

const uploadRoot = path.join(__dirname, "..", "..", "uploads");
const documentsDir = path.join(uploadRoot, "documents");
const recordingsDir = path.join(uploadRoot, "recordings");
const workflowDir = path.join(uploadRoot, "workflows");

[uploadRoot, documentsDir, recordingsDir, workflowDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

function sanitizeName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

const blockedExtensions = new Set([".exe", ".bat", ".cmd", ".ps1", ".msi", ".apk", ".jar", ".js", ".html", ".htm", ".svg", ".php"]);
const documentExtensions = new Set([".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".png", ".jpg", ".jpeg", ".webp", ".txt"]);
const documentMimeTypes = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
]);
const recordingExtensions = new Set([".mp3", ".wav", ".m4a", ".aac", ".ogg", ".webm", ".mp4"]);

function createFileFilter({ extensions, mimeTypes, allowMimePrefix = [] }) {
  return (req, file, cb) => {
    const extension = path.extname(file.originalname || "").toLowerCase();

    if (blockedExtensions.has(extension) || !extensions.has(extension)) {
      return cb(new Error("File type is not allowed"));
    }

    const mimeAllowed =
      !mimeTypes ||
      mimeTypes.has(file.mimetype) ||
      allowMimePrefix.some((prefix) => file.mimetype.startsWith(prefix));

    if (!mimeAllowed) {
      return cb(new Error("File MIME type is not allowed"));
    }

    return cb(null, true);
  };
}

function createStorage(destinationDir) {
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, destinationDir),
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      cb(null, `${timestamp}-${sanitizeName(file.originalname)}`);
    },
  });
}

const documentUpload = multer({
  storage: createStorage(documentsDir),
  limits: { fileSize: Number(process.env.MAX_DOCUMENT_UPLOAD_BYTES || 15 * 1024 * 1024) },
  fileFilter: createFileFilter({ extensions: documentExtensions, mimeTypes: documentMimeTypes }),
});
const recordingUpload = multer({
  storage: createStorage(recordingsDir),
  limits: { fileSize: Number(process.env.MAX_RECORDING_UPLOAD_BYTES || 200 * 1024 * 1024) },
  fileFilter: createFileFilter({
    extensions: recordingExtensions,
    mimeTypes: null,
    allowMimePrefix: ["audio/", "video/"],
  }),
});
const workflowUpload = multer({
  storage: createStorage(workflowDir),
  limits: { fileSize: Number(process.env.MAX_DOCUMENT_UPLOAD_BYTES || 15 * 1024 * 1024) },
  fileFilter: createFileFilter({ extensions: documentExtensions, mimeTypes: documentMimeTypes }),
});

module.exports = {
  documentUpload,
  recordingUpload,
  workflowUpload,
  uploadRoot,
};
