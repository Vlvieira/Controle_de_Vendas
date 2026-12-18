-- schema.sql
-- Compatível com Cloudflare D1 e SQLite local (Multi-Tenant)

CREATE TABLE IF NOT EXISTS empresas (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  criado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  nome TEXT NOT NULL,
  usuario TEXT NOT NULL,
  senha TEXT NOT NULL,
  perfil TEXT DEFAULT 'vendedor',
  ativo INTEGER DEFAULT 1,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS produtos (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  sku TEXT,
  nome TEXT NOT NULL,
  categoria TEXT,
  custo REAL DEFAULT 0,
  preco REAL DEFAULT 0,
  estoque INTEGER DEFAULT 0,
  estoque_minimo INTEGER DEFAULT 5,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS clientes (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  nome TEXT NOT NULL,
  telefone TEXT,
  observacoes TEXT,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS vendas (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  cliente TEXT,
  vendedor_id TEXT,
  vendedor_nome TEXT,
  pagamento TEXT,
  status TEXT,
  quitado INTEGER DEFAULT 0,
  data TEXT,
  data_vencimento TEXT,
  subtotal REAL DEFAULT 0,
  desconto_valor REAL DEFAULT 0,
  total REAL DEFAULT 0,
  custo_total REAL DEFAULT 0,
  observacao TEXT,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS movimentacoes_estoque (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  produto_id TEXT,
  tipo TEXT,
  quantidade INTEGER DEFAULT 0,
  data TEXT,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pendencias_clientes (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  cliente_id TEXT,
  status TEXT,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS chamados_suporte (
  id TEXT PRIMARY KEY,
  empresa_id TEXT NOT NULL DEFAULT 'empresa_default',
  usuario_id TEXT,
  assunto TEXT,
  status TEXT,
  dados_json TEXT NOT NULL,
  atualizado_em TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_usuarios_login ON usuarios(usuario);
CREATE INDEX IF NOT EXISTS idx_usuarios_empresa ON usuarios(empresa_id);
CREATE INDEX IF NOT EXISTS idx_produtos_empresa ON produtos(empresa_id);
CREATE INDEX IF NOT EXISTS idx_produtos_sku ON produtos(sku);
CREATE INDEX IF NOT EXISTS idx_clientes_empresa ON clientes(empresa_id);
CREATE INDEX IF NOT EXISTS idx_vendas_empresa ON vendas(empresa_id);
CREATE INDEX IF NOT EXISTS idx_vendas_status ON vendas(status);
CREATE INDEX IF NOT EXISTS idx_vendas_vendedor ON vendas(vendedor_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_empresa ON movimentacoes_estoque(empresa_id);
CREATE INDEX IF NOT EXISTS idx_pendencias_empresa ON pendencias_clientes(empresa_id);
CREATE INDEX IF NOT EXISTS idx_chamados_empresa ON chamados_suporte(empresa_id);
