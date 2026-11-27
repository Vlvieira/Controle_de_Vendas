# GestãoVendas Pro - Modular (SQLite Local + Cloudflare D1)

Aplicação completa de gestão de vendas, estoque, clientes, usuários e suporte com persistência dual:
- **Execução Local:** SQLite nativo (`banco_local.sqlite`) via Node.js (`server-local.js`).
- **Produção (Cloudflare Pages):** Cloudflare D1 via Pages Functions (`functions/api/[[route]].js`).
- **Fallback Offline:** Sincronização transparente com `localStorage` e migração automática na primeira conexão com o banco.

## 1. Como rodar localmente com SQLite
1. Extraia este arquivo ZIP e abra a pasta no **VS Code**.
2. No terminal (requer Node.js 22+ com suporte nativo a `node:sqlite`), execute:
   ```bash
   node server-local.js
   ```
3. Acesse `http://localhost:3000`.
   - O arquivo `banco_local.sqlite` será criado automaticamente na raiz do projeto com todas as tabelas de `schema.sql`.
   - Login padrão: **Usuário:** `admin` | **Senha:** `123`.

## 2. Como subir para o Cloudflare Pages com D1
1. Crie o banco D1 na sua conta Cloudflare:
   ```bash
   npx wrangler d1 create gestao-vendas-db
   ```
2. Copie o `database_id` gerado no terminal e cole no arquivo `wrangler.toml`.
3. Crie as tabelas no banco D1 remoto:
   ```bash
   npx wrangler d1 execute gestao-vendas-db --remote --file=./schema.sql
   ```
4. Faça o deploy do projeto no Cloudflare Pages:
   ```bash
   npx wrangler pages deploy .
   ```
5. No painel da Cloudflare (**Workers & Pages > seu projeto > Settings > Functions > D1 database bindings**), vincule a variável **`DB`** ao banco **`gestao-vendas-db`**.
