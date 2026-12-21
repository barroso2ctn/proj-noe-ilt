import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const caminhoBanco =
  process.env.DB_PATH ?? fileURLToPath(new URL('../../data/estagio.db', import.meta.url));

mkdirSync(dirname(caminhoBanco), { recursive: true });

export const db = new DatabaseSync(caminhoBanco);

db.exec(`
  PRAGMA foreign_keys = ON;
  PRAGMA journal_mode = WAL;
  PRAGMA busy_timeout = 5000;
`);

export function criarTabelas() {
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf-8'));
}

// Executa fn dentro de uma transação: ou grava tudo, ou não grava nada
export function transacao(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultado = fn();
    db.exec('COMMIT');
    return resultado;
  } catch (erro) {
    db.exec('ROLLBACK');
    throw erro;
  }
}

criarTabelas();
