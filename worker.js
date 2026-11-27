// worker.js
const TABELAS_PERMITIDAS = [
  'usuarios',
  'produtos',
  'clientes',
  'vendas',
  'movimentacoes_estoque',
  'pendencias_clientes',
  'chamados_suporte'
];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

function mapearColunasRegistro(collection, item) {
  const jsonStr = JSON.stringify(item);
  const id = String(item.id);

  if (collection === 'usuarios') {
    return {
      sql: `INSERT INTO usuarios (id, nome, usuario, senha, perfil, ativo, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              nome=excluded.nome, usuario=excluded.usuario, senha=excluded.senha,
              perfil=excluded.perfil, ativo=excluded.ativo, dados_json=excluded.dados_json,
              atualizado_em=datetime('now')`,
      params: [
        id,
        item.nome || '',
        item.usuario || '',
        item.senha || '',
        item.perfil || 'vendedor',
        item.ativo === false ? 0 : 1,
        jsonStr
      ]
    };
  }

  if (collection === 'produtos') {
    return {
      sql: `INSERT INTO produtos (id, sku, nome, categoria, custo, preco, estoque, estoque_minimo, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              sku=excluded.sku, nome=excluded.nome, categoria=excluded.categoria,
              custo=excluded.custo, preco=excluded.preco, estoque=excluded.estoque,
              estoque_minimo=excluded.estoque_minimo, dados_json=excluded.dados_json,
              atualizado_em=datetime('now')`,
      params: [
        id,
        item.sku || '',
        item.nome || '',
        item.categoria || '',
        Number(item.custo || 0),
        Number(item.preco || 0),
        Number(item.estoque || 0),
        Number(item.estoqueMinimo || 5),
        jsonStr
      ]
    };
  }

  if (collection === 'clientes') {
    return {
      sql: `INSERT INTO clientes (id, nome, telefone, observacoes, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              nome=excluded.nome, telefone=excluded.telefone, observacoes=excluded.observacoes,
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
        id,
        item.nome || '',
        item.telefone || '',
        item.observacoes || item.endereco || '',
        jsonStr
      ]
    };
  }

  if (collection === 'vendas') {
    return {
      sql: `INSERT INTO vendas (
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
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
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
      ]
    };
  }

  if (collection === 'movimentacoes_estoque') {
    return {
      sql: `INSERT INTO movimentacoes_estoque (id, produto_id, tipo, quantidade, data, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              produto_id=excluded.produto_id, tipo=excluded.tipo,
              quantidade=excluded.quantidade, data=excluded.data,
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
        id,
        String(item.produtoId || ''),
        item.tipo || '',
        Number(item.quantidade || 0),
        item.data || item.dataHora || '',
        jsonStr
      ]
    };
  }

  if (collection === 'pendencias_clientes') {
    return {
      sql: `INSERT INTO pendencias_clientes (id, cliente_id, status, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              cliente_id=excluded.cliente_id, status=excluded.status,
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
        id,
        String(item.clienteId || ''),
        item.status || 'pendente',
        jsonStr
      ]
    };
  }

  return {
    sql: `INSERT INTO chamados_suporte (id, usuario_id, assunto, status, dados_json, atualizado_em)
          VALUES (?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            usuario_id=excluded.usuario_id, assunto=excluded.assunto,
            status=excluded.status, dados_json=excluded.dados_json,
            atualizado_em=datetime('now')`,
    params: [
      id,
      String(item.usuarioId || ''),
      item.assunto || item.titulo || '',
      item.status || 'Aberto',
      jsonStr
    ]
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Se não for rota /api/*, entrega os arquivos estáticos (HTML/CSS/JS)
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    if (request.method === 'OPTIONS') {
      return jsonResponse({ ok: true });
    }

    const db = env.DB;
    if (!db) {
      return jsonResponse({ error: 'Binding DB (Cloudflare D1) não configurado.' }, 500);
    }

    const segmentos = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
    const recurso = segmentos[0];
    const itemId = segmentos[1];

    try {
      if (request.method === 'GET' && recurso === 'sync') {
        const resultado = {};
        for (const tabela of TABELAS_PERMITIDAS) {
          const { results } = await db.prepare(`SELECT dados_json FROM ${tabela} ORDER BY rowid ASC`).all();
          resultado[tabela] = (results || []).map(r => JSON.parse(r.dados_json));
        }
        return jsonResponse({ ok: true, data: resultado });
      }

      if (!TABELAS_PERMITIDAS.includes(recurso)) {
        return jsonResponse({ error: 'Coleção inválida.' }, 400);
      }

      if (request.method === 'GET') {
        const { results } = await db.prepare(`SELECT dados_json FROM ${recurso} ORDER BY rowid ASC`).all();
        return jsonResponse((results || []).map(r => JSON.parse(r.dados_json)));
      }

      if (request.method === 'POST' || request.method === 'PUT') {
        const body = await request.json();

        if (Array.isArray(body.items)) {
          const stmts = [db.prepare(`DELETE FROM ${recurso}`)];
          for (const item of body.items) {
            const { sql, params: p } = mapearColunasRegistro(recurso, item);
            stmts.push(db.prepare(sql).bind(...p));
          }
          await db.batch(stmts);
          return jsonResponse({ ok: true, count: body.items.length });
        }

        const { sql, params: p } = mapearColunasRegistro(recurso, body);
        await db.prepare(sql).bind(...p).run();
        return jsonResponse({ ok: true, item: body });
      }

      if (request.method === 'DELETE' && itemId) {
        await db.prepare(`DELETE FROM ${recurso} WHERE id = ?`).bind(String(itemId)).run();
        return jsonResponse({ ok: true, deletedId: itemId });
      }

      return jsonResponse({ error: 'Método não suportado.' }, 405);
    } catch (err) {
      return jsonResponse({ error: err.message }, 500);
    }
  }
};