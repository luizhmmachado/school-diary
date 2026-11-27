function detectApiUrl() {
  try {
    const w = typeof window !== 'undefined' ? window : {};
    const fromWindow = w.API_URL || (w.ENV && w.ENV.API_URL);
    const fromMeta = (typeof document !== 'undefined')
      ? (document.querySelector('meta[name="api-url"]')?.content || null)
      : null;
    return fromWindow || fromMeta || '/api';
  } catch {
    return '/api';
  }
}

const API_URL = detectApiUrl();
const SIDEBAR_STATE_KEY = 'sidebarCollapsed';
const SESSION_KEY = 'sd-session';
const USER_ID_KEY = 'sd-user-id';

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function setSession(data = {}) {
  const user = data.user || null;
  const session = {
    token: data.token || data.accessToken || data.idToken || null,
    userId: data.userId || user?.id || user?.userId || user?.uid || data.email || data.id || null,
    user,
    authProvider: data.authProvider || user?.authProvider || null,
  };
  if (!session.userId) {
    let uid = localStorage.getItem(USER_ID_KEY);
    if (!uid) {
      uid = `user-${Math.random().toString(16).slice(2)}`;
      localStorage.setItem(USER_ID_KEY, uid);
    }
    session.userId = uid;
  }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

function getSession() {
  return readSession();
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function getOrCreateUserId() {
  const sess = readSession();
  if (sess?.userId) return sess.userId;
  let uid = localStorage.getItem(USER_ID_KEY);
  if (!uid) {
    uid = `user-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(USER_ID_KEY, uid);
  }
  return uid;
}

function getAuthToken() {
  const sess = readSession();
  return sess?.token || null;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  })[character]);
}

async function redirectIfAuthenticated() {
  const session = readSession();
  if (!session?.token) return false;

  try {
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${session.token}` },
    });

    if (res.status === 401) {
      clearSession();
      return false;
    }

    if (!res.ok) return false;

    const data = await res.json();
    if (!data?.success || !data.user) {
      return false;
    }

    setSession({
      token: session.token,
      userId: data.user.userId,
      user: data.user,
      authProvider: data.user.authProvider,
    });
    window.location.replace('/dashboard/index.html');
    return true;
  } catch (error) {
    return false;
  }
}

function showDeleteConfirmation(modal, isGoogle) {
  const body = modal.querySelector('[data-role="profile-body"]');
  const actions = modal.querySelector('[data-role="profile-actions"]');
  if (!body || !actions) return;

  body.innerHTML = `
    <p class="profile-delete-warning">
      ${isGoogle ? 'Remover a conta Google' : 'Remover a conta'} apaga permanentemente seu perfil, aulas e eventos. Esta ação não pode ser desfeita.
    </p>
  `;
  actions.innerHTML = `
    <button type="button" class="profile-btn profile-btn-ghost" data-action="cancel-delete">Cancelar</button>
    <button type="button" class="profile-btn profile-btn-danger" data-action="confirm-delete">Remover definitivamente</button>
  `;

  actions.querySelector('[data-action="cancel-delete"]').addEventListener('click', () => {
    modal.closest('.profile-modal-backdrop')?.remove();
  });

  actions.querySelector('[data-action="confirm-delete"]').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = 'Removendo...';

    try {
      const token = getAuthToken();
      const res = await fetch(`${API_URL}/auth/account`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok && res.status !== 401) {
        throw new Error('Falha ao remover conta');
      }

      clearSession();
      localStorage.removeItem(USER_ID_KEY);
      window.location.replace('/login-page/');
    } catch (error) {
      button.disabled = false;
      button.textContent = 'Remover definitivamente';
      const warning = modal.querySelector('.profile-delete-warning');
      if (warning) {
        warning.textContent = 'Não foi possível remover a conta. Tente novamente.';
      }
    }
  });
}

function openProfileModal() {
  const session = readSession();
  if (!session?.token) {
    window.location.replace('/login-page/');
    return;
  }

  const backdrop = document.createElement('div');
  backdrop.className = 'profile-modal-backdrop';

  const modal = document.createElement('div');
  modal.className = 'profile-modal';
  modal.innerHTML = '<p class="profile-modal-loading">Carregando perfil...</p>';

  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  const close = () => backdrop.remove();
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  (async () => {
    let user = session.user || {};
    let provider = session.authProvider || user.authProvider || '';

    try {
      const res = await fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${session.token}` },
      });

      if (res.status === 401) {
        clearSession();
        window.location.replace('/login-page/');
        return;
      }

      if (res.ok) {
        const data = await res.json();
        if (data?.success && data.user) {
          user = data.user;
          provider = data.user.authProvider || provider;
          setSession({
            token: session.token,
            userId: data.user.userId,
            user: data.user,
            authProvider: provider,
          });
        }
      }
    } catch (error) {
      // Mantém os dados da sessão quando não for possível consultar a API.
    }

    const name = user?.name || 'Usuário';
    const email = user?.email || '';
    const picture = user?.picture || '/images/avatar.svg';
    const isGoogle = provider === 'google';

    modal.innerHTML = `
      <header class="profile-modal-header">
        <img class="profile-modal-avatar" src="${escapeHtml(picture)}" alt="Foto de perfil" data-role="profile-avatar">
        <div class="profile-modal-identity">
          <h3>${escapeHtml(name)}</h3>
          <p>${escapeHtml(email)}</p>
          <span class="profile-provider">${isGoogle ? 'Conta Google' : 'Conta com e-mail'}</span>
        </div>
        <button type="button" class="profile-modal-close" data-action="close" aria-label="Fechar">×</button>
      </header>
      <div class="profile-modal-body" data-role="profile-body">
        <p class="profile-modal-hint">
          ${isGoogle
            ? 'Sua conta está conectada ao Google. Você pode remover a conta a qualquer momento.'
            : 'Sua conta foi criada com e-mail e senha.'}
        </p>
      </div>
      <div class="profile-modal-actions" data-role="profile-actions">
        <button type="button" class="profile-btn profile-btn-ghost" data-action="logout">Sair</button>
        <button type="button" class="profile-btn profile-btn-danger" data-action="delete">
          ${isGoogle ? 'Remover conta Google' : 'Remover conta'}
        </button>
      </div>
    `;

    const avatar = modal.querySelector('[data-role="profile-avatar"]');
    if (avatar) {
      avatar.addEventListener('error', () => {
        avatar.src = '/images/avatar.svg';
      });
    }

    modal.querySelector('[data-action="close"]')?.addEventListener('click', close);
    modal.querySelector('[data-action="logout"]')?.addEventListener('click', () => {
      clearSession();
      window.location.replace('/login-page/');
    });
    modal.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
      showDeleteConfirmation(modal, isGoogle);
    });
  })();
}

window.SessionManager = {
  getSession,
  setSession,
  clearSession,
  getOrCreateUserId,
  getAuthToken,
  redirectIfAuthenticated,
  openProfileModal,
};

// Variáveis CSS
function cssVar(name, fallback = '') {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name);
  return (v && v.trim()) || fallback;
}

const COLOR_WEAK = cssVar('--red-alert', '#e53935');
const COLOR_MEDIUM = cssVar('--blue-alert', '#f9a825');
const COLOR_STRONG = cssVar('--green-alert', '#43a047');

function initSidebar() {
  const layout = document.querySelector('.layout');
  const toggle = document.querySelector('[data-role="sidebar-toggle"]');
  if (!layout || !toggle) return;

  layout.style.transition = 'none';

  const saved = localStorage.getItem(SIDEBAR_STATE_KEY);
  const isCollapsed = saved === 'true';
  if (isCollapsed) {
    layout.classList.add('collapsed');
  } else {
    layout.classList.remove('collapsed');
  }

  requestAnimationFrame(() => {
    layout.style.transition = '';
  });

  toggle.addEventListener('click', () => {
    layout.classList.toggle('collapsed');
    const nowCollapsed = layout.classList.contains('collapsed');
    localStorage.setItem(SIDEBAR_STATE_KEY, String(nowCollapsed));
  });
}

function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const tab = item.dataset.tab;
      if (tab === 'calendar') {
        e.preventDefault();
        window.location.href = '/dashboard/calendar/';
      }else if (tab === 'dashboard') {
        e.preventDefault();
        window.location.href = '/dashboard/';
      }else if (tab === 'classes') {
        e.preventDefault();
        window.location.href = '/dashboard/classes/';
      }else if (tab === 'profile') {
        e.preventDefault();
        openProfileModal();
      }
    });
  });
}

function togglePassword() {
  const passwordInput = document.getElementById('password');
  const toggleIcon = document.getElementById('toggle-icon');
  
  if (passwordInput.type === 'password') {
    passwordInput.type = 'text';
    toggleIcon.src = '/images/hide-password.svg';
    toggleIcon.alt = 'Esconder senha';
  } else {
    passwordInput.type = 'password';
    toggleIcon.src = '/images/show-password.svg';
    toggleIcon.alt = 'Mostrar senha';
  }
}

async function handleGoogleLogin(response) {
  try {
    const credential = response.credential;
    
    const result = await fetch(`${API_URL}/auth/google`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ credential }),
    });
    
    const data = await result.json();
    
    if (data.success) {
      if (window.SessionManager) {
        window.SessionManager.setSession({
          token: data.token || data.accessToken || credential,
          userId: data.userId || data.user?.id || data.user?.userId,
          user: data.user,
          email: data.user?.email,
        });
      }
      window.location.href = '/dashboard/index.html';
    } else {
      alert('Erro ao fazer login: ' + data.message);
    }
  } catch (error) {
    alert('Erro ao fazer login com Google. Tente novamente.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  initNavigation();
});