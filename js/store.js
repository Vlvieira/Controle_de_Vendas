const STORAGE_KEY = 'gestao_vendas_db_v1';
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
  usuarios: [
    { id: '1', nome: 'Administrador', usuario: 'admin', senha: '123', perfil: 'admin' }
  ],
  produtos: [],
  vendas: [],
  clientes: [],
  movimentacoes_estoque: [],
  pendencias_clientes: [],
  chamados_suporte: []
};

let memoryCache = null;
let dbConnected = false;

function lerCacheLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Erro ao salvar cache no localStorage:', e);
  }
}

async function syncItemRemoto(collection, item) {
  if (!dbConnected || !COLECOES_BANCO.includes(collection)) return;
  try {
    await fetch(`/api/${collection}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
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
      method: 'DELETE'
    });
  } catch (err) {
    console.error(`Erro ao remover item ${id} de ${collection}:`, err);
  }
}

export const Store = {
  async init() {
    memoryCache = lerCacheLocal();

    try {
      const resp = await fetch('/api/sync');
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const payload = await resp.json();

      if (payload?.ok && payload.data) {
        dbConnected = true;

        for (const col of COLECOES_BANCO) {
          const remoto = Array.isArray(payload.data[col]) ? payload.data[col] : [];
          const local = Array.isArray(memoryCache[col]) ? memoryCache[col] : [];

          if (remoto.length === 0 && local.length > 0) {
            await syncCollectionRemota(col, local);
          } else {
            memoryCache[col] = remoto;
          }
        }

        // Garante que exista ao menos o usuário admin padrão caso o banco esteja 100% zerado
        if (!memoryCache.usuarios || memoryCache.usuarios.length === 0) {
          memoryCache.usuarios = structuredClone(defaultData.usuarios);
          await syncCollectionRemota('usuarios', memoryCache.usuarios);
        }

        gravarCacheLocal(memoryCache);
      }
    } catch (err) {
      dbConnected = false;
      console.warn('Backend SQLite/D1 não detectado, operando em modo offline (localStorage):', err.message);
      if (!localStorage.getItem(STORAGE_KEY)) {
        gravarCacheLocal(memoryCache);
      }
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
    if (!Array.isArray(data[collection])) {
      data[collection] = [];
    }
    if (!item.id) {
      item.id = `${Date.now()}_${Math.floor(Math.random() * 1000)}`;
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

  // --- Métodos de Autenticação ---
  login(usuario, senha) {
    const usuarios = this.getCollection('usuarios');
    const encontrado = usuarios.find(
      u => u.usuario.toLowerCase() === usuario.toLowerCase() && u.senha === senha
    );

    if (encontrado) {
      const sessao = { id: encontrado.id, nome: encontrado.nome, perfil: encontrado.perfil };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessao));
      return sessao;
    }
    return null;
  },

  logout() {
    sessionStorage.removeItem(SESSION_KEY);
  },

  getCurrentUser() {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  }
};
