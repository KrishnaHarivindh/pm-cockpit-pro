const crypto = require("crypto");

function getEncryptionKey() {
  const secret = process.env.PII_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("PII_SECRET or JWT_SECRET must be configured.");
  }
  return crypto.createHash("sha256").update(secret).digest();
}

function isEncrypted(value) {
  return typeof value === "string" && value.startsWith("enc:");
}

function encryptText(value) {
  if (!value) return null;
  if (isEncrypted(value)) return value;

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(String(value), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `enc:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptText(value) {
  if (!value) return null;
  if (!isEncrypted(value)) return value;

  const [, ivText, tagText, encryptedText] = value.split(":");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivText, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagText, "base64"));

  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encryptedText, "base64")),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function hashEmail(email) {
  if (!email) return null;
  return crypto.createHash("sha256").update(normalizeEmail(email)).digest("hex");
}

function maskEmail(value) {
  const email = normalizeEmail(value);
  if (!email || !email.includes("@")) return "";

  const [name, domain] = email.split("@");
  if (!name) return `***@${domain}`;

  const visible = name.slice(0, Math.min(2, name.length));
  return `${visible}${"*".repeat(Math.max(2, name.length - visible.length))}@${domain}`;
}

function maskAadhar(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  const suffix = digits.slice(-4);
  return `XXXX-XXXX-${suffix.padStart(4, "X")}`;
}

function maskPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  const suffix = digits.slice(-4);
  return `${"*".repeat(Math.max(0, digits.length - 4))}${suffix}`;
}

module.exports = {
  decryptText,
  encryptText,
  hashEmail,
  isEncrypted,
  maskAadhar,
  maskEmail,
  maskPhone,
  normalizeEmail,
};
