-- Sistema de Acompanhamento de Estágio Supervisionado (FACSI / Unifesspa)

CREATE TABLE IF NOT EXISTS usuarios (
  id         INTEGER PRIMARY KEY,
  nome       TEXT    NOT NULL,
  matricula  TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  email      TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  senha_hash TEXT    NOT NULL,
  papel      TEXT    NOT NULL CHECK (papel IN ('admin', 'professor', 'aluno')),
  -- orientador se cadastra como 'pendente' e o admin muda para 'ativo' ou 'recusado'
  situacao   TEXT    NOT NULL DEFAULT 'ativo' CHECK (situacao IN ('pendente', 'ativo', 'recusado')),
  criado_em  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE IF NOT EXISTS sessoes (
  token_hash TEXT    PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em  TEXT    NOT NULL
) STRICT;

CREATE TABLE IF NOT EXISTS estagios (
  id              INTEGER PRIMARY KEY,
  aluno_id        INTEGER NOT NULL UNIQUE REFERENCES usuarios(id),
  professor_id    INTEGER NOT NULL REFERENCES usuarios(id),
  empresa         TEXT    NOT NULL,
  modalidade      TEXT    NOT NULL DEFAULT 'Obrigatório',
  status          TEXT    NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'ativo')),
  horas_cumpridas INTEGER NOT NULL DEFAULT 0   CHECK (horas_cumpridas BETWEEN 0 AND 300),
  horas_meta      INTEGER NOT NULL DEFAULT 170 CHECK (horas_meta > 0),
  criado_em       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE IF NOT EXISTS tipos_documento (
  id     TEXT    PRIMARY KEY,
  codigo TEXT    NOT NULL,
  titulo TEXT    NOT NULL,
  fase   TEXT    NOT NULL,
  ordem  INTEGER NOT NULL UNIQUE
) STRICT;

INSERT OR IGNORE INTO tipos_documento (id, codigo, titulo, fase, ordem) VALUES
  ('anexo1', 'Anexo I',   'Termo de Compromisso de Estágio',         'Início do Estágio', 1),
  ('anexo2', 'Anexo II',  'Plano de Atividades do Estágio',          'Início do Estágio', 2),
  ('anexo4', 'Anexo IV',  'Ficha de Horas (Registro de Frequência)', 'Encerramento',      3),
  ('anexo3', 'Anexo III', 'Relatório Final de Estágio',              'Encerramento',      4);

CREATE TABLE IF NOT EXISTS documentos (
  id                INTEGER PRIMARY KEY,
  estagio_id        INTEGER NOT NULL REFERENCES estagios(id) ON DELETE CASCADE,
  tipo_id           TEXT    NOT NULL REFERENCES tipos_documento(id),
  -- fluxo: pendente -> aguardando_empresa -> aguardando_professor -> aprovado
  --        aguardando_professor -> devolvido -> (aluno reenvia)
  status            TEXT    NOT NULL DEFAULT 'pendente'
                    CHECK (status IN ('pendente', 'aguardando_empresa', 'aguardando_professor', 'devolvido', 'aprovado')),
  arquivo_aluno     TEXT,
  arquivo_professor TEXT,
  observacao        TEXT,
  atualizado_em     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (estagio_id, tipo_id),
  CHECK (status <> 'devolvido' OR length(trim(coalesce(observacao, ''))) > 0)
) STRICT;

-- As horas do estágio só aumentam quando o professor aprova um certificado
CREATE TABLE IF NOT EXISTS certificados (
  id          INTEGER PRIMARY KEY,
  estagio_id  INTEGER NOT NULL REFERENCES estagios(id) ON DELETE CASCADE,
  titulo      TEXT    NOT NULL CHECK (length(trim(titulo)) > 0),
  descricao   TEXT    NOT NULL CHECK (length(trim(descricao)) > 0),
  horas       INTEGER NOT NULL CHECK (horas BETWEEN 1 AND 300),
  arquivo     TEXT    NOT NULL,
  status      TEXT    NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'recusado')),
  observacao  TEXT,
  enviado_em  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  avaliado_em TEXT,
  CHECK (status <> 'recusado' OR length(trim(coalesce(observacao, ''))) > 0)
) STRICT;

-- Discente pedindo orientação a um professor. Se o professor aceita, vira um estágio.
CREATE TABLE IF NOT EXISTS solicitacoes (
  id           INTEGER PRIMARY KEY,
  aluno_id     INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  professor_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  empresa      TEXT    NOT NULL CHECK (length(trim(empresa)) > 0),
  status       TEXT    NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'aceita', 'recusada', 'cancelada')),
  motivo       TEXT,
  criada_em    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  CHECK (status <> 'recusada' OR length(trim(coalesce(motivo, ''))) > 0)
) STRICT;

CREATE TABLE IF NOT EXISTS notificacoes (
  id         INTEGER PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo       TEXT    NOT NULL CHECK (tipo IN ('info', 'convite', 'aceite', 'envio', 'aprovacao', 'devolucao', 'horas', 'conclusao')),
  texto      TEXT    NOT NULL,
  link       TEXT,
  lida       INTEGER NOT NULL DEFAULT 0 CHECK (lida IN (0, 1)),
  criada_em  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

-- Dados extras que o aluno e o professor preenchem uma vez e o sistema reaproveita nos documentos
-- (telefone, endereço, portaria...). Guardado como JSON.
CREATE TABLE IF NOT EXISTS perfis (
  usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  dados      TEXT    NOT NULL DEFAULT '{}'
) STRICT;

-- Dados dos formulários que geram os anexos. escopo: 'estagio' (período e carga horária),
-- 'empresa' (concedente e supervisor) ou 'anexo2' | 'anexo3' | 'anexo4' (o que só aquele documento usa).
CREATE TABLE IF NOT EXISTS estagio_dados (
  estagio_id INTEGER NOT NULL REFERENCES estagios(id) ON DELETE CASCADE,
  escopo     TEXT    NOT NULL CHECK (escopo IN ('estagio', 'empresa', 'anexo1', 'anexo2', 'anexo3', 'anexo4')),
  dados      TEXT    NOT NULL DEFAULT '{}',
  PRIMARY KEY (estagio_id, escopo)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_estagios_professor    ON estagios (professor_id);
CREATE INDEX IF NOT EXISTS idx_notificacoes_usuario  ON notificacoes (usuario_id, lida, criada_em);
CREATE INDEX IF NOT EXISTS idx_certificados_estagio  ON certificados (estagio_id);
CREATE INDEX IF NOT EXISTS idx_solicitacoes_professor ON solicitacoes (professor_id, status);
-- um pedido em aberto por aluno
CREATE UNIQUE INDEX IF NOT EXISTS idx_solicitacoes_pendente ON solicitacoes (aluno_id) WHERE status = 'pendente';
CREATE INDEX IF NOT EXISTS idx_sessoes_usuario       ON sessoes (usuario_id);
