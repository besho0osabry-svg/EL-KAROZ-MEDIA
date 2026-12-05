import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// In-memory rate-limit store (hashed identifiers only, TTL 120 seconds)
const submissionRateMap = new Map<string, number>();
const RATE_LIMIT_WINDOW_MS = 90 * 1000;

function cleanupRateMap() {
  const now = Date.now();
  for (const [key, ts] of submissionRateMap.entries()) {
    if (now - ts > RATE_LIMIT_WINDOW_MS) {
      submissionRateMap.delete(key);
    }
  }
}

function hashIdentifier(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

const ALLOWED_MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

function matchesMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  return false;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/check-submission', (req, res) => {
  cleanupRateMap();
  const { phone, full_name, department, honeypot } = req.body ?? {};

  if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
    res.status(400).json({ allowed: false, message: 'تم رفض الطلب بسبب التحقق الأمني.' });
    return;
  }

  if (
    typeof phone !== 'string' ||
    phone.trim().length < 8 ||
    phone.trim().length > 25 ||
    typeof full_name !== 'string' ||
    full_name.trim().length < 2 ||
    typeof department !== 'string' ||
    !['social_media', 'bani_el_nour', 'nour_we_melh'].includes(department)
  ) {
    res.status(400).json({ allowed: false, message: 'بيانات التحقق غير مكتملة أو غير صالحة.' });
    return;
  }

  const normalizedPhone = phone.replace(/[^\d+]/g, '');
  const phoneKey = `phone:${hashIdentifier(normalizedPhone)}`;
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const ipKey = `ip:${hashIdentifier(clientIp)}`;
  const now = Date.now();

  const lastPhoneSubmit = submissionRateMap.get(phoneKey);
  if (lastPhoneSubmit && now - lastPhoneSubmit < RATE_LIMIT_WINDOW_MS) {
    res.status(429).json({
      allowed: false,
      message: 'تم استلام طلب بنفس رقم الهاتف منذ لحظات. يرجى الانتظار دقيقة ونصف قبل إعادة المحاولة.',
    });
    return;
  }

  const lastIpSubmit = submissionRateMap.get(ipKey);
  if (lastIpSubmit && now - lastIpSubmit < 15000) {
    res.status(429).json({
      allowed: false,
      message: 'يرجى الانتظار قليلًا قبل إرسال طلب جديد.',
    });
    return;
  }

  submissionRateMap.set(phoneKey, now);
  submissionRateMap.set(ipKey, now);
  res.json({ allowed: true });
});

app.post('/api/upload', (req, res) => {
  try {
    const { filename, mimeType, base64Data } = req.body ?? {};
    if (
      typeof filename !== 'string' ||
      typeof mimeType !== 'string' ||
      typeof base64Data !== 'string'
    ) {
      res.status(400).json({ error: 'بيانات الملف غير مكتملة.' });
      return;
    }

    const ext = ALLOWED_MIME_EXTENSIONS[mimeType];
    if (!ext) {
      res.status(400).json({
        error: 'نوع الملف غير مسموح به. الأنواع المسموحة: JPG, PNG, WEBP, PDF فقط.',
      });
      return;
    }

    const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
    const buffer = Buffer.from(cleanBase64, 'base64');
    const MAX_BYTES = 5 * 1024 * 1024;

    if (buffer.length === 0 || buffer.length > MAX_BYTES) {
      res.status(400).json({
        error: 'حجم الملف يجب أن يكون أكبر من 0 وألا يتجاوز 5 ميجابايت.',
      });
      return;
    }

    if (!matchesMagicBytes(buffer, mimeType)) {
      res.status(400).json({
        error: 'محتوى الملف لا يطابق الصيغة المصرّح بها.',
      });
      return;
    }

    const safeFileName = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(uploadsDir, safeFileName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'مسار الملف غير صالح.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    const displaySafeName = path.basename(filename).slice(0, 120);

    res.json({
      url: `/api/uploads/${safeFileName}`,
      name: displaySafeName,
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'تعذر حفظ الملف المرفق.' });
  }
});

app.get('/api/uploads/:filename', (req, res) => {
  const { filename } = req.params;
  if (!/^[a-f0-9-]+\.(jpg|png|webp|pdf)$/i.test(filename)) {
    res.status(400).json({ error: 'اسم الملف غير صالح.' });
    return;
  }

  const targetPath = path.resolve(uploadsDir, filename);
  if (!targetPath.startsWith(uploadsDir + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'الملف غير موجود.' });
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox;");
  res.sendFile(targetPath);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EL KAROZ Portal running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
