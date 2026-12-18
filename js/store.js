const STORAGE_KEY_PREFIX = 'gestao_vendas_db_v1';
const SESSION_KEY = 'gestao_vendas_user';

const COLECOES_BANCO = [
  'usuarios',
  'produtos',
  'vendas',
  'clientes',
  'movimentacoes_estoque',
  'pendencias_clientes',
  'chamados_suporte'
];

const defaultData = {
  usuarios: [],
  produtos: [],
  vendas: [],
  clientes: [],
  movimentacoes_estoque: [],
  pendencias_clientes: [],
  chamados_suporte: []
};

let memoryCache = null;
let dbConnected = false;

function getCurrentSession() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null');
  } catch {
    return null;
  }
}

function getStorageKey() {
  const user = getCurrentSession();
  const empresaId = user?.empresa_id || 'public';
  return `${STORAGE_KEY_PREFIX}_${empresaId}`;
}

function getAuthHeaders() {
  const user = getCurrentSession();
  const headers = { 'Content-Type': 'application/json' };
  if (user?.empresa_id) {
    headers['X-Empresa-Id'] = String(user.empresa_id);
  }
  return headers;
}

function lerCacheLocal() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return structuredClone(defaultData);
    const parsed = JSON.parse(raw);
    const base = structuredClone(defaultData);
    for (const col of COLECOES_BANCO) {
      if (Array.isArray(parsed[col])) {
        base[col] = parsed[col];
      }
    }
    return base;
  } catch {
    return structuredClone(defaultData);
  }
}

function gravarCacheLocal(data) {
  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(data));
  } catch (e) {
    console.warn('Erro ao salvar cache no localStorage:', e);
  }
}

async function lerJsonSeguro(resp) {
  const texto = await resp.text();
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error(`Resposta inválida do servidor (HTTP ${resp.status}): ${texto.slice(0, 120)}`);
  }
}

async function syncItemRemoto(collection, item) {
  if (!dbConnected || !COLECOES_BANCO.includes(collection)) return;
  try {
    await fetch(`/api/${collection}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(item)
    });
  } catch (err) {
    console.error(`Erro ao sincronizar item em ${collection}:`, err);
  }
}

async function syncCollectionRemota(collection, items) {
  if (!dbConnected || !COLECOES_BANCO.includes(collection)) return;
  try {
    await fetch(`/api/${collection}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ items })
    });
  } catch (err) {
    console.error(`Erro ao sincronizar coleção ${collection}:`, err);
  }
}

async function deleteItemRemoto(collection, id) {
  if (!dbConnected || !COLECOES_BANCO.includes(collection)) return;
  try {
    await fetch(`/api/${collection}/${encodeURIComponent(String(id))}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
  } catch (err) {
    console.error(`Erro ao remover item ${id} de ${collection}:`, err);
  }
}

export const Store = {
  async init() {
    memoryCache = lerCacheLocal();
    const user = getCurrentSession();

    if (!user?.empresa_id) {
      dbConnected = false;
      return false;
    }

    try {
      const resp = await fetch('/api/sync', { headers: getAuthHeaders() });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const payload = await resp.json();

      if (payload?.ok && payload.data) {
        dbConnected = true;

        for (const col of COLECOES_BANCO) {
          memoryCache[col] = Array.isArray(payload.data[col]) ? payload.data[col] : [];
        }

        gravarCacheLocal(memoryCache);
      }
    } catch (err) {
      dbConnected = false;
      console.warn('Backend SQLite/D1 não detectado, operando em modo offline (localStorage):', err.message);
    }

    return dbConnected;
  },

  isDatabaseConnected() {
    return dbConnected;
  },

  getData() {
    if (!memoryCache) {
      memoryCache = lerCacheLocal();
    }
    return memoryCache;
  },

  saveData(data) {
    memoryCache = data;
    gravarCacheLocal(data);
    if (dbConnected) {
      for (const col of COLECOES_BANCO) {
        if (Array.isArray(data[col])) {
          syncCollectionRemota(col, data[col]);
        }
      }
    }
  },

  getCollection(name) {
    const data = this.getData();
    if (!Array.isArray(data[name])) {
      data[name] = [];
    }
    return data[name];
  },

  saveCollection(name, items) {
    const data = this.getData();
    data[name] = Array.isArray(items) ? items : [];
    memoryCache = data;
    gravarCacheLocal(data);
    syncCollectionRemota(name, data[name]);
  },

  addItem(collection, item) {
    const data = this.getData();
    const user = getCurrentSession();
    if (!Array.isArray(data[collection])) {
      data[collection] = [];
    }
    if (!item.id) {
      item.id = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    }
    if (user?.empresa_id && !item.empresa_id) {
      item.empresa_id = user.empresa_id;
    }
    data[collection].push(item);
    memoryCache = data;
    gravarCacheLocal(data);
    syncItemRemoto(collection, item);
    return item;
  },

  removeItem(collection, id) {
    const data = this.getData();
    if (!Array.isArray(data[collection])) return;
    data[collection] = data[collection].filter(item => String(item.id) !== String(id));
    memoryCache = data;
    gravarCacheLocal(data);
    deleteItemRemoto(collection, id);
  },

  updateItem(collection, id, updatedFields) {
    const data = this.getData();
    if (!Array.isArray(data[collection])) return null;
    const index = data[collection].findIndex(item => String(item.id) === String(id));
    if (index !== -1) {
      data[collection][index] = { ...data[collection][index], ...updatedFields };
      memoryCache = data;
      gravarCacheLocal(data);
      syncItemRemoto(collection, data[collection][index]);
      return data[collection][index];
    }
    return null;
  },

  // --- Autenticação Multi-Empresa ---
  async listarEmpresas() {
    const resp = await fetch('/api/empresas');
    const payload = await lerJsonSeguro(resp);
    if (payload?.ok && Array.isArray(payload.empresas)) {
      return payload.empresas;
    }
    return [];
  },

  async loginAsync(usuario, senha, empresa_id = '') {
    const resp = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ usuario, senha, empresa_id })
    });
    const payload = await lerJsonSeguro(resp);
    if (payload?.ok && payload.user) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload.user));
      await this.init();
      return payload.user;
    }
    throw new Error(payload?.error || 'Usuário ou senha inválidos.');
  },

  async registerEmpresa({ nomeEmpresa, nomeAdmin, usuario, senha }) {
    const resp = await fetch('/api/empresas/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomeEmpresa, nomeAdmin, usuario, senha })
    });
    const payload = await lerJsonSeguro(resp);
    if (payload?.ok && payload.user) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(payload.user));
      await this.init();
      return payload.user;
    }
    throw new Error(payload?.error || 'Erro ao cadastrar empresa.');
  },

  // Mantido para compatibilidade caso algum módulo ainda chame login() síncrono
  login(usuario, senha) {
    const usuarios = this.getCollection('usuarios');
    const encontrado = usuarios.find(
      u => u.usuario.toLowerCase() === usuario.toLowerCase() && u.senha === senha
    );

    if (encontrado) {
      const sessao = {
        id: encontrado.id,
        nome: encontrado.nome,
        perfil: encontrado.perfil,
        empresa_id: encontrado.empresa_id || 'empresa_default'
      };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessao));
      return sessao;
    }
    return null;
  },

  getCurrentUser() {
    return getCurrentSession();
  },

  logout() {
    sessionStorage.removeItem(SESSION_KEY);
    memoryCache = null;
    dbConnected = false;
  }
};
