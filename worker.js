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
      'Access-Control-Allow-Headers': 'Content-Type, X-Empresa-Id'
    }
  });
}

function mapearColunasRegistro(collection, item, empresaId) {
  const itemComEmpresa = { ...item, empresa_id: empresaId };
  const jsonStr = JSON.stringify(itemComEmpresa);
  const id = String(item.id);

  if (collection === 'usuarios') {
    return {
      sql: `INSERT INTO usuarios (id, empresa_id, nome, usuario, senha, perfil, ativo, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              empresa_id=excluded.empresa_id, nome=excluded.nome, usuario=excluded.usuario,
              senha=excluded.senha, perfil=excluded.perfil, ativo=excluded.ativo,
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
        id,
        empresaId,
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
      sql: `INSERT INTO produtos (id, empresa_id, sku, nome, categoria, custo, preco, estoque, estoque_minimo, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              empresa_id=excluded.empresa_id, sku=excluded.sku, nome=excluded.nome,
              categoria=excluded.categoria, custo=excluded.custo, preco=excluded.preco,
              estoque=excluded.estoque, estoque_minimo=excluded.estoque_minimo,
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
        id,
        empresaId,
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
      sql: `INSERT INTO clientes (id, empresa_id, nome, telefone, observacoes, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              empresa_id=excluded.empresa_id, nome=excluded.nome, telefone=excluded.telefone,
              observacoes=excluded.observacoes, dados_json=excluded.dados_json,
              atualizado_em=datetime('now')`,
      params: [
        id,
        empresaId,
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
              id, empresa_id, cliente, vendedor_id, vendedor_nome, pagamento, status, quitado,
              data, data_vencimento, subtotal, desconto_valor, total, custo_total,
              observacao, dados_json, atualizado_em
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              empresa_id=excluded.empresa_id, cliente=excluded.cliente,
              vendedor_id=excluded.vendedor_id, vendedor_nome=excluded.vendedor_nome,
              pagamento=excluded.pagamento, status=excluded.status, quitado=excluded.quitado,
              data=excluded.data, data_vencimento=excluded.data_vencimento,
              subtotal=excluded.subtotal, desconto_valor=excluded.desconto_valor,
              total=excluded.total, custo_total=excluded.custo_total,
              observacao=excluded.observacao, dados_json=excluded.dados_json,
              atualizado_em=datetime('now')`,
      params: [
        id,
        empresaId,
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
      sql: `INSERT INTO movimentacoes_estoque (id, empresa_id, produto_id, tipo, quantidade, data, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              empresa_id=excluded.empresa_id, produto_id=excluded.produto_id,
              tipo=excluded.tipo, quantidade=excluded.quantidade, data=excluded.data,
              dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
      params: [
        id,
        empresaId,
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
      sql: `INSERT INTO pendencias_clientes (id, empresa_id, cliente_id, status, dados_json, atualizado_em)
            VALUES (?, ?, ?, ?, ?, datetime('now'))
            ON CONFLICT(id) DO UPDATE SET
              empresa_id=excluded.empresa_id, cliente_id=excluded.cliente_id,
              status=excluded.status, dados_json=excluded.dados_json,
              atualizado_em=datetime('now')`,
      params: [
        id,
        empresaId,
        String(item.clienteId || ''),
        item.status || 'pendente',
        jsonStr
      ]
    };
  }

  return {
    sql: `INSERT INTO chamados_suporte (id, empresa_id, usuario_id, assunto, status, dados_json, atualizado_em)
          VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
          ON CONFLICT(id) DO UPDATE SET
            empresa_id=excluded.empresa_id, usuario_id=excluded.usuario_id,
            assunto=excluded.assunto, status=excluded.status,
            dados_json=excluded.dados_json, atualizado_em=datetime('now')`,
    params: [
      id,
      empresaId,
      String(item.usuarioId || ''),
      item.assunto || item.titulo || '',
      item.status || 'aberto',
      jsonStr
    ]
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === 'OPTIONS') {
      return jsonResponse({ ok: true });
    }

    if (!pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const db = env.DB;
    const method = request.method;
    const parts = pathname.replace(/^\/api\//, '').split('/').filter(Boolean);

    try {
      // --- ROTAS MASTER (SEM ACESSO A DADOS DE NEGÓCIO) ---
      if (parts[0] === 'master') {
        const masterKey = request.headers.get('X-Master-Key') || '';
        const expectedKey = env.MASTER_KEY || 'master123';

        if (!masterKey || masterKey !== expectedKey) {
          return jsonResponse({ ok: false, error: 'Chave Master inválida ou não autorizada.' }, 403);
        }

        // 1. Listar empresas (apenas metadados + login do admin)
        if (parts[1] === 'empresas' && !parts[2] && method === 'GET') {
          const { results } = await db.prepare(`
            SELECT e.id, e.nome, e.criado_em,
                   (SELECT u.usuario FROM usuarios u WHERE u.empresa_id = e.id AND u.perfil = 'admin' LIMIT 1) AS admin_usuario,
                   (SELECT u.nome FROM usuarios u WHERE u.empresa_id = e.id AND u.perfil = 'admin' LIMIT 1) AS admin_nome
            FROM empresas e
            ORDER BY e.criado_em DESC
          `).all();
          return jsonResponse({ ok: true, empresas: results || [] });
        }

        // 2. Excluir empresa e todos os registros vinculados
        if (parts[1] === 'empresas' && parts[2] && !parts[3] && method === 'DELETE') {
          const empresaId = decodeURIComponent(parts[2]);
          if (empresaId === 'empresa_default') {
            return jsonResponse({ ok: false, error: 'A empresa padrão não pode ser excluída pelo painel Master.' }, 400);
          }

          await db.batch([
            db.prepare('DELETE FROM chamados_suporte WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM pendencias_clientes WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM movimentacoes_estoque WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM vendas WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM clientes WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM produtos WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM usuarios WHERE empresa_id = ?').bind(empresaId),
            db.prepare('DELETE FROM empresas WHERE id = ?').bind(empresaId)
          ]);

          return jsonResponse({ ok: true, deleted: empresaId });
        }

        // 3. Redefinir senha do admin de uma empresa
        if (parts[1] === 'empresas' && parts[2] && parts[3] === 'reset-senha' && method === 'POST') {
          const empresaId = decodeURIComponent(parts[2]);
          const body = await request.json();
          const novaSenha = String(body.novaSenha || '').trim();
          if (novaSenha.length < 4) {
            return jsonResponse({ ok: false, error: 'A nova senha deve ter pelo menos 4 caracteres.' }, 400);
          }

          const res = await db.prepare(
            `UPDATE usuarios SET senha = ? WHERE empresa_id = ? AND perfil = 'admin'`
          ).bind(novaSenha, empresaId).run();

          return jsonResponse({ ok: true, updated: res?.meta?.changes || 0 });
        }

        return jsonResponse({ ok: false, error: 'Rota Master não encontrada.' }, 404);
      }

      // 0. LISTAR EMPRESAS CADASTRADAS (público: apenas id e nome)
      if (parts[0] === 'empresas' && !parts[1] && method === 'GET') {
        const { results } = await db
          .prepare('SELECT id, nome FROM empresas ORDER BY nome ASC')
          .all();
        return jsonResponse({ ok: true, empresas: results || [] });
      }

      // 1. CADASTRO DE NOVA EMPRESA
      if (parts[0] === 'empresas' && parts[1] === 'register' && method === 'POST') {
        const body = await request.json();
        const nomeEmpresa = (body.nomeEmpresa || '').trim();
        const nomeAdmin = (body.nomeAdmin || '').trim();
        const usuario = (body.usuario || '').trim().toLowerCase();
        const senha = String(body.senha || '');

        if (!nomeEmpresa || !nomeAdmin || !usuario || !senha) {
          return jsonResponse({ ok: false, error: 'Preencha todos os campos obrigatórios.' }, 400);
        }

        const existente = await db
          .prepare('SELECT id FROM usuarios WHERE LOWER(usuario) = ?')
          .bind(usuario)
          .first();

        if (existente) {
          return jsonResponse({ ok: false, error: 'Este login de usuário já está em uso.' }, 409);
        }

        const empresaId = crypto.randomUUID();
        const adminId = crypto.randomUUID();
        const adminObj = {
          id: adminId,
          empresa_id: empresaId,
          nome: nomeAdmin,
          usuario,
          senha,
          perfil: 'admin',
          ativo: true
        };

        await db.batch([
          db.prepare('INSERT INTO empresas (id, nome) VALUES (?, ?)').bind(empresaId, nomeEmpresa),
          db.prepare(
            `INSERT INTO usuarios (id, empresa_id, nome, usuario, senha, perfil, ativo, dados_json, atualizado_em)
             VALUES (?, ?, ?, ?, ?, ?, 1, ?, datetime('now'))`
          ).bind(adminId, empresaId, nomeAdmin, usuario, senha, 'admin', JSON.stringify(adminObj))
        ]);

        return jsonResponse({
          ok: true,
          user: {
            id: adminId,
            nome: nomeAdmin,
            usuario,
            perfil: 'admin',
            empresa_id: empresaId,
            empresa_nome: nomeEmpresa
          }
        }, 201);
      }

      // 2. LOGIN AUTENTICADO POR EMPRESA
      if (parts[0] === 'login' && method === 'POST') {
        const body = await request.json();
        const usuario = (body.usuario || '').trim().toLowerCase();
        const senha = String(body.senha || '');
        const empresaIdFiltro = (body.empresa_id || '').trim();

        const query = empresaIdFiltro
          ? `SELECT u.id, u.empresa_id, u.nome, u.usuario, u.senha, u.perfil, u.ativo, e.nome as empresa_nome
             FROM usuarios u
             LEFT JOIN empresas e ON e.id = u.empresa_id
             WHERE LOWER(u.usuario) = ? AND u.empresa_id = ?`
          : `SELECT u.id, u.empresa_id, u.nome, u.usuario, u.senha, u.perfil, u.ativo, e.nome as empresa_nome
             FROM usuarios u
             LEFT JOIN empresas e ON e.id = u.empresa_id
             WHERE LOWER(u.usuario) = ?`;

        const stmt = empresaIdFiltro
          ? db.prepare(query).bind(usuario, empresaIdFiltro)
          : db.prepare(query).bind(usuario);

        const row = await stmt.first();

        if (!row || row.senha !== senha || row.ativo === 0) {
          return jsonResponse({ ok: false, error: 'Usuário, senha ou empresa inválidos.' }, 401);
        }

        return jsonResponse({
          ok: true,
          user: {
            id: row.id,
            nome: row.nome,
            usuario: row.usuario,
            perfil: row.perfil,
            empresa_id: row.empresa_id || 'empresa_default',
            empresa_nome: row.empresa_nome || 'Minha Empresa'
          }
        });
      }

      // A partir daqui, todas as rotas exigem X-Empresa-Id
      const empresaId = request.headers.get('X-Empresa-Id');
      if (!empresaId) {
        return jsonResponse({ ok: false, error: 'Header X-Empresa-Id obrigatório.' }, 401);
      }

      // 3. SYNC ISOLADO POR EMPRESA
      if (parts[0] === 'sync' && method === 'GET') {
        const data = {};
        for (const col of TABELAS_PERMITIDAS) {
          const { results } = await db
            .prepare(`SELECT dados_json FROM ${col} WHERE empresa_id = ?`)
            .bind(empresaId)
            .all();
          data[col] = (results || []).map(r => JSON.parse(r.dados_json));
        }
        return jsonResponse({ ok: true, data });
      }

      const collection = parts[0];
      const itemId = parts[1];

      if (!TABELAS_PERMITIDAS.includes(collection)) {
        return jsonResponse({ ok: false, error: `Coleção inválida: ${collection}` }, 400);
      }

      if (method === 'GET') {
        const { results } = await db
          .prepare(`SELECT dados_json FROM ${collection} WHERE empresa_id = ?`)
          .bind(empresaId)
          .all();
        return jsonResponse({ ok: true, items: (results || []).map(r => JSON.parse(r.dados_json)) });
      }

      if (method === 'POST' || method === 'PUT') {
        const body = await request.json();
        const items = Array.isArray(body.items) ? body.items : [body];

        const statements = items.map(item => {
          const { sql, params } = mapearColunasRegistro(collection, item, empresaId);
          return db.prepare(sql).bind(...params);
        });

        if (statements.length > 0) {
          await db.batch(statements);
        }
        return jsonResponse({ ok: true, count: statements.length });
      }

      if (method === 'DELETE' && itemId) {
        await db
          .prepare(`DELETE FROM ${collection} WHERE id = ? AND empresa_id = ?`)
          .bind(decodeURIComponent(itemId), empresaId)
          .run();
        return jsonResponse({ ok: true });
      }

      return jsonResponse({ ok: false, error: 'Método não suportado' }, 405);
    } catch (err) {
      return jsonResponse({ ok: false, error: err.message }, 500);
    }
  }
};
