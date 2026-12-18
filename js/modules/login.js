import { Store } from '../store.js';

function escaparHtml(texto) {
  return String(texto || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function atualizarSenhaUsuarioNoStore(usuarioAlvo, novaSenha) {
  if (!usuarioAlvo) return null;

  const usuarioAtualizado = {
    ...usuarioAlvo,
    senha: novaSenha,
    password: novaSenha,
    primeiroAcessoConcluido: true
  };

  if (typeof Store.updateItem === 'function' && usuarioAlvo.id !== undefined) {
    try {
      Store.updateItem('usuarios', usuarioAlvo.id, {
        senha: novaSenha,
        password: novaSenha,
        primeiroAcessoConcluido: true
      });
    } catch (err) {}
  }

  if (typeof Store.getCollection === 'function' && typeof Store.saveCollection === 'function') {
    ['usuarios', 'users'].forEach((chave) => {
      try {
        const lista = Store.getCollection(chave);
        if (Array.isArray(lista) && lista.length > 0) {
          const novaLista = lista.map((u) => {
            const mesmoId = usuarioAlvo.id !== undefined && String(u.id) === String(usuarioAlvo.id);
            const mesmoLogin =
              (u.usuario && usuarioAlvo.usuario && String(u.usuario).toLowerCase() === String(usuarioAlvo.usuario).toLowerCase()) ||
              (u.login && usuarioAlvo.login && String(u.login).toLowerCase() === String(usuarioAlvo.login).toLowerCase());

            if (mesmoId || mesmoLogin) {
              return {
                ...u,
                senha: novaSenha,
                password: novaSenha,
                primeiroAcessoConcluido: true
              };
            }
            return u;
          });
          Store.saveCollection(chave, novaLista);
        }
      } catch (err) {}
    });
  }

  return usuarioAtualizado;
}

export const LoginModule = {
  render() {
    return `
      <div class="login-card">
        <div class="login-header">
          <h2>Gestão<span>Vendas</span></h2>
          <p>Acesse o sistema com suas credenciais</p>
        </div>

        <div id="login-error" class="error-msg hidden">Usuário ou senha inválidos.</div>

        <!-- ETAPA 1: Seleção de Empresa -->
        <div id="step-select-company">
          <div class="form-group">
            <label for="login-empresa">Selecione a empresa</label>
            <select id="login-empresa">
              <option value="">Carregando empresas...</option>
            </select>
          </div>
          <button type="button" id="btn-confirm-company" class="btn-primary" style="width: 100%;" disabled>
            Continuar
          </button>
        </div>

        <!-- ETAPA 2: Usuário e Senha (exibida apenas após selecionar a empresa) -->
        <form id="login-form" class="hidden">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 1rem; padding: 0.65rem 0.85rem; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 8px;">
            <div>
              <div style="font-size: 0.72rem; color: #64748b; text-transform: uppercase; font-weight: 700;">Empresa selecionada</div>
              <div id="selected-company-name" style="font-size: 0.95rem; font-weight: 700; color: #0f172a;">-</div>
            </div>
            <button type="button" id="btn-change-company" style="background: transparent; border: 1px solid #cbd5e1; color: #334155; font-size: 0.78rem; font-weight: 600; padding: 0.35rem 0.65rem; border-radius: 6px; cursor: pointer;">
              Trocar
            </button>
          </div>

          <div class="form-group">
            <label for="login-user">Usuário</label>
            <input type="text" id="login-user" placeholder="Ex: admin" required autocomplete="username">
          </div>

          <div class="form-group">
            <label for="login-pass">Senha</label>
            <input type="password" id="login-pass" placeholder="••••••" required autocomplete="current-password">
          </div>

          <button type="submit" id="btn-login-submit" class="btn-primary">Entrar no Sistema</button>
        </form>

        <div style="text-align: center; margin-top: 1.15rem; padding-top: 1rem; border-top: 1px solid #e2e8f0;">
          <p style="font-size: 0.82rem; color: #64748b; margin-bottom: 0.55rem;">
            É uma nova empresa?
          </p>
          <button
            type="button"
            id="btn-open-register-company"
            class="btn-secondary"
            style="width: 100%; font-weight: 600;"
          >
            + Criar conta para minha empresa
          </button>
        </div>

        <p style="text-align: center; font-size: 0.78rem; color: #94a3b8; margin-top: 1rem;">
          Acesso padrão: <strong>admin</strong> / Senha: <strong>123</strong>
        </p>
      </div>

      <!-- Pop-up de Cadastro de Nova Empresa -->
      <div id="register-company-modal" class="modal-overlay hidden">
        <div class="modal-box" style="max-width: 460px; width: 95%; border-top: 5px solid #16a34a;">
          <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 0.75rem;">
            <span style="font-size: 1.6rem;">🏢</span>
            <div>
              <h3 style="margin: 0; color: #166534;">Cadastrar Nova Empresa</h3>
              <p style="font-size: 0.82rem; color: #64748b; margin: 0.15rem 0 0 0;">
                Seus dados ficarão 100% isolados de outras empresas
              </p>
            </div>
          </div>

          <div id="register-company-error" class="error-msg hidden" style="margin-bottom: 0.85rem;"></div>

          <form id="register-company-form">
            <div class="form-group">
              <label for="reg-empresa-nome">Nome da Empresa *</label>
              <input type="text" id="reg-empresa-nome" placeholder="Ex: Loja Exemplo Ltda" required>
            </div>

            <div class="form-group">
              <label for="reg-admin-nome">Seu Nome (Administrador) *</label>
              <input type="text" id="reg-admin-nome" placeholder="Ex: Maria Souza" required>
            </div>

            <div class="form-group">
              <label for="reg-admin-user">Login de Acesso *</label>
              <input type="text" id="reg-admin-user" placeholder="Ex: maria.loja" required autocomplete="username">
            </div>

            <div class="form-group">
              <label for="reg-admin-pass">Senha *</label>
              <input type="password" id="reg-admin-pass" placeholder="Mínimo 4 caracteres" minlength="4" required autocomplete="new-password">
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 1rem;">
              <button type="button" id="btn-cancel-register-company" class="btn-secondary">Cancelar</button>
              <button type="submit" id="btn-submit-register-company" class="btn-primary" style="margin-top: 0; width: auto;">
                Criar Empresa e Entrar
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- Pop-up Obrigatório de Alteração de Senha no Primeiro Acesso -->
      <div id="first-access-password-modal" class="modal-overlay hidden">
        <div class="modal-box" style="max-width: 440px; width: 95%; border-top: 5px solid #2563eb;">
          <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 0.75rem;">
            <span style="font-size: 1.65rem;">🔐</span>
            <div>
              <h3 style="margin: 0; color: #1e3a8a;">Primeiro Acesso Detectado</h3>
              <p id="first-access-user-subtitle" style="font-size: 0.82rem; color: #64748b; margin: 0.15rem 0 0 0;">
                Altere a senha padrão antes de continuar
              </p>
            </div>
          </div>

          <div style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; border-radius: 8px; padding: 0.7rem 0.85rem; font-size: 0.84rem; line-height: 1.45; margin-bottom: 1rem;">
            Por segurança, como você entrou usando a senha temporária <strong>1234</strong>, defina uma nova senha pessoal para acessar o sistema.
          </div>

          <div id="first-access-error" class="error-msg hidden" style="margin-bottom: 0.85rem;"></div>

          <form id="first-access-password-form">
            <div class="form-group">
              <label for="new-user-pass">Nova Senha *</label>
              <input
                type="password"
                id="new-user-pass"
                placeholder="Digite sua nova senha"
                minlength="4"
                required
                autocomplete="new-password"
              >
            </div>

            <div class="form-group">
              <label for="confirm-user-pass">Confirmar Nova Senha *</label>
              <input
                type="password"
                id="confirm-user-pass"
                placeholder="Repita a nova senha"
                minlength="4"
                required
                autocomplete="new-password"
              >
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 1rem;">
              <button type="button" id="btn-cancel-first-access" class="btn-secondary">Cancelar</button>
              <button type="submit" class="btn-primary" style="margin-top: 0; width: auto;">
                ✓ Salvar Senha e Entrar
              </button>
            </div>
          </form>
        </div>
      </div>
    `;
  },

  init(onSuccess) {
    const form = document.getElementById('login-form');
    const errorBox = document.getElementById('login-error');
    const btnLoginSubmit = document.getElementById('btn-login-submit');
    const selectEmpresa = document.getElementById('login-empresa');

    const stepSelectCompany = document.getElementById('step-select-company');
    const btnConfirmCompany = document.getElementById('btn-confirm-company');
    const btnChangeCompany = document.getElementById('btn-change-company');
    const selectedCompanyName = document.getElementById('selected-company-name');
    const inputLoginUser = document.getElementById('login-user');
    const inputLoginPass = document.getElementById('login-pass');

    function atualizarBotaoContinuar() {
      if (!btnConfirmCompany || !selectEmpresa) return;
      btnConfirmCompany.disabled = !selectEmpresa.value;
    }

    if (selectEmpresa) {
      selectEmpresa.addEventListener('change', atualizarBotaoContinuar);
    }

    if (btnConfirmCompany) {
      btnConfirmCompany.addEventListener('click', () => {
        if (!selectEmpresa?.value) return;
        const nome = selectEmpresa.options[selectEmpresa.selectedIndex]?.textContent || selectEmpresa.value;
        if (selectedCompanyName) selectedCompanyName.textContent = nome;
        if (stepSelectCompany) stepSelectCompany.classList.add('hidden');
        if (form) form.classList.remove('hidden');
        if (errorDiv) errorDiv.classList.add('hidden');
        if (inputLoginUser) inputLoginUser.focus();
      });
    }

    if (btnChangeCompany) {
      btnChangeCompany.addEventListener('click', () => {
        if (form) form.classList.add('hidden');
        if (stepSelectCompany) stepSelectCompany.classList.remove('hidden');
        if (errorDiv) errorDiv.classList.add('hidden');
        if (inputLoginPass) inputLoginPass.value = '';
      });
    }

    async function carregarEmpresasLogin() {
      if (!selectEmpresa) return;
      try {
        const empresas = await Store.listarEmpresas();
        if (empresas.length === 0) {
          selectEmpresa.innerHTML = `<option value="">Nenhuma empresa cadastrada</option>`;
          atualizarBotaoContinuar();
          return;
        }
        selectEmpresa.innerHTML =
          `<option value="">-- Escolha uma empresa --</option>` +
          empresas
            .map(emp => `<option value="${escaparHtml(emp.id)}">${escaparHtml(emp.nome)}</option>`)
            .join('');
        atualizarBotaoContinuar();
      } catch {
        selectEmpresa.innerHTML = `<option value="">Erro ao carregar empresas</option>`;
        atualizarBotaoContinuar();
      }
    }

    carregarEmpresasLogin();

    // Elementos do modal de cadastro de empresa
    const btnOpenRegister = document.getElementById('btn-open-register-company');
    const modalRegister = document.getElementById('register-company-modal');
    const formRegister = document.getElementById('register-company-form');
    const errorRegister = document.getElementById('register-company-error');
    const btnCancelRegister = document.getElementById('btn-cancel-register-company');
    const btnSubmitRegister = document.getElementById('btn-submit-register-company');

    // Elementos do modal de primeiro acesso
    const modalPrimeiroAcesso = document.getElementById('first-access-password-modal');
    const modalSubtitulo = document.getElementById('first-access-user-subtitle');
    const formNovaSenha = document.getElementById('first-access-password-form');
    const erroNovaSenha = document.getElementById('first-access-error');
    const inpNovaSenha = document.getElementById('new-user-pass');
    const inpConfirmarSenha = document.getElementById('confirm-user-pass');
    const btnCancelarPrimeiroAcesso = document.getElementById('btn-cancel-first-access');

    let usuarioPendente = null;

    // --- Login Multi-Empresa ---
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorBox.classList.add('hidden');

      const usuario = document.getElementById('login-user').value.trim();
      const senha = document.getElementById('login-pass').value;
      const empresaId = selectEmpresa?.value || '';

      btnLoginSubmit.disabled = true;
      btnLoginSubmit.textContent = 'Entrando...';

      let user = null;
      try {
        if (typeof Store.loginAsync === 'function') {
          user = await Store.loginAsync(usuario, senha, empresaId);
        } else {
          user = Store.login(usuario, senha);
        }
      } catch (err) {
        // Fallback para login local apenas se não conseguir falar com o servidor
        const erroRede = err?.message?.includes('Failed to fetch') || err?.name === 'TypeError';
        if (erroRede) {
          user = Store.login(usuario, senha);
        } else {
          errorBox.textContent = err?.message || 'Usuário ou senha inválidos.';
          errorBox.classList.remove('hidden');
          btnLoginSubmit.disabled = false;
          btnLoginSubmit.textContent = 'Entrar no Sistema';
          return;
        }
      }

      btnLoginSubmit.disabled = false;
      btnLoginSubmit.textContent = 'Entrar no Sistema';

      if (!user) {
        errorBox.textContent = 'Usuário ou senha inválidos.';
        errorBox.classList.remove('hidden');
        return;
      }

      // Verifica se é primeiro acesso com senha temporária '1234'
      const precisaTrocarSenha = senha === '1234' && !user.primeiroAcessoConcluido;
      if (precisaTrocarSenha) {
        usuarioPendente = user;
        if (modalSubtitulo) {
          modalSubtitulo.innerHTML = `Olá, <strong>${escaparHtml(user.nome || user.usuario)}</strong>. Defina uma nova senha antes de continuar.`;
        }
        erroNovaSenha.classList.add('hidden');
        formNovaSenha.reset();
        modalPrimeiroAcesso.classList.remove('hidden');
        inpNovaSenha.focus();
        return;
      }

      onSuccess(user);
    });

    // --- Cadastro de Nova Empresa ---
    btnOpenRegister?.addEventListener('click', () => {
      errorRegister.classList.add('hidden');
      formRegister.reset();
      modalRegister.classList.remove('hidden');
      document.getElementById('reg-empresa-nome')?.focus();
    });

    btnCancelRegister?.addEventListener('click', () => {
      modalRegister.classList.add('hidden');
    });

    formRegister?.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorRegister.classList.add('hidden');

      const nomeEmpresa = document.getElementById('reg-empresa-nome').value.trim();
      const nomeAdmin = document.getElementById('reg-admin-nome').value.trim();
      const usuario = document.getElementById('reg-admin-user').value.trim();
      const senha = document.getElementById('reg-admin-pass').value;

      btnSubmitRegister.disabled = true;
      btnSubmitRegister.textContent = 'Criando...';

      try {
        const user = await Store.registerEmpresa({ nomeEmpresa, nomeAdmin, usuario, senha });
        modalRegister.classList.add('hidden');
        onSuccess(user);
      } catch (err) {
        errorRegister.textContent = err?.message || 'Erro ao cadastrar empresa.';
        errorRegister.classList.remove('hidden');
      } finally {
        btnSubmitRegister.disabled = false;
        btnSubmitRegister.textContent = 'Criar Empresa e Entrar';
      }
    });

    // --- Primeiro Acesso (Troca de Senha) ---
    btnCancelarPrimeiroAcesso?.addEventListener('click', () => {
      modalPrimeiroAcesso.classList.add('hidden');
      usuarioPendente = null;
      Store.logout();
    });

    formNovaSenha?.addEventListener('submit', (e) => {
      e.preventDefault();
      erroNovaSenha.classList.add('hidden');

      const novaSenha = inpNovaSenha.value;
      const confirmarSenha = inpConfirmarSenha.value;

      if (novaSenha.length < 4) {
        erroNovaSenha.textContent = 'A nova senha deve ter pelo menos 4 caracteres.';
        erroNovaSenha.classList.remove('hidden');
        return;
      }

      if (novaSenha === '1234') {
        erroNovaSenha.textContent = 'Escolha uma senha diferente da temporária 1234.';
        erroNovaSenha.classList.remove('hidden');
        return;
      }

      if (novaSenha !== confirmarSenha) {
        erroNovaSenha.textContent = 'As senhas digitadas não coincidem.';
        erroNovaSenha.classList.remove('hidden');
        return;
      }

      const usuarioAtualizado = atualizarSenhaUsuarioNoStore(usuarioPendente, novaSenha);
      modalPrimeiroAcesso.classList.add('hidden');
      usuarioPendente = null;
      onSuccess(usuarioAtualizado);
    });
  }
};
