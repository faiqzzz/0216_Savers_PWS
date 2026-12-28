const fs = require("fs");
const path = require("path");
const env = require("../config/env");
const AppError = require("../utils/AppError");

function isSupabaseConfigured() {
  return Boolean(env.supabaseUrl && env.supabaseServiceRoleKey);
}

function getLocalUploadDir() {
  const dir = process.env.VERCEL
    ? path.join("/tmp", "uploads")
    : path.join(__dirname, "..", "uploads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function sanitizeFilename(originalname) {
  const safe = String(originalname || "receipt.png").replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${Date.now()}-${safe}`;
}

async function uploadReceiptFile(userId, file) {
  if (!file || !file.buffer) {
    throw new AppError("File gambar bukti transaksi wajib diunggah.", 400, "FILE_REQUIRED");
  }

  const filename = sanitizeFilename(file.originalname);

  if (isSupabaseConfigured()) {
    const objectPath = `${userId}/${filename}`;
    const uploadUrl = `${env.supabaseUrl}/storage/v1/object/${encodeURIComponent(
      env.supabaseStorageBucket
    )}/${objectPath}`;

    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
        "Content-Type": file.mimetype,
        "x-upsert": "false",
      },
      body: file.buffer,
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new AppError(
        `Gagal menyimpan bukti transaksi ke Supabase Storage (${response.status}): ${errText.slice(0, 120)}`,
        502,
        "STORAGE_UPLOAD_FAILED"
      );
    }

    return {
      storage: "supabase",
      bucket: env.supabaseStorageBucket,
      path: objectPath,
      filename,
      mimetype: file.mimetype,
      size: file.size,
      url: `/api/transactions/receipt?path=${encodeURIComponent(objectPath)}`,
    };
  }

  // Fallback disk lokal untuk development offline & Jest test (tetap isolasi per userId)
  const objectPath = `${userId}/${filename}`;
  const userDir = path.join(getLocalUploadDir(), String(userId));
  if (!fs.existsSync(userDir)) {
    fs.mkdirSync(userDir, { recursive: true });
  }
  const fullPath = path.join(userDir, filename);
  await fs.promises.writeFile(fullPath, file.buffer);

  return {
    storage: "local",
    path: objectPath,
    filename,
    mimetype: file.mimetype,
    size: file.size,
    url: `/api/transactions/receipt?path=${encodeURIComponent(objectPath)}`,
  };
}

async function getReceiptFile(userId, objectPath) {
  const cleanPath = String(objectPath || "").trim();
  if (!cleanPath || cleanPath.includes("..") || cleanPath.startsWith("/")) {
    throw new AppError("Parameter path bukti transaksi tidak valid.", 400, "INVALID_RECEIPT_PATH");
  }

  // Cegah IDOR di semua mode (Supabase maupun lokal): pengguna hanya boleh mengunduh file miliknya sendiri
  if (!cleanPath.startsWith(`${userId}/`)) {
    throw new AppError("Anda tidak memiliki izin mengakses bukti transaksi ini.", 403, "FORBIDDEN");
  }

  if (isSupabaseConfigured()) {
    const downloadUrl = `${env.supabaseUrl}/storage/v1/object/${encodeURIComponent(
      env.supabaseStorageBucket
    )}/${cleanPath}`;

    const response = await fetch(downloadUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.supabaseServiceRoleKey}`,
        apikey: env.supabaseServiceRoleKey,
      },
    });

    if (response.status === 404 || response.status === 400) {
      throw new AppError("File bukti transaksi tidak ditemukan.", 404, "RECEIPT_NOT_FOUND");
    }
    if (!response.ok) {
      throw new AppError("Gagal mengambil bukti transaksi dari Supabase Storage.", 502, "STORAGE_READ_FAILED");
    }

    const arrayBuffer = await response.arrayBuffer();
    return {
      buffer: Buffer.from(arrayBuffer),
      contentType: response.headers.get("content-type") || "application/octet-stream",
    };
  }

  const safeBasename = path.basename(cleanPath);
  const fullPath = path.join(getLocalUploadDir(), String(userId), safeBasename);

  if (!fs.existsSync(fullPath)) {
    throw new AppError("File bukti transaksi tidak ditemukan.", 404, "RECEIPT_NOT_FOUND");
  }

  const ext = path.extname(safeBasename).toLowerCase();
  const contentType = ext === ".png" ? "image/png" : "image/jpeg";
  const buffer = await fs.promises.readFile(fullPath);

  return { buffer, contentType };
}

module.exports = {
  isSupabaseConfigured,
  uploadReceiptFile,
  getReceiptFile,
};
