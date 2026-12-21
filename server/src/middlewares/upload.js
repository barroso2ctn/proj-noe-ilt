import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ErroApi } from '../erros.js';

export const pastaUploads =
  process.env.UPLOADS_DIR ?? fileURLToPath(new URL('../../uploads', import.meta.url));

mkdirSync(pastaUploads, { recursive: true });

const EXTENSOES = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'];

const upload = multer({
  storage: multer.diskStorage({
    destination: pastaUploads,
    filename: (req, file, cb) => cb(null, randomUUID() + extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (EXTENSOES.includes(extname(file.originalname).toLowerCase())) return cb(null, true);
    cb(new ErroApi(400, `Tipo de arquivo não permitido. Use: ${EXTENSOES.join(', ')}.`, 'arquivo'));
  },
});

export const receberArquivo = upload.single('arquivo');
