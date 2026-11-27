// server-local.js
// Servidor local Node.js com SQLite nativo (node:sqlite)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'banco_local.sqlite');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

const db = new DatabaseSync(DB_PATH);
db.exec(fs.readFileSync(SCHEMA_PATH, 'utf-8'));

const TABELAS_PERMITIDAS = [
  'usuarios',
  'produtos',
  'clientes',
  'vendas',
  'movimentacoes_estoque',
  'pendencias_clientes',
  'chamados_suporte'
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json'
};

function enviarJson(res, data, status = 200) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function lerBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => (raw += chunk));
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function salvarRegistroSQLite(collection, item) {
  const jsonStr = JSON.stringify(item);
  const id = String(item.id);

  if (collection === 'usuarios') {
    db.prepare(`
      INSERT INTO usuarios (id, nome, usuario, senha, perfil, ativo, dados_json, atualizado_em)
      VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        nome=excluded.nome, usuario=excluded.usuario, senha=excluded.senha,
        perfil=excluded.perfil, ativo=excluded.ativo, dados_json=excluded.dados_json,
        atualizado_em=datetime('now')
    `).run(id, item.nome || '', item.usuario || '', item.senha || '', item.perfil || 'vendedor', item.ativo === false ? 0 : 1, jsonStr);
    return;
  }

  if (collection === 'produtos') {
    db.prepare(`
      INSERT INTO produtos (id, sku, nome, categoria, custo, preco, estoque, estoque_minimo, dados_json, atualizado_em)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        sku=excluded.sku, nome=excluded.nome, categoria=excluded.categoria,
        custo=excluded.custo, preco=excluded.preco, estoque=excluded.estoque,
        estoque_minimo=excluded.estoque_minimo, dados_json=excluded.dados_json,
        atualizado_em=datetime('now')
    `).run(id, item.sku || '', item.nome || '', item.categoria || '', Number(item.custo || 0), Number(item.preco || 0), Number(item.estoque || 0), Number(item.estoqueMinimo || 5), jsonStr);
    return;
  }

  if (collection === 'clientes') {
    db.prepare(`
      INSERT INTO clientes (id, nome, telefone, observacoes, dados_json, atualizado_em)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        nome=excluded.nome, telefone=excluded.telefone, observacoes=excluded.observacoes,
        dados_json=excluded.dados_json, atualizado_em=datetime('now')
    `).run(id, item.nome || '', item.telefone || '', item.observacoes || item.endereco || '', jsonStr);
    return;
  }

  if (collection === 'vendas') {
    db.prepare(`
      INSERT INTO vendas (
        id, cliente, vendedor_id, vendedor_nome, pagamento, status, quitado,
        data, data_vencimento, subtotal, desconto_valor, total, custo_total,
        observacao, dados_json, atualizado_em
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        cliente=excluded.cliente, vendedor_id=excluded.vendedor_id,
        vendedor_nome=excluded.vendedor_nome, pagamento=excluded.pagamento,
        status=excluded.status, quitado=excluded.quitado, data=excluded.data,
        data_vencimento=excluded.data_vencimento, subtotal=excluded.subtotal,
        desconto_valor=excluded.desconto_valor, total=excluded.total,
        custo_total=excluded.custo_total, observacao=excluded.observacao,
        dados_json=excluded.dados_json, atualizado_em=datetime('now')
    `).run(
      id,
      item.cliente || 'Consumidor Final',
      String(item.vendedorId || ''),
      item.vendedorNome || '',
      item.pagamento || '',
      item.status || 'Em separação',
      item.quitado ? 1 : 0,
      item.data || '',
      item.dataVencimento || '',
      Number(item.subtotal || 0),
      Number(item.descontoValor || 0),
      Number(item.total || 0),
      Number(item.custoTotal || 0),
      item.observacao || '',
      jsonStr
    );
    return;
  }

  if (collection === 'movimentacoes_estoque') {
    db.prepare(`
      INSERT INTO movimentacoes_estoque (id, produto_id, tipo, quantidade, data, dados_json, atualizado_em)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        produto_id=excluded.produto_id, tipo=excluded.tipo,
        quantidade=excluded.quantidade, data=excluded.data,
        dados_json=excluded.dados_json, atualizado_em=datetime('now')
    `).run(id, String(item.produtoId || ''), item.tipo || '', Number(item.quantidade || 0), item.data || item.dataHora || '', jsonStr);
    return;
  }

  if (collection === 'pendencias_clientes') {
    db.prepare(`
      INSERT INTO pendencias_clientes (id, cliente_id, status, dados_json, atualizado_em)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET
        cliente_id=excluded.cliente_id, status=excluded.status,
        dados_json=excluded.dados_json, atualizado_em=datetime('now')
    `).run(id, String(item.clienteId || ''), item.status || 'pendente', jsonStr);
    return;
  }

  db.prepare(`
    INSERT INTO chamados_suporte (id, usuario_id, assunto, status, dados_json, atualizado_em)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
      usuario_id=excluded.usuario_id, assunto=excluded.assunto,
      status=excluded.status, dados_json=excluded.dados_json,
      atualizado_em=datetime('now')
  `).run(id, String(item.usuarioId || ''), item.assunto || item.titulo || '', item.status || 'Aberto', jsonStr);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  if (req.method === 'OPTIONS') return enviarJson(res, { ok: true });

  if (pathname.startsWith('/api/')) {
    const partes = pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
    const recurso = partes[0];
    const itemId = partes[1];

    try {
      if (req.method === 'GET' && recurso === 'sync') {
        const data = {};
        for (const tabela of TABELAS_PERMITIDAS) {
          const rows = db.prepare(`SELECT dados_json FROM ${tabela} ORDER BY rowid ASC`).all();
          data[tabela] = rows.map(r => JSON.parse(r.dados_json));
        }
        return enviarJson(res, { ok: true, data });
      }

      if (!TABELAS_PERMITIDAS.includes(recurso)) {
        return enviarJson(res, { error: 'Coleção inválida.' }, 400);
      }

      if (req.method === 'GET') {
        const rows = db.prepare(`SELECT dados_json FROM ${recurso} ORDER BY rowid ASC`).all();
        return enviarJson(res, rows.map(r => JSON.parse(r.dados_json)));
      }

      if (req.method === 'POST' || req.method === 'PUT') {
        const body = await lerBody(req);
        if (Array.isArray(body.items)) {
          db.exec('BEGIN');
          try {
            db.prepare(`DELETE FROM ${recurso}`).run();
            for (const item of body.items) salvarRegistroSQLite(recurso, item);
            db.exec('COMMIT');
          } catch (e) {
            db.exec('ROLLBACK');
            throw e;
          }
          return enviarJson(res, { ok: true, count: body.items.length });
        }

        salvarRegistroSQLite(recurso, body);
        return enviarJson(res, { ok: true, item: body });
      }

      if (req.method === 'DELETE' && itemId) {
        db.prepare(`DELETE FROM ${recurso} WHERE id = ?`).run(String(itemId));
        return enviarJson(res, { ok: true, deletedId: itemId });
      }

      return enviarJson(res, { error: 'Método não suportado.' }, 405);
    } catch (err) {
      return enviarJson(res, { error: err.message }, 500);
    }
  }

  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(__dirname) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(__dirname, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Servidor SQLite local rodando em: http://localhost:${PORT}`);
  console.log(`Arquivo SQLite: ${DB_PATH}`);
});
