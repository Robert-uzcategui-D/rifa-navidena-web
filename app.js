/* ==========================================================================
   RIFA NAVIDEÑA VIRTUAL (000–999) · CLIENTE BFF SEGURO (SIN CLAVES NI BYPASS)
   ========================================================================== */

(() => {
  'use strict';

  const POPOVER_POLYFILL_URL = 'https://cdn.jsdelivr.net/npm/@oddbird/popover-polyfill@0.6.1/dist/popover.min.js';
  const REMOTE_PORTAL_ORIGIN = 'https://rifa-navidena-five.vercel.app';
  const IS_STATIC_SHOWCASE = window.location.hostname.endsWith('.github.io');
  const CONFIG_STORAGE_KEY = 'rifa_navidena_config_v1';
  const SYNC_INTERVAL_MS = 8000;

  const Logic = window.RifaLogic;

  const DEFAULT_CONFIG = {
    titulo: 'Gran Rifa Navideña · Combo para tu Hogar',
    subtitulo: 'Venga un Abrazo · 1,000 Números (000 al 999)',
    precioTicket: 5,
    moneda: '$',
    premios: [
      'Cocina 4 hornillas',
      'Lavadora doble tina',
      'Aire de ventana o Split 12.000 BTU / 110V',
      'Licuadora',
      'Olla de presión',
      'Cafetera eléctrica',
    ],
  };

  const AUTH_ERROR_MESSAGES = {
    no_autorizado: 'Tu cuenta Google no está autorizada en este dominio. Solicita a la Administradora Principal que agregue tu correo.',
    cuenta_inactiva: 'Tu cuenta fue desactivada por la Administradora Principal.',
    google_no_configurado: 'El acceso con Google aún está pendiente de activar sus credenciales OAuth en el servidor.',
    google_cancelado: 'Acceso con Google cancelado o expirado. Inténtalo de nuevo.',
    google_error: 'No se pudo completar el inicio de sesión con Google.',
    limite_intentos: 'Demasiados intentos seguidos. Espera unos minutos antes de reintentar.',
    bd_pendiente: 'Base de datos pendiente de actualización por el administrador.',
  };

  const ORDERED_KEYS = Array.from({ length: 1000 }, (_, i) => String(i).padStart(3, '0'));

  const state = {
    config: loadConfig(),
    numbers: new Map(),
    lotes: new Map(),
    tileMap: new Map(),
    centenaCards: [],
    logs: [],
    invites: [],
    serviceOk: false,
    googleEnabled: false,
    teamKey: '',
    actor: {
      rol: Logic.ROLES.PUBLIC,
      nombre: 'Público',
      email: null,
      user_id: null,
    },
    hayAdmin: false,
    activeTab: 'grid',
    filters: {
      search: '',
      estado: 'todos',
      vendedor: '__ALL__',
      centena: 'all',
    },
    logFilters: {
      search: '',
      accion: '__ALL__',
    },
    whatsappMode: false,
    whatsappBlockFilter: 'all',
    whatsappHighlightFree: true,
    editingNumero: null,
    editingSnapshot: null,
    editingLote: null,
    isSavingNumber: false,
    snowEnabled: true,
    snowAnimId: null,
    pendingToasts: [],
  };

  const dom = {};

  function cacheDOM() {
    const ids = [
      'snow-canvas',
      'service-banner',
      'service-banner-msg',
      'btn-service-retry',
      'hero-header',
      'connection-badge',
      'connection-text',
      'role-badge',
      'btn-auth',
      'public-readonly-notice',
      'public-readonly-text',
      'btn-notice-login',
      'raffle-title',
      'raffle-subtitle',
      'raffle-prizes',
      'raffle-price-badge',
      'btn-whatsapp-mode',
      'btn-open-block',
      'btn-open-config',
      'btn-export-xlsx',
      'btn-export-xlsx-lotes',
      'btn-export-xlsx-logs',
      'btn-toggle-snow',
      'btn-flyer-thumb',
      'btn-open-flyer',
      'modal-flyer',
      'wa-restore-hint',
      'wa-summary-strip',
      'wa-free-count',
      'stat-libres',
      'stat-libres-pct',
      'stat-apartados',
      'stat-apartados-monto',
      'stat-pagados',
      'stat-pagados-pct',
      'stat-recaudado',
      'progress-fill',
      'stat-meta',
      'tab-grid',
      'tab-sellers',
      'tab-logs',
      'view-grid',
      'view-sellers',
      'view-logs',
      'search-input',
      'btn-clear-search',
      'filter-vendedor',
      'search-count',
      'grid-container',
      'grid-empty',
      'btn-reset-filters',
      'form-bloque',
      'mode-range',
      'mode-list',
      'bloque-rango-wrap',
      'bloque-desde',
      'bloque-hasta',
      'btn-add-50',
      'btn-add-100',
      'bloque-lista-wrap',
      'bloque-lista',
      'bloque-accion',
      'bloque-vendedor-wrap',
      'bloque-vendedor',
      'bloque-tel-wrap',
      'bloque-vendedor-tel',
      'bloque-solo-libres',
      'bloque-solo-sin-vendedor',
      'block-preview',
      'btn-submit-bloque',
      'sellers-tbody',
      'sellers-tfoot',
      'form-invitar',
      'invite-email',
      'invite-nombre',
      'invite-rol',
      'btn-submit-invite',
      'form-team-key',
      'admin-team-key-input',
      'btn-copy-team-key',
      'btn-gen-team-key',
      'btn-save-team-key',
      'domain-stat-activas',
      'domain-stat-pendientes',
      'domain-stat-suspendidas',
      'invites-list',
      'logs-search',
      'logs-action-filter',
      'logs-count',
      'btn-export-logs-csv',
      'logs-tbody',
      'footer-mode-note',
      'whatsapp-toolbar',
      'wa-block-filter',
      'wa-highlight-free',
      'btn-wa-download-png',
      'btn-wa-hide-bar',
      'btn-wa-exit',
      'lotes-stat-asignados',
      'lotes-stat-reportados',
      'lotes-stat-verificados',
      'lotes-stat-liquidado',
      'lotes-tbody',
      'modal-numero',
      'modal-numero-badge',
      'numero-conflict-alert',
      'numero-team-key-wrap',
      'edit-clave-equipo',
      'numero-ticket-token-box',
      'numero-ticket-token-value',
      'form-numero',
      'edit-vendedor',
      'edit-vendedor-tel',
      'edit-comprador-nombre',
      'edit-comprador-cedula',
      'edit-comprador-tel',
      'btn-open-buyer-wa',
      'edit-referencia',
      'edit-updated-at',
      'btn-copy-ticket',
      'btn-liberar-numero',
      'btn-save-numero',
      'modal-lote-asignar',
      'modal-lote-asignar-badge',
      'form-lote-asignar',
      'lote-asignar-nombre',
      'lote-asignar-tel',
      'lote-asignar-email',
      'lote-asignar-solo-libres',
      'lote-asignar-error-box',
      'btn-lote-liberar',
      'btn-submit-lote-asignar',
      'modal-lote-pago',
      'modal-lote-pago-badge',
      'lote-pago-resumen',
      'form-lote-pago',
      'lote-pago-ref',
      'lote-pago-monto',
      'lote-pago-notas',
      'lote-pago-meta',
      'lote-pago-error-box',
      'btn-submit-lote-pago',
      'modal-config',
      'form-config',
      'config-titulo',
      'config-subtitulo',
      'config-precio',
      'config-moneda',
      'config-premios',
      'btn-config-reset',
      'modal-auth',
      'auth-session-box',
      'auth-session-summary',
      'btn-logout',
      'form-redeem-team-key',
      'auth-redeem-key-input',
      'btn-redeem-team-key',
      'auth-redeem-error',
      'auth-google-box',
      'btn-google-login',
      'auth-google-hint',
      'form-auth',
      'auth-mode-login',
      'auth-mode-signup',
      'auth-signup-fields',
      'auth-nombre',
      'auth-tel',
      'auth-email',
      'auth-password',
      'auth-error-box',
      'btn-submit-auth',
      'vendedores-datalist',
      'toast-stack',
      'sr-announcer',
    ];
    for (const id of ids) {
      dom[id] = document.getElementById(id);
    }
  }

  /* ========================================================================
     UTILIDADES Y TRANSPORTE SEGURO BFF (/api/*)
     ======================================================================== */
  async function apiFetch(path, options = {}) {
    const url = IS_STATIC_SHOWCASE ? `${REMOTE_PORTAL_ORIGIN}${path}` : path;
    const fetchOpts = {
      method: options.method || 'GET',
      credentials: IS_STATIC_SHOWCASE ? 'omit' : 'same-origin',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    };

    const res = await fetch(url, fetchOpts);
    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    return { ok: res.ok, status: res.status, data };
  }

  function loadConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_CONFIG);
      const parsed = JSON.parse(raw);
      const rawPremios = Array.isArray(parsed.premios) && parsed.premios.length ? parsed.premios : [...DEFAULT_CONFIG.premios];
      const isLegacyDefaultPrizes =
        rawPremios.length === 6 &&
        rawPremios[1] === 'Lavadora semi automática' &&
        rawPremios[2] === 'Nevera semi escarchada';
      return {
        titulo: typeof parsed.titulo === 'string' && parsed.titulo.trim() ? parsed.titulo.trim() : DEFAULT_CONFIG.titulo,
        subtitulo:
          typeof parsed.subtitulo === 'string' && parsed.subtitulo !== 'Electrodomésticos Damasco · 1,000 Números (000 al 999)'
            ? parsed.subtitulo.trim()
            : DEFAULT_CONFIG.subtitulo,
        precioTicket: Number(parsed.precioTicket) > 0 ? Number(parsed.precioTicket) : DEFAULT_CONFIG.precioTicket,
        moneda: typeof parsed.moneda === 'string' && parsed.moneda.trim() ? parsed.moneda.trim() : DEFAULT_CONFIG.moneda,
        premios: isLegacyDefaultPrizes ? [...DEFAULT_CONFIG.premios] : rawPremios,
      };
    } catch {
      return structuredClone(DEFAULT_CONFIG);
    }
  }

  function saveConfig(newConfig) {
    state.config = newConfig;
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
    } catch {
      // Ignorar
    }
    renderConfig();
    refreshStatsAndSellers();
  }

  function formatMoney(amount) {
    const moneda = state.config.moneda || '$';
    const num = Number(amount) || 0;
    const formatted = Number.isInteger(num)
      ? num.toLocaleString('es-VE')
      : num.toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `${moneda}${formatted}`;
  }

  function normalizeRecord(row) {
    return {
      numero: String(row.numero).padStart(3, '0'),
      estado: row.estado === 'apartado' || row.estado === 'pagado' ? row.estado : 'libre',
      vendedor: row.vendedor ? String(row.vendedor).trim() : '',
      vendedor_telefono: row.vendedor_telefono ? String(row.vendedor_telefono).trim() : '',
      comprador_nombre: row.comprador_nombre ? String(row.comprador_nombre).trim() : '',
      comprador_cedula: row.comprador_cedula ? String(row.comprador_cedula).trim() : '',
      comprador_telefono: row.comprador_telefono ? String(row.comprador_telefono).trim() : '',
      referencia_pago: row.referencia_pago ? String(row.referencia_pago).trim() : '',
      ticket_token: row.ticket_token ? String(row.ticket_token).trim() : '',
      updated_at: row.updated_at || new Date().toISOString(),
    };
  }

  function createEmptyRecord(numero) {
    return {
      numero,
      estado: 'libre',
      vendedor: '',
      vendedor_telefono: '',
      comprador_nombre: '',
      comprador_cedula: '',
      comprador_telefono: '',
      referencia_pago: '',
      ticket_token: '',
      updated_at: new Date().toISOString(),
    };
  }

  function canSeePrivateDetails(row) {
    if (!row) return false;
    if (state.actor.rol === Logic.ROLES.ADMIN) return true;
    if (state.actor.rol === Logic.ROLES.VENDEDOR) {
      return !row.vendedor || row.vendedor.toLowerCase() === state.actor.nombre.toLowerCase();
    }
    return false;
  }

  function setConnectionStatus(statusKind, label) {
    dom['connection-text'].textContent = label;
    dom['connection-badge'].className = 'status-pill';
    if (statusKind === 'live') {
      dom['connection-badge'].classList.add('status-pill--live');
      dom['footer-mode-note'].textContent = 'Sesión segura HttpOnly · Permisos RBAC activos';
    } else if (statusKind === 'error') {
      dom['connection-badge'].classList.add('status-pill--error');
      dom['footer-mode-note'].textContent = 'Servicio en espera de inicialización segura';
    } else {
      dom['connection-badge'].classList.add('status-pill--connecting');
      dom['footer-mode-note'].textContent = 'Conectando con servidor seguro…';
    }
  }

  function applyRoleUI() {
    const rol = state.actor.rol;
    document.body.classList.remove('role-admin', 'role-vendedor', 'role-cliente', 'role-public');
    document.body.classList.add(`role-${rol}`);

    if (rol === Logic.ROLES.ADMIN) {
      dom['role-badge'].textContent = `Admin Principal (${state.actor.nombre})`;
      dom['btn-auth'].textContent = 'Mi Cuenta';
    } else if (rol === Logic.ROLES.VENDEDOR) {
      dom['role-badge'].textContent = `Equipo (${state.actor.nombre})`;
      dom['btn-auth'].textContent = 'Mi Cuenta';
    } else if (rol === Logic.ROLES.CLIENTE) {
      dom['role-badge'].textContent = `Cliente (${state.actor.nombre})`;
      dom['btn-auth'].textContent = 'Mi Cuenta';
    } else {
      dom['role-badge'].textContent = 'Vista Pública (Sin PII)';
      dom['btn-auth'].textContent = 'Iniciar sesión';
    }

    const showNotice = state.serviceOk && (rol === Logic.ROLES.PUBLIC || rol === Logic.ROLES.CLIENTE) && !state.whatsappMode;
    dom['public-readonly-notice'].hidden = !showNotice;
    if (dom['public-readonly-text'] && dom['btn-notice-login']) {
      if (rol === Logic.ROLES.CLIENTE) {
        dom['public-readonly-text'].textContent = `Hola ${state.actor.nombre}. Si perteneces al equipo, toca un número libre o entra en Mi Cuenta e ingresa la Clave de Equipo para vender.`;
        dom['btn-notice-login'].textContent = 'Activar Clave de Equipo';
      } else {
        dom['public-readonly-text'].textContent = 'Tablero público en vivo. Inicia sesión libremente con Google; para vender números necesitarás tu Clave de Equipo.';
        dom['btn-notice-login'].textContent = 'Iniciar sesión';
      }
    }

    if (dom['admin-team-key-input'] && rol === Logic.ROLES.ADMIN && state.teamKey) {
      dom['admin-team-key-input'].value = state.teamKey;
    }

    if ((rol === Logic.ROLES.PUBLIC || rol === Logic.ROLES.CLIENTE) && state.activeTab !== 'grid') {
      switchTab('grid');
    }

    renderAllTiles();
    refreshStatsAndSellers();
    applyFilters();
    renderLogsTable();
    renderInvitesList();
  }

  function renderConfig() {
    dom['raffle-title'].textContent = state.config.titulo;
    dom['raffle-subtitle'].textContent = state.config.subtitulo;
    dom['raffle-price-badge'].textContent = `${formatMoney(state.config.precioTicket)} USD`;

    const list = dom['raffle-prizes'];
    list.textContent = '';
    for (const premio of state.config.premios) {
      const li = document.createElement('li');
      li.textContent = premio;
      list.appendChild(li);
    }
  }

  function sanitizePhoneDigits(tel) {
    return String(tel || '').replace(/[^\d]/g, '');
  }

  function formatDateTime(iso) {
    if (!iso) return 'Sin modificaciones recientes';
    try {
      return new Date(iso).toLocaleString('es-VE', { dateStyle: 'short', timeStyle: 'short' });
    } catch {
      return '';
    }
  }

  function shortenVendorLabel(name) {
    const clean = String(name || '').trim();
    if (!clean) return '';
    const first = clean.split(/\s+/)[0];
    return first.length > 9 ? `${first.slice(0, 8)}…` : first;
  }

  function copyText(text) {
    if (navigator.clipboard?.writeText) {
      return navigator.clipboard.writeText(text);
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    return Promise.resolve();
  }

  /* ========================================================================
     POLYFILL CONDICIONAL, MODALES <dialog>, TOASTS POPOVER Y VALIDACIÓN ARIA
     ======================================================================== */
  function setupModernPlatformFeatures() {
    if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
      import(POPOVER_POLYFILL_URL).catch(() => {});
    }

    const dialogs = document.querySelectorAll('dialog');
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e, dlg) => {
        const r = dlg.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      dialogs.forEach((dlg) => {
        if (dlg.getAttribute('closedby') !== 'any') return;
        let pressedOutside = false;
        dlg.addEventListener('pointerdown', (e) => {
          pressedOutside = isOutside(e, dlg);
        });
        dlg.addEventListener('pointerup', (e) => {
          if (pressedOutside && isOutside(e, dlg)) dlg.close();
        });
      });
    }

    dialogs.forEach((dlg) => {
      dlg.addEventListener('close', () => {
        dlg.returnValue = '';
        if (!document.querySelector('dialog[open]') && state.pendingToasts.length) {
          const queued = state.pendingToasts.splice(0, state.pendingToasts.length);
          for (const item of queued) showToast(item.message, item.type);
        }
      });
    });

    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.closeDialog);
        if (target?.open) target.close();
      });
    });

    setupAccessibleValidation();
  }

  function setupAccessibleValidation() {
    const announcer = dom['sr-announcer'];
    let announceTimer = null;
    let announcedField = null;
    const flagged = new WeakSet();
    const announced = new WeakSet();
    const fallbackDirty = new WeakMap();
    const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('selector(:user-invalid)');

    const linkError = (el, shown) => {
      const errorId = el.dataset?.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
        n.replaceWith(`${n.getAttribute('aria-label')}: `);
      });
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const errId = el.dataset?.error;
      if (!errId) return;
      const errorEl = document.getElementById(errId);
      if (!errorEl) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(errorEl);
      }, 500);
    };

    const syncAria = (el, shouldAnnounce = false) => {
      if (!el?.matches?.('input, select, textarea')) return;
      let isInvalid = false;

      if (supportsUserInvalid) {
        isInvalid = el.matches(':user-invalid');
      } else {
        const st = fallbackDirty.get(el);
        if (st?.hasInteracted && st?.hasBlurred) {
          isInvalid = !el.validity.valid;
          el.classList.toggle('user-invalid-fallback', isInvalid);
          el.classList.toggle('user-valid-fallback', !isInvalid);
        }
      }

      if (isInvalid) {
        if (shouldAnnounce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    document.querySelectorAll('input, select, textarea').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    document.addEventListener(
      'blur',
      (e) => {
        if (!supportsUserInvalid && e.target.matches?.('input, select, textarea')) {
          const st = fallbackDirty.get(e.target) || { hasInteracted: false, hasBlurred: false };
          st.hasBlurred = true;
          fallbackDirty.set(e.target, st);
        }
        syncAria(e.target, true);
      },
      true
    );

    document.addEventListener('input', (e) => {
      if (!supportsUserInvalid && e.target.matches?.('input, select, textarea')) {
        const st = fallbackDirty.get(e.target) || { hasInteracted: false, hasBlurred: false };
        st.hasInteracted = true;
        fallbackDirty.set(e.target, st);
      }
      if (e.target.hasAttribute?.('aria-invalid')) syncAria(e.target, false);
    });

    document.addEventListener(
      'change',
      (e) => {
        if (!supportsUserInvalid && e.target.matches?.('input, select, textarea')) {
          const st = fallbackDirty.get(e.target) || { hasInteracted: false, hasBlurred: false };
          st.hasInteracted = true;
          st.hasBlurred = true;
          fallbackDirty.set(e.target, st);
        }
        syncAria(e.target, true);
      },
      true
    );

    document.addEventListener(
      'invalid',
      (e) => {
        if (!supportsUserInvalid) {
          fallbackDirty.set(e.target, { hasInteracted: true, hasBlurred: true });
        }
        announced.add(e.target);
        syncAria(e.target, false);
      },
      true
    );

    document.addEventListener(
      'reset',
      (e) => {
        setTimeout(() => {
          for (const ctrl of e.target.elements || []) {
            fallbackDirty.delete(ctrl);
            ctrl.classList.remove('user-invalid-fallback', 'user-valid-fallback');
            if (ctrl.matches?.('input, select, textarea')) {
              ctrl.setAttribute('aria-invalid', 'false');
              linkError(ctrl, false);
            }
          }
        });
      },
      true
    );
  }

  let toastSeq = 0;

  function repositionToasts() {
    const openToasts = [...dom['toast-stack'].querySelectorAll('.toast')].filter((el) => {
      try {
        return el.matches(':popover-open') || el.classList.contains(':popover-open');
      } catch {
        return el.classList.contains(':popover-open');
      }
    });
    let offset = 0;
    for (let i = openToasts.length - 1; i >= 0; i -= 1) {
      const t = openToasts[i];
      t.style.setProperty('--toast-offset', `${offset}px`);
      offset += t.offsetHeight + 10;
    }
  }

  function showToast(message, type = 'info') {
    if (document.querySelector('dialog[open]')) {
      state.pendingToasts.push({ message, type });
      return;
    }

    const previousFocus = document.activeElement;
    const toast = document.createElement('div');
    const toastId = `toast-item-${++toastSeq}`;
    toast.id = toastId;
    toast.className = `toast toast--${type}`;
    toast.setAttribute('popover', 'manual');

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'toast__close';
    closeBtn.setAttribute('popovertarget', toastId);
    closeBtn.setAttribute('popovertargetaction', 'hide');
    closeBtn.textContent = 'Cerrar';

    toast.append(textSpan, closeBtn);
    dom['toast-stack'].appendChild(toast);

    let dismissTimer = null;

    const dismiss = () => {
      clearTimeout(dismissTimer);
      if (toast.contains(document.activeElement)) {
        const remaining = [...dom['toast-stack'].querySelectorAll('.toast')].filter((n) => n !== toast);
        const nextBtn = remaining[0]?.querySelector('.toast__close');
        if (nextBtn) nextBtn.focus();
        else if (previousFocus && typeof previousFocus.focus === 'function' && document.contains(previousFocus)) {
          previousFocus.focus();
        }
      }
      try {
        if (typeof toast.hidePopover === 'function') toast.hidePopover();
      } catch {
        // Ignorar
      }
      toast.classList.remove(':popover-open');
      setTimeout(() => {
        toast.remove();
        repositionToasts();
      }, 240);
    };

    const scheduleDismiss = () => {
      clearTimeout(dismissTimer);
      dismissTimer = setTimeout(() => {
        if (!toast.contains(document.activeElement)) dismiss();
      }, 4500);
    };

    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      dismiss();
    });

    toast.addEventListener('focusin', () => clearTimeout(dismissTimer));
    toast.addEventListener('focusout', () => {
      if (!toast.contains(document.activeElement)) scheduleDismiss();
    });

    try {
      if (typeof toast.showPopover === 'function') toast.showPopover();
      else toast.classList.add(':popover-open');
    } catch {
      toast.classList.add(':popover-open');
    }

    repositionToasts();
    scheduleDismiss();

    if (typeof document.ariaNotify === 'function') {
      document.ariaNotify(message);
    } else {
      dom['sr-announcer'].textContent = message;
    }
  }

  /* ========================================================================
     NIEVE SUAVE (Respeta prefers-reduced-motion)
     ======================================================================== */
  function initSnowEffect() {
    const canvas = dom['snow-canvas'];
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motionQuery.matches) {
      state.snowEnabled = false;
      dom['btn-toggle-snow'].textContent = 'Activar nieve';
      return;
    }

    let width = 0;
    let height = 0;
    const flakes = Array.from({ length: 48 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.4 + Math.random() * 2.3,
      vy: 0.25 + Math.random() * 0.55,
      vx: (Math.random() - 0.5) * 0.28,
      alpha: 0.28 + Math.random() * 0.42,
      gold: idx % 5 === 0,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const tick = () => {
      if (!state.snowEnabled || state.whatsappMode) {
        ctx.clearRect(0, 0, width, height);
        state.snowAnimId = null;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.vy / Math.max(height, 1);
        f.x += f.vx / Math.max(width, 1);
        if (f.y > 1.02) {
          f.y = -0.02;
          f.x = Math.random();
        }
        if (f.x > 1.02) f.x = -0.02;
        if (f.x < -0.02) f.x = 1.02;

        ctx.beginPath();
        ctx.arc(f.x * width, f.y * height, f.r, 0, Math.PI * 2);
        ctx.fillStyle = f.gold
          ? `rgba(218, 175, 72, ${Math.min(f.alpha + 0.08, 0.72)})`
          : `rgba(255, 253, 249, ${f.alpha})`;
        ctx.fill();
      }
      state.snowAnimId = requestAnimationFrame(tick);
    };

    state.startSnow = () => {
      if (!state.snowAnimId && state.snowEnabled && !state.whatsappMode) {
        state.snowAnimId = requestAnimationFrame(tick);
      }
    };

    state.stopSnow = () => {
      if (state.snowAnimId) {
        cancelAnimationFrame(state.snowAnimId);
        state.snowAnimId = null;
      }
      ctx.clearRect(0, 0, width, height);
    };

    state.startSnow();
  }

  /* ========================================================================
     CUADRÍCULA DE 1,000 NÚMEROS
     ======================================================================== */
  function buildGridOnce() {
    const container = dom['grid-container'];
    container.textContent = '';
    state.tileMap.clear();
    state.centenaCards = [];

    const frag = document.createDocumentFragment();

    for (let c = 0; c < 10; c += 1) {
      const startStr = String(c * 100).padStart(3, '0');
      const endStr = String(c * 100 + 99).padStart(3, '0');

      const section = document.createElement('section');
      section.className = 'centena-block';
      section.dataset.centena = String(c);

      const header = document.createElement('div');
      header.className = 'centena-header';

      const title = document.createElement('h2');
      title.className = 'centena-title';
      title.textContent = `Bloque ${startStr} – ${endStr}`;

      const statsBadge = document.createElement('span');
      statsBadge.className = 'centena-stats';
      statsBadge.textContent = '100 libres';

      header.append(title, statsBadge);

      const grid = document.createElement('div');
      grid.className = 'centena-grid';

      for (let i = 0; i < 100; i += 1) {
        const numero = String(c * 100 + i).padStart(3, '0');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'num-tile';
        btn.dataset.numero = numero;
        btn.dataset.estado = 'libre';

        const code = document.createElement('span');
        code.className = 'num-tile__code';
        code.textContent = numero;

        const mark = document.createElement('span');
        mark.className = 'num-tile__mark';
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '●';

        const vendor = document.createElement('span');
        vendor.className = 'num-tile__vendor';

        btn.append(code, mark, vendor);
        grid.appendChild(btn);
        state.tileMap.set(numero, btn);
      }

      section.append(header, grid);
      frag.appendChild(section);
      state.centenaCards.push({ centena: String(c), section, statsBadge });
    }

    container.appendChild(frag);
  }

  function updateTileDOM(numero) {
    const row = state.numbers.get(numero);
    const tile = state.tileMap.get(numero);
    if (!row || !tile) return;

    tile.dataset.estado = row.estado;

    const mark = tile.querySelector('.num-tile__mark');
    const vendorSpan = tile.querySelector('.num-tile__vendor');

    if (row.estado === 'libre') mark.textContent = '●';
    else if (row.estado === 'apartado') mark.textContent = '★';
    else mark.textContent = '✓';

    const showDetails = canSeePrivateDetails(row);
    vendorSpan.textContent = showDetails ? shortenVendorLabel(row.vendedor) : '';

    const estadoLabel = row.estado === 'libre' ? 'Libre' : row.estado === 'apartado' ? 'Apartado' : 'Pagado';
    const parts = [`Número ${numero}`, estadoLabel];
    if (showDetails) {
      if (row.vendedor) parts.push(`Vendedor: ${row.vendedor}`);
      if (row.comprador_nombre) parts.push(`Comprador: ${row.comprador_nombre}`);
    }
    tile.setAttribute('aria-label', parts.join(', '));
    tile.title = parts.join(' · ');
  }

  function renderAllTiles() {
    for (const numero of ORDERED_KEYS) {
      if (!state.numbers.has(numero)) {
        state.numbers.set(numero, createEmptyRecord(numero));
      }
      updateTileDOM(numero);
    }
  }

  function applyFilters() {
    const query = state.filters.search.trim().toLowerCase();
    const stateFilter = state.filters.estado;
    const vendorFilter = state.filters.vendedor;
    const centenaFilter = state.filters.centena;

    const isWa = state.whatsappMode;
    const waBlock = state.whatsappBlockFilter;

    let visibleCount = 0;

    for (const card of state.centenaCards) {
      const centenaIdx = card.centena;
      let centenaVisibleCount = 0;
      let centenaFreeCount = 0;

      const centenaAllowed = isWa
        ? waBlock === 'all' || waBlock.startsWith('vendor:') || waBlock === centenaIdx
        : centenaFilter === 'all' || centenaFilter === centenaIdx;

      const base = Number(centenaIdx) * 100;
      for (let offset = 0; offset < 100; offset += 1) {
        const numero = ORDERED_KEYS[base + offset];
        const row = state.numbers.get(numero);
        const tile = state.tileMap.get(numero);
        if (!row || !tile) continue;

        if (row.estado === 'libre') centenaFreeCount += 1;

        let match = centenaAllowed;

        if (match && isWa) {
          if (waBlock.startsWith('vendor:')) {
            const targetVendor = waBlock.slice('vendor:'.length);
            match = canSeePrivateDetails(row) && row.vendedor === targetVendor;
          }
        } else if (match) {
          if (stateFilter !== 'todos' && row.estado !== stateFilter) match = false;
          if (match && state.actor.rol !== Logic.ROLES.PUBLIC && vendorFilter !== '__ALL__') {
            if (vendorFilter === '__UNASSIGNED__') match = !row.vendedor;
            else match = row.vendedor === vendorFilter;
          }
          if (match && query) {
            const searchable = canSeePrivateDetails(row)
              ? [row.numero, row.vendedor, row.comprador_nombre, row.comprador_cedula, row.comprador_telefono, row.referencia_pago]
              : [row.numero, row.estado];
            match = searchable.join(' ').toLowerCase().includes(query);
          }
        }

        tile.hidden = !match;
        if (match) {
          centenaVisibleCount += 1;
          visibleCount += 1;
        }
      }

      card.section.hidden = centenaVisibleCount === 0;
      card.statsBadge.textContent = isWa
        ? `${centenaFreeCount} disponibles`
        : `${centenaFreeCount} libres · ${centenaVisibleCount} visibles`;
    }

    dom['search-count'].textContent = `Mostrando ${visibleCount.toLocaleString('es-VE')} de 1,000`;
    dom['grid-empty'].hidden = visibleCount > 0;
  }

  /* ========================================================================
     ESTADÍSTICAS Y RESUMEN POR VENDEDOR
     ======================================================================== */
  function refreshStatsAndSellers() {
    const precio = state.config.precioTicket;
    const { libres, apartados, pagados, vendors } = Logic.computeVendorStats(
      state.numbers,
      ORDERED_KEYS,
      precio
    );

    const isPublic = state.actor.rol === Logic.ROLES.PUBLIC;
    const visibleVendors = state.actor.rol === Logic.ROLES.VENDEDOR
      ? vendors.filter((v) => v.nombre.toLowerCase() === state.actor.nombre.toLowerCase())
      : isPublic
        ? []
        : vendors;

    const recaudado = pagados * precio;
    const porCobrar = apartados * precio;
    const meta = 1000 * precio;
    const pctPagado = (pagados / 1000) * 100;
    const pctLibre = (libres / 1000) * 100;

    dom['stat-libres'].textContent = libres.toLocaleString('es-VE');
    dom['stat-libres-pct'].textContent = `${pctLibre.toFixed(1)} % del talonario`;

    dom['stat-apartados'].textContent = apartados.toLocaleString('es-VE');
    dom['stat-apartados-monto'].textContent = isPublic ? 'Reservados temporalmente' : `${formatMoney(porCobrar)} por cobrar`;

    dom['stat-pagados'].textContent = pagados.toLocaleString('es-VE');
    dom['stat-pagados-pct'].textContent = `${pctPagado.toFixed(1)} % vendido`;

    dom['stat-recaudado'].textContent = isPublic ? '—' : formatMoney(recaudado);
    dom['stat-meta'].textContent = `Meta total: ${formatMoney(meta)}`;
    dom['progress-fill'].style.width = `${Math.min(100, pctPagado)}%`;

    dom['wa-free-count'].textContent = libres.toLocaleString('es-VE');

    const currentVendorFilter = state.filters.vendedor;
    const currentWaFilter = state.whatsappBlockFilter;

    dom['vendedores-datalist'].textContent = '';
    dom['filter-vendedor'].textContent = '';
    dom['filter-vendedor'].append(
      new Option('Todas las administradoras', '__ALL__'),
      new Option('Sin administradora asignada', '__UNASSIGNED__')
    );

    dom['wa-block-filter'].querySelectorAll('option[data-vendor-opt="true"]').forEach((n) => n.remove());

    for (const v of visibleVendors) {
      const dlOpt = document.createElement('option');
      dlOpt.value = v.nombre;
      dom['vendedores-datalist'].appendChild(dlOpt);

      dom['filter-vendedor'].appendChild(new Option(`${v.nombre} (${v.numeros.length})`, v.nombre));

      const waOpt = new Option(`Lote · ${v.nombre} (${v.libres} disp.)`, `vendor:${v.nombre}`);
      waOpt.dataset.vendorOpt = 'true';
      dom['wa-block-filter'].appendChild(waOpt);
    }

    if ([...dom['filter-vendedor'].options].some((o) => o.value === currentVendorFilter)) {
      dom['filter-vendedor'].value = currentVendorFilter;
    } else {
      state.filters.vendedor = '__ALL__';
      dom['filter-vendedor'].value = '__ALL__';
    }

    if ([...dom['wa-block-filter'].options].some((o) => o.value === currentWaFilter)) {
      dom['wa-block-filter'].value = currentWaFilter;
    } else {
      state.whatsappBlockFilter = 'all';
      dom['wa-block-filter'].value = 'all';
    }

    renderLotesTable(precio);
    renderSellersTable(visibleVendors, precio);
    updateBlockPreview();
  }

  function renderLotesTable(precio) {
    const tbody = dom['lotes-tbody'];
    if (!tbody) return;
    tbody.textContent = '';

    const isAdmin = state.actor.rol === Logic.ROLES.ADMIN;
    const isSeller = state.actor.rol === Logic.ROLES.VENDEDOR;
    if (!isAdmin && !isSeller) return;

    const summary = Logic.computeLotStats(state.lotes, state.numbers, precio);
    const visibleLots = isAdmin
      ? summary.lotes
      : summary.lotes.filter(
          (l) => l.encargada_nombre && l.encargada_nombre.toLowerCase() === state.actor.nombre.toLowerCase()
        );

    const shownAssigned = isAdmin ? summary.asignados : visibleLots.length;
    const shownReported = visibleLots.filter((l) => l.estado_pago === 'reportado').length;
    const shownVerified = visibleLots.filter((l) => l.estado_pago === 'verificado').length;
    const shownLiquidated = visibleLots.reduce((acc, l) => (l.estado_pago === 'verificado' ? acc + l.metaLote : acc), 0);
    const denom = isAdmin ? 10 : Math.max(visibleLots.length, 1);

    dom['lotes-stat-asignados'].textContent = `${shownAssigned} / ${isAdmin ? 10 : denom}`;
    dom['lotes-stat-reportados'].textContent = `${shownReported} / ${denom}`;
    dom['lotes-stat-verificados'].textContent = `${shownVerified} / ${denom}`;
    dom['lotes-stat-liquidado'].textContent = `${formatMoney(shownLiquidated)} / ${formatMoney((isAdmin ? 10 : denom) * 100 * precio)}`;

    if (visibleLots.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.textContent = 'Todavía no tienes un lote de 100 números asignado por la Organizadora Principal.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    const labelByState = {
      pendiente: 'Pendiente',
      reportado: '★ Reportado',
      verificado: '✓ Verificado',
    };

    for (const lot of visibleLots) {
      const tr = document.createElement('tr');

      const th = document.createElement('th');
      th.scope = 'row';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = `Lote ${lot.lote + 1}`;
      const rangeSpan = document.createElement('span');
      rangeSpan.className = 'seller-sub';
      rangeSpan.textContent = lot.rango;
      th.append(titleSpan, rangeSpan);

      const tdEnc = document.createElement('td');
      const encName = document.createElement('span');
      encName.textContent = lot.encargada_nombre || 'Sin asignar';
      tdEnc.appendChild(encName);
      if (lot.encargada_telefono) {
        const encTel = document.createElement('span');
        encTel.className = 'seller-sub';
        encTel.textContent = lot.encargada_telefono;
        tdEnc.appendChild(encTel);
      }

      const tdBol = document.createElement('td');
      tdBol.textContent = `${lot.pagados}/100 pag. · ${lot.apartados} apt. · ${lot.libres} lib.`;

      const tdRec = document.createElement('td');
      tdRec.className = 'money-deliver';
      tdRec.textContent = `${formatMoney(lot.recaudado)} / ${formatMoney(lot.metaLote)}`;

      const tdPago = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `lote-badge lote-badge--${lot.estado_pago}`;
      badge.textContent = labelByState[lot.estado_pago] || 'Pendiente';
      tdPago.appendChild(badge);
      if (lot.referencia_pago_movil) {
        const refSub = document.createElement('span');
        refSub.className = 'seller-sub';
        refSub.textContent = lot.monto_reportado
          ? `${lot.referencia_pago_movil} · ${lot.monto_reportado}`
          : lot.referencia_pago_movil;
        tdPago.appendChild(refSub);
      }

      const tdAcc = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'seller-actions';

      const btnVerGrid = document.createElement('button');
      btnVerGrid.type = 'button';
      btnVerGrid.className = 'btn btn-soft btn-sm';
      btnVerGrid.textContent = 'Ver tablero';
      btnVerGrid.addEventListener('click', () => {
        state.filters.centena = String(lot.lote);
        state.filters.vendedor = '__ALL__';
        state.filters.estado = 'todos';
        state.filters.search = '';
        dom['search-input'].value = '';
        dom['btn-clear-search'].hidden = true;
        dom['filter-vendedor'].value = '__ALL__';
        syncFilterPills();
        switchTab('grid');
        applyFilters();
        dom['grid-container'].scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      actions.appendChild(btnVerGrid);

      if (isAdmin) {
        const btnAsig = document.createElement('button');
        btnAsig.type = 'button';
        btnAsig.className = 'btn btn-outline-dark btn-sm';
        btnAsig.textContent = lot.encargada_nombre ? 'Reasignar' : 'Asignar';
        btnAsig.addEventListener('click', () => openLoteAsignarModal(lot));

        const btnPago = document.createElement('button');
        btnPago.type = 'button';
        btnPago.className = 'btn btn-pine btn-sm';
        btnPago.textContent =
          lot.estado_pago === 'verificado'
            ? 'Ver pago'
            : lot.estado_pago === 'reportado'
              ? 'Verificar ✓'
              : 'Registrar pago';
        btnPago.addEventListener('click', () => openLotePagoModal(lot));

        actions.append(btnAsig, btnPago);
      } else if (Logic.canReportLotPayment(lot, state.actor).allowed) {
        const btnRep = document.createElement('button');
        btnRep.type = 'button';
        btnRep.className = 'btn btn-pine btn-sm';
        btnRep.textContent = lot.estado_pago === 'reportado' ? 'Editar reporte' : 'Reportar Pago Móvil';
        btnRep.addEventListener('click', () => openLotePagoModal(lot));
        actions.appendChild(btnRep);
      }

      tdAcc.appendChild(actions);
      tr.append(th, tdEnc, tdBol, tdRec, tdPago, tdAcc);
      tbody.appendChild(tr);
    }
  }

  function renderSellersTable(vendors, precio) {
    const tbody = dom['sellers-tbody'];
    const tfoot = dom['sellers-tfoot'];
    tbody.textContent = '';
    tfoot.textContent = '';

    if (vendors.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 8;
      td.textContent = state.actor.rol === Logic.ROLES.VENDEDOR
        ? 'Todavía no tienes números asignados o vendidos con tu nombre.'
        : 'Todavía no hay números asignados a vendedores.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    let sumAsignados = 0;
    let sumLibres = 0;
    let sumApartados = 0;
    let sumPagados = 0;

    for (const v of vendors) {
      sumAsignados += v.numeros.length;
      sumLibres += v.libres;
      sumApartados += v.apartados;
      sumPagados += v.pagados;

      const tr = document.createElement('tr');

      const th = document.createElement('th');
      th.scope = 'row';
      const nameNode = document.createElement('span');
      nameNode.textContent = v.nombre;
      const subNode = document.createElement('span');
      subNode.className = 'seller-sub';
      const rangos = Logic.formatCompactRanges(v.numeros);
      subNode.textContent = v.telefono ? `${rangos} · ${v.telefono}` : rangos;
      th.append(nameNode, subNode);

      const tdAsig = document.createElement('td');
      tdAsig.textContent = String(v.numeros.length);

      const tdLib = document.createElement('td');
      tdLib.textContent = String(v.libres);

      const tdApt = document.createElement('td');
      tdApt.textContent = String(v.apartados);

      const tdPag = document.createElement('td');
      tdPag.textContent = String(v.pagados);

      const tdPorCobrar = document.createElement('td');
      tdPorCobrar.textContent = formatMoney(v.porCobrar);

      const tdEntregar = document.createElement('td');
      tdEntregar.className = 'money-deliver';
      tdEntregar.textContent = formatMoney(v.totalEntregar);

      const tdAcc = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'seller-actions';

      const btnView = document.createElement('button');
      btnView.type = 'button';
      btnView.className = 'btn btn-soft btn-sm';
      btnView.textContent = 'Ver números';
      btnView.addEventListener('click', () => {
        state.filters.vendedor = v.nombre;
        state.filters.estado = 'todos';
        state.filters.centena = 'all';
        state.filters.search = '';
        dom['search-input'].value = '';
        dom['btn-clear-search'].hidden = true;
        dom['filter-vendedor'].value = v.nombre;
        syncFilterPills();
        switchTab('grid');
        applyFilters();
        dom['grid-container'].scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      const btnReport = document.createElement('button');
      btnReport.type = 'button';
      btnReport.className = 'btn btn-pine btn-sm';
      btnReport.textContent = 'Copiar reporte';
      btnReport.addEventListener('click', () => {
        const reporte = [
          `🎄 *${state.config.titulo}*`,
          `👤 *Vendedor:* ${v.nombre}`,
          `🎟️ *Bloque:* ${Logic.formatCompactRanges(v.numeros)} (${v.numeros.length} números)`,
          `● Libres: ${v.libres}`,
          `★ Apartados: ${v.apartados} (${formatMoney(v.apartados * precio)} por cobrar)`,
          `✓ Pagados: ${v.pagados}`,
          `💰 *Total a entregar:* ${formatMoney(v.pagados * precio)}`,
        ].join('\n');
        copyText(reporte).then(() => showToast(`Reporte de ${v.nombre} copiado para WhatsApp.`, 'success'));
      });

      actions.append(btnView, btnReport);
      tdAcc.appendChild(actions);

      tr.append(th, tdAsig, tdLib, tdApt, tdPag, tdPorCobrar, tdEntregar, tdAcc);
      tbody.appendChild(tr);
    }

    const totalRow = document.createElement('tr');
    const tTh = document.createElement('th');
    tTh.scope = 'row';
    tTh.textContent = `Total (${vendors.length} ${vendors.length === 1 ? 'vendedor' : 'vendedores'})`;

    const makeTotalTd = (val) => {
      const td = document.createElement('td');
      td.textContent = val;
      return td;
    };

    totalRow.append(
      tTh,
      makeTotalTd(String(sumAsignados)),
      makeTotalTd(String(sumLibres)),
      makeTotalTd(String(sumApartados)),
      makeTotalTd(String(sumPagados)),
      makeTotalTd(formatMoney(sumApartados * precio)),
      makeTotalTd(formatMoney(sumPagados * precio)),
      makeTotalTd('—')
    );
    tfoot.appendChild(totalRow);
  }

  /* ========================================================================
     LOGS Y AUDITORÍA + INVITACIONES + CSV SEGURO
     ======================================================================== */
  function getFilteredLogs() {
    if (!Logic.canViewLogs(state.actor)) return [];
    const q = state.logFilters.search.trim().toLowerCase();
    const act = state.logFilters.accion;

    return state.logs.filter((log) => {
      if (act !== '__ALL__' && log.accion !== act) return false;
      if (q) {
        const text = [
          log.numero,
          log.accion,
          log.estado_anterior,
          log.estado_nuevo,
          log.vendedor_anterior,
          log.vendedor_nuevo,
          log.actor_nombre,
          log.detalle?.comprador,
          log.detalle?.referencia,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }

  function formatLogChange(log) {
    if (log.accion === 'ASIGNACION_VENDEDOR') {
      return `${log.vendedor_anterior || 'Sin asignar'} → ${log.vendedor_nuevo || 'Sin asignar'}`;
    }
    return `${log.estado_anterior || '—'} → ${log.estado_nuevo || '—'}`;
  }

  function formatLogDetail(log) {
    const parts = [];
    if (log.vendedor_nuevo) parts.push(`Encargada: ${log.vendedor_nuevo}`);
    if (log.detalle?.rango) parts.push(`Rango: ${log.detalle.rango}`);
    if (log.detalle?.comprador) parts.push(`Comprador: ${log.detalle.comprador}`);
    if (log.detalle?.cedula_mask) parts.push(`Cédula: ${log.detalle.cedula_mask}`);
    if (log.detalle?.telefono_mask) parts.push(`Tel: ${log.detalle.telefono_mask}`);
    if (log.detalle?.monto) parts.push(`Monto: ${log.detalle.monto}`);
    if (log.detalle?.referencia) parts.push(`Ref: ${log.detalle.referencia}`);
    return parts.length ? parts.join(' · ') : '—';
  }

  function renderLogsTable() {
    const tbody = dom['logs-tbody'];
    if (!tbody) return;
    tbody.textContent = '';

    const items = getFilteredLogs();
    dom['logs-count'].textContent = `${items.length} ${items.length === 1 ? 'evento' : 'eventos'}`;

    if (items.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.textContent = 'No hay movimientos registrados con los filtros actuales.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    for (const log of items.slice(0, 200)) {
      const tr = document.createElement('tr');

      const thDate = document.createElement('th');
      thDate.scope = 'row';
      thDate.textContent = formatDateTime(log.created_at);

      const tdNum = document.createElement('td');
      tdNum.textContent = log.numero;

      const tdAct = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `log-badge log-badge--${log.accion}`;
      badge.textContent = log.accion;
      tdAct.appendChild(badge);

      const tdChange = document.createElement('td');
      tdChange.textContent = formatLogChange(log);

      const tdActor = document.createElement('td');
      tdActor.textContent = `${log.actor_nombre} (${log.actor_rol})`;

      const tdDetail = document.createElement('td');
      tdDetail.textContent = formatLogDetail(log);

      tr.append(thDate, tdNum, tdAct, tdChange, tdActor, tdDetail);
      tbody.appendChild(tr);
    }
  }

  function exportLogsCsv() {
    if (!Logic.canViewLogs(state.actor)) {
      showToast('No tienes permisos para exportar logs.', 'warning');
      return;
    }
    const items = getFilteredLogs();
    if (!items.length) {
      showToast('No hay eventos para exportar.', 'warning');
      return;
    }

    const header = ['Fecha', 'Numero', 'Accion', 'Cambio', 'Actor', 'Rol', 'Detalle'].join(',');
    const lines = items.map((log) =>
      [
        Logic.sanitizeCsvCell(formatDateTime(log.created_at)),
        Logic.sanitizeCsvCell(log.numero),
        Logic.sanitizeCsvCell(log.accion),
        Logic.sanitizeCsvCell(formatLogChange(log)),
        Logic.sanitizeCsvCell(log.actor_nombre),
        Logic.sanitizeCsvCell(log.actor_rol),
        Logic.sanitizeCsvCell(formatLogDetail(log)),
      ].join(',')
    );

    const csv = `\uFEFF${header}\n${lines.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rifa-logs-auditoria.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exportados ${items.length} logs en CSV seguro.`, 'success');
  }

  function exportRifaXlsx() {
    if (!state.serviceOk && state.numbers.size === 0) {
      showToast('Espera un momento a que carguen los datos del talonario.', 'warning');
      return;
    }

    const precio = Number(state.config.precioTicket) || 5;
    const moneda = state.config.moneda || '$';
    const isStaff = state.actor.rol === Logic.ROLES.ADMIN || state.actor.rol === Logic.ROLES.VENDEDOR;
    const isAdmin = state.actor.rol === Logic.ROLES.ADMIN;

    // Hoja 1: Talonario completo 000–999
    const numHeaders = isStaff
      ? [
          'Número',
          'Lote',
          'Estado',
          `Valor (${moneda})`,
          'Administradora',
          'Tel. Administradora',
          'Comprador',
          'Cédula',
          'Tel. Comprador',
          'Referencia / Cobro',
          'Token Ticket',
          'Actualizado',
        ]
      : ['Número', 'Lote', 'Estado', `Valor (${moneda})`];

    const numRows = [numHeaders];
    const numRowStyles = [1];

    for (const num of ORDERED_KEYS) {
      const row = state.numbers.get(num) || createEmptyRecord(num);
      const loteLabel = `Lote ${Math.floor(Number(num) / 100) + 1}`;
      const estilo = row.estado === 'pagado' ? 2 : row.estado === 'apartado' ? 3 : 0;
      numRowStyles.push(estilo);

      if (!isStaff) {
        numRows.push([num, loteLabel, row.estado, precio]);
      } else {
        const visible = canSeePrivateDetails(row);
        numRows.push([
          num,
          loteLabel,
          row.estado,
          precio,
          visible ? row.vendedor || '' : row.vendedor ? '(Otro lote)' : '',
          visible ? row.vendedor_telefono || '' : '',
          visible ? row.comprador_nombre || '' : '',
          visible ? row.comprador_cedula || '' : '',
          visible ? row.comprador_telefono || '' : '',
          visible ? row.referencia_pago || '' : '',
          visible ? row.ticket_token || '' : '',
          visible && row.updated_at ? formatDateTime(row.updated_at) : '',
        ]);
      }
    }

    const sheets = [
      {
        name: 'Talonario 000-999',
        rows: numRows,
        rowStyles: numRowStyles,
      },
    ];

    if (isStaff) {
      // Hoja 2: Control de 10 Lotes y 1 Pago Móvil
      const lotSummary = Logic.computeLotStats(state.lotes, state.numbers, precio);
      const visibleLots = isAdmin
        ? lotSummary.lotes
        : lotSummary.lotes.filter(
            (l) => l.encargada_nombre && l.encargada_nombre.toLowerCase() === state.actor.nombre.toLowerCase()
          );

      const lotRows = [
        [
          'Lote',
          'Rango',
          'Administradora',
          'Teléfono',
          'Asignados',
          'Libres',
          'Apartados',
          'Pagados',
          `Por Cobrar (${moneda})`,
          `Recaudado (${moneda})`,
          `Meta Lote (${moneda})`,
          'Estado Pago Móvil',
          'Referencia Pago Móvil',
          'Monto Reportado',
          'Verificado Por',
          'Notas',
        ],
      ];
      const lotStyles = [1];

      for (const lot of visibleLots) {
        lotStyles.push(lot.estado_pago === 'verificado' ? 2 : lot.estado_pago === 'reportado' ? 3 : 0);
        lotRows.push([
          `Lote ${lot.lote + 1}`,
          lot.rango,
          lot.encargada_nombre || 'Sin asignar',
          lot.encargada_telefono || '',
          100,
          lot.libres,
          lot.apartados,
          lot.pagados,
          lot.apartados * precio,
          lot.recaudado,
          lot.metaLote,
          lot.estado_pago,
          lot.referencia_pago_movil || '',
          lot.monto_reportado || '',
          lot.verificado_por || '',
          lot.notas || '',
        ]);
      }

      sheets.push({
        name: '10 Lotes Pago Movil',
        rows: lotRows,
        rowStyles: lotStyles,
      });

      // Hoja 3: Rendición por Administradora / Vendedor
      const vendorStats = Logic.computeVendorStats(state.numbers, ORDERED_KEYS, precio);
      const visibleVendors = isAdmin
        ? vendorStats.vendors
        : vendorStats.vendors.filter((v) => v.nombre.toLowerCase() === state.actor.nombre.toLowerCase());

      const vendorRows = [
        [
          'Administradora',
          'Teléfono',
          'Rangos',
          'Asignados',
          'Libres',
          'Apartados',
          'Pagados',
          `Por Cobrar (${moneda})`,
          `Total a Entregar (${moneda})`,
        ],
      ];
      for (const v of visibleVendors) {
        vendorRows.push([
          v.nombre,
          v.telefono || '',
          Logic.formatCompactRanges(v.numeros),
          v.numeros.length,
          v.libres,
          v.apartados,
          v.pagados,
          v.porCobrar,
          v.totalEntregar,
        ]);
      }

      sheets.push({
        name: 'Rendicion Administradoras',
        rows: vendorRows,
      });

      // Hoja 4: Logs de Auditoría
      const logItems = getFilteredLogs();
      const logRows = [
        [
          'Fecha',
          'Núm. / Lote',
          'Acción',
          'Estado Ant.',
          'Estado Nuevo',
          'Encargada Ant.',
          'Encargada Nueva',
          'Actor',
          'Rol',
          'Comprador',
          'Cédula',
          'Teléfono',
          'Referencia',
        ],
      ];
      for (const log of logItems) {
        const d = log.detalle || {};
        logRows.push([
          formatDateTime(log.created_at),
          log.numero || '',
          log.accion || '',
          log.estado_anterior || '',
          log.estado_nuevo || '',
          log.vendedor_anterior || '',
          log.vendedor_nuevo || '',
          log.actor_nombre || '',
          log.actor_rol || '',
          d.comprador || '',
          d.cedula_mask || '',
          d.telefono_mask || '',
          d.referencia || '',
        ]);
      }

      sheets.push({
        name: 'Logs Auditoria',
        rows: logRows,
      });
    }

    const bytes = Logic.buildXlsxBytes(sheets);
    const blob = new Blob([bytes], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = isStaff ? `rifa-navidena-completa-${stamp}.xlsx` : `rifa-navidena-disponibles-${stamp}.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(
      `Archivo Excel (.xlsx) descargado con ${sheets.length} ${sheets.length === 1 ? 'hoja' : 'hojas'}.`,
      'success'
    );
  }

  function renderInvitesList() {
    const list = dom['invites-list'];
    if (!list) return;
    list.textContent = '';

    if (state.actor.rol !== Logic.ROLES.ADMIN) return;

    let activas = 0;
    let pendientes = 0;
    let suspendidas = 0;

    for (const inv of state.invites) {
      if (inv.tipo === 'invitacion') pendientes += 1;
      else if (inv.activo === false) suspendidas += 1;
      else activas += 1;
    }

    if (dom['domain-stat-activas']) dom['domain-stat-activas'].textContent = String(activas);
    if (dom['domain-stat-pendientes']) dom['domain-stat-pendientes'].textContent = String(pendientes);
    if (dom['domain-stat-suspendidas']) dom['domain-stat-suspendidas'].textContent = String(suspendidas);

    if (!state.invites.length) {
      const li = document.createElement('li');
      li.className = 'invite-item';
      li.textContent = 'Sin cuentas ni invitaciones registradas en este dominio.';
      list.appendChild(li);
      return;
    }

    for (const inv of state.invites) {
      const li = document.createElement('li');
      li.className = 'invite-item';

      const meta = document.createElement('div');
      meta.className = 'invite-item__meta';

      const mainRow = document.createElement('div');
      mainRow.className = 'invite-item__main';

      const strong = document.createElement('strong');
      strong.textContent = inv.nombre;
      const emailSpan = document.createElement('span');
      emailSpan.className = 'invite-item__email';
      emailSpan.textContent = inv.email;
      mainRow.append(strong, emailSpan);

      const badgesRow = document.createElement('div');
      badgesRow.className = 'invite-item__badges';

      const providerBadge = document.createElement('span');
      if (inv.tipo === 'invitacion') {
        providerBadge.className = 'provider-badge provider-badge--email';
        providerBadge.textContent = 'Pre-autorizada';
      } else if (inv.auth_provider === 'google') {
        providerBadge.className = 'provider-badge provider-badge--google';
        providerBadge.textContent = 'Google';
      } else {
        providerBadge.className = 'provider-badge provider-badge--email';
        providerBadge.textContent = 'Correo';
      }

      const roleSpan = document.createElement('span');
      if (inv.rol === Logic.ROLES.ADMIN) {
        roleSpan.className = 'log-badge log-badge--ASIGNACION_VENDEDOR';
        roleSpan.textContent = 'Admin Principal';
      } else if (inv.rol === Logic.ROLES.CLIENTE) {
        roleSpan.className = 'provider-badge role-badge--cliente';
        roleSpan.textContent = 'Cliente (Sin clave)';
      } else {
        roleSpan.className = 'log-badge log-badge--ASIGNACION_VENDEDOR';
        roleSpan.textContent = 'Equipo / Vendedor';
      }

      badgesRow.append(providerBadge, roleSpan);

      const assignedLots = [];
      const invNameLow = String(inv.nombre || '').trim().toLowerCase();
      if (invNameLow) {
        for (const lot of state.lotes.values()) {
          if (lot?.encargada_nombre && String(lot.encargada_nombre).trim().toLowerCase() === invNameLow) {
            assignedLots.push(`Lote ${lot.lote + 1}`);
          }
        }
      }
      if (assignedLots.length) {
        const lotBadge = document.createElement('span');
        lotBadge.className = 'log-badge log-badge--CAMBIO_ESTADO';
        lotBadge.textContent = assignedLots.join(', ');
        badgesRow.appendChild(lotBadge);
      }

      const statusBadge = document.createElement('span');
      if (inv.tipo === 'invitacion') {
        statusBadge.className = 'status-badge--pending';
        statusBadge.textContent = 'Invitación pendiente';
      } else if (inv.activo === false) {
        statusBadge.className = 'status-badge--inactive';
        statusBadge.textContent = 'Desactivada';
      } else {
        statusBadge.className = 'status-badge--active';
        statusBadge.textContent = 'Activa';
      }
      badgesRow.appendChild(statusBadge);

      meta.append(mainRow, badgesRow);

      if (inv.tipo === 'usuario') {
        const sub = document.createElement('span');
        sub.className = 'invite-item__sub';
        sub.textContent = inv.last_login_at
          ? `Último acceso: ${formatDateTime(inv.last_login_at)}`
          : 'Sin ingreso registrado aún';
        meta.appendChild(sub);
      }

      li.appendChild(meta);

      const actions = document.createElement('div');
      actions.className = 'invite-item__actions';

      if (inv.tipo === 'invitacion') {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-danger-outline btn-sm';
        delBtn.textContent = 'Revocar';
        delBtn.addEventListener('click', () => revokeInvite(inv.email));
        actions.appendChild(delBtn);
      } else if (inv.user_id && inv.user_id !== state.actor.user_id) {
        if (inv.rol === Logic.ROLES.CLIENTE || inv.rol === Logic.ROLES.VENDEDOR) {
          const nextRol = inv.rol === Logic.ROLES.CLIENTE ? Logic.ROLES.VENDEDOR : Logic.ROLES.CLIENTE;
          const rolBtn = document.createElement('button');
          rolBtn.type = 'button';
          rolBtn.className = nextRol === Logic.ROLES.VENDEDOR ? 'btn btn-soft btn-sm' : 'btn btn-outline-dark btn-sm';
          rolBtn.textContent = nextRol === Logic.ROLES.VENDEDOR ? 'Hacer Vendedor' : 'Pasar a Cliente';
          rolBtn.addEventListener('click', () => updateDomainUser(inv.user_id, inv.nombre, { rol: nextRol }, rolBtn));
          actions.appendChild(rolBtn);
        }

        const isCurrentlyActive = inv.activo !== false;
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = isCurrentlyActive ? 'btn btn-danger-outline btn-sm' : 'btn btn-pine btn-sm';
        toggleBtn.textContent = isCurrentlyActive ? 'Desactivar' : 'Reactivar';
        toggleBtn.addEventListener('click', () => updateDomainUser(inv.user_id, inv.nombre, { activo: !isCurrentlyActive }, toggleBtn));
        actions.appendChild(toggleBtn);
      } else if (inv.user_id === state.actor.user_id) {
        const selfNote = document.createElement('span');
        selfNote.className = 'invite-item__sub';
        selfNote.textContent = 'Tu cuenta actual';
        actions.appendChild(selfNote);
      }

      if (actions.childNodes.length) {
        li.appendChild(actions);
      }

      list.appendChild(li);
    }
  }

  async function updateDomainUser(userId, nombre, patchBody, btn) {
    if (!Logic.canAssignBlocks(state.actor)) return;
    if (btn) btn.disabled = true;
    try {
      const res = await apiFetch(`/api/usuarios/${encodeURIComponent(userId)}`, {
        method: 'PATCH',
        body: patchBody,
      });
      if (!res.ok) {
        showToast(res.data?.error || 'No se pudo actualizar la cuenta.', 'error');
        return;
      }
      await syncBootstrap();
      if (typeof patchBody.rol === 'string') {
        showToast(
          patchBody.rol === Logic.ROLES.VENDEDOR
            ? `${nombre} ahora forma parte del Equipo / Vendedor.`
            : `${nombre} pasó a rol Cliente.`,
          'success'
        );
      } else {
        showToast(
          patchBody.activo ? `Acceso reactivado para ${nombre}.` : `Cuenta de ${nombre} desactivada.`,
          patchBody.activo ? 'success' : 'info'
        );
      }
    } catch {
      showToast('Error de red al actualizar la cuenta.', 'error');
    } finally {
      if (btn && document.contains(btn)) btn.disabled = false;
    }
  }

  async function submitInviteForm(e) {
    e.preventDefault();
    if (!Logic.canAssignBlocks(state.actor)) {
      showToast('Solo el Administrador puede autorizar cuentas.', 'warning');
      return;
    }
    if (!dom['form-invitar'].reportValidity()) return;

    const email = dom['invite-email'].value.trim().toLowerCase();
    const nombre = dom['invite-nombre'].value.trim();
    const rol = dom['invite-rol'].value === 'admin' ? 'admin' : 'vendedor';

    dom['btn-submit-invite'].disabled = true;
    try {
      const res = await apiFetch('/api/invitaciones', {
        method: 'POST',
        body: { email, nombre, rol },
      });
      if (!res.ok) {
        showToast(res.data?.error || 'No se pudo autorizar el correo.', 'error');
        return;
      }
      dom['form-invitar'].reset();
      await syncBootstrap();
      showToast(`Invitación guardada para ${email} (${rol}).`, 'success');
    } catch {
      showToast('Error de red al guardar invitación.', 'error');
    } finally {
      dom['btn-submit-invite'].disabled = false;
    }
  }

  async function revokeInvite(email) {
    try {
      const res = await apiFetch('/api/invitaciones', {
        method: 'DELETE',
        body: { email },
      });
      if (!res.ok) {
        showToast(res.data?.error || 'No se pudo revocar la invitación.', 'error');
        return;
      }
      await syncBootstrap();
      showToast(`Invitación revocada para ${email}.`, 'info');
    } catch {
      showToast('Error de red al revocar invitación.', 'error');
    }
  }

  /* ========================================================================
     CARGA Y SINCRONIZACIÓN BFF (/api/bootstrap)
     ======================================================================== */
  async function syncBootstrap({ quiet = false } = {}) {
    if (!quiet) {
      setConnectionStatus('connecting', 'Conectando con servidor seguro…');
    }

    try {
      const res = await apiFetch('/api/bootstrap');
      if (!res.ok) {
        state.serviceOk = false;
        state.googleEnabled = false;
        state.teamKey = '';
        state.actor = { rol: Logic.ROLES.PUBLIC, nombre: 'Público', email: null, user_id: null };
        state.lotes.clear();
        state.logs = [];
        state.invites = [];
        dom['service-banner-msg'].textContent = res.data?.error || 'El servicio no está disponible en este momento.';
        dom['service-banner'].hidden = false;
        setConnectionStatus('error', 'Servicio pendiente de inicialización');
        state.numbers.clear();
        renderAllTiles();
        applyRoleUI();
        return;
      }

      state.serviceOk = true;
      state.googleEnabled = Boolean(res.data.googleEnabled);
      state.teamKey = typeof res.data.teamKey === 'string' ? res.data.teamKey : '';
      dom['service-banner'].hidden = true;
      state.actor = res.data.actor || { rol: Logic.ROLES.PUBLIC, nombre: 'Público', email: null, user_id: null };
      state.hayAdmin = Boolean(res.data.hayAdmin);
      state.logs = Array.isArray(res.data.logs) ? res.data.logs : [];
      state.invites = Array.isArray(res.data.invites) ? res.data.invites : [];

      state.lotes.clear();
      for (const lot of res.data.lotes || []) {
        const idx = Number(lot?.lote);
        if (Number.isInteger(idx) && idx >= 0 && idx <= 9) {
          state.lotes.set(idx, lot);
        }
      }

      state.numbers.clear();
      for (const key of ORDERED_KEYS) {
        state.numbers.set(key, createEmptyRecord(key));
      }
      for (const row of res.data.numbers || []) {
        const norm = normalizeRecord(row);
        if (state.numbers.has(norm.numero)) {
          state.numbers.set(norm.numero, norm);
        }
      }

      setConnectionStatus('live', 'En vivo · BFF Seguro');
      applyRoleUI();
    } catch {
      state.serviceOk = false;
      state.googleEnabled = false;
      state.teamKey = '';
      state.actor = { rol: Logic.ROLES.PUBLIC, nombre: 'Público', email: null, user_id: null };
      state.lotes.clear();
      dom['service-banner-msg'].textContent = 'No se pudo contactar al servidor seguro.';
      dom['service-banner'].hidden = false;
      setConnectionStatus('error', 'Sin conexión');
      renderAllTiles();
      applyRoleUI();
    }
  }

  /* ========================================================================
     MODAL AUTH (/api/auth/*)
     ======================================================================== */
  function openAuthModal() {
    if (IS_STATIC_SHOWCASE) {
      window.location.href = `${REMOTE_PORTAL_ORIGIN}/?open_auth=1`;
      return;
    }

    dom['auth-error-box'].hidden = true;
    dom['auth-error-box'].textContent = '';

    const isSignedIn = state.actor.rol !== Logic.ROLES.PUBLIC;
    dom['auth-session-box'].hidden = !isSignedIn;
    if (dom['auth-google-box']) {
      dom['auth-google-box'].hidden = isSignedIn;
    }
    dom['form-auth'].hidden = isSignedIn;

    if (isSignedIn) {
      dom['auth-session-summary'].textContent = `Sesión activa: ${state.actor.nombre} (${state.actor.email}) · Rol ${state.actor.rol.toUpperCase()}`;
      if (dom['form-redeem-team-key']) {
        const isCliente = state.actor.rol === Logic.ROLES.CLIENTE;
        dom['form-redeem-team-key'].hidden = !isCliente;
        if (dom['auth-redeem-error']) dom['auth-redeem-error'].hidden = true;
        if (dom['auth-redeem-key-input']) dom['auth-redeem-key-input'].value = '';
      }
    } else if (dom['btn-google-login'] && dom['auth-google-hint']) {
      if (state.googleEnabled) {
        dom['btn-google-login'].classList.remove('is-disabled');
        dom['btn-google-login'].removeAttribute('aria-disabled');
        dom['btn-google-login'].href = '/api/auth/google';
        dom['auth-google-hint'].textContent = 'Inicia sesión libremente con tu cuenta de Google en 1 clic.';
      } else {
        dom['btn-google-login'].classList.add('is-disabled');
        dom['btn-google-login'].setAttribute('aria-disabled', 'true');
        dom['btn-google-login'].href = '#google-pendiente';
        dom['auth-google-hint'].textContent =
          'Google OAuth pendiente de activar en la configuración del servidor. Usa correo y contraseña o configura Google Cloud.';
      }
    }

    syncAuthModeFields();
    dom['modal-auth'].showModal();
  }

  function syncAuthModeFields() {
    const isSignup = dom['auth-mode-signup'].checked;
    dom['auth-signup-fields'].hidden = !isSignup;
    dom['auth-nombre'].required = isSignup;
    dom['btn-submit-auth'].textContent = isSignup
      ? state.hayAdmin
        ? 'Crear mi cuenta'
        : 'Crear Admin Principal'
      : 'Entrar';
  }

  async function submitAuthForm(e) {
    e.preventDefault();
    syncAuthModeFields();
    if (!dom['form-auth'].reportValidity()) return;

    const email = dom['auth-email'].value.trim().toLowerCase();
    const password = dom['auth-password'].value;
    const isSignup = dom['auth-mode-signup'].checked;

    dom['btn-submit-auth'].disabled = true;
    dom['auth-error-box'].hidden = true;

    try {
      const endpoint = isSignup ? '/api/auth/signup' : '/api/auth/login';
      const body = isSignup
        ? { email, password, nombre: dom['auth-nombre'].value.trim(), telefono: dom['auth-tel'].value.trim() }
        : { email, password };

      const res = await apiFetch(endpoint, { method: 'POST', body });
      if (!res.ok) {
        dom['auth-error-box'].textContent = res.data?.error || 'No se pudo autenticar.';
        dom['auth-error-box'].hidden = false;
        return;
      }

      if (res.data?.pendingEmailConfirm) {
        dom['auth-error-box'].textContent = res.data.message;
        dom['auth-error-box'].hidden = false;
        return;
      }

      dom['form-auth'].reset();
      dom['modal-auth'].close('authenticated');
      await syncBootstrap();
      showToast(`Sesión iniciada como ${state.actor.nombre} (${state.actor.rol}).`, 'success');
    } catch {
      dom['auth-error-box'].textContent = 'Error de conexión al autenticar.';
      dom['auth-error-box'].hidden = false;
    } finally {
      dom['btn-submit-auth'].disabled = false;
    }
  }

  /* ========================================================================
     MODAL FICHA DE NÚMERO (PATCH /api/numeros/:numero)
     ======================================================================== */
  function openNumberModal(numero) {
    if (!state.serviceOk) {
      showToast('La base de datos aún no está lista. Reintenta cuando el administrador la inicialice.', 'warning');
      return;
    }

    const row = state.numbers.get(numero);
    if (!row) return;

    const isCliente = state.actor.rol === Logic.ROLES.CLIENTE;
    const isClienteLibre = isCliente && row.estado === 'libre';
    const perm = Logic.canEditNumber(row, state.actor);

    if (!perm.allowed && !isClienteLibre) {
      showToast(
        isCliente ? 'Solo tu equipo autorizado puede ver o editar números ocupados.' : perm.reason,
        'warning'
      );
      if (state.actor.rol === Logic.ROLES.PUBLIC) openAuthModal();
      return;
    }

    state.editingNumero = numero;
    state.editingSnapshot = { ...row };

    dom['modal-numero-badge'].textContent = numero;
    dom['numero-conflict-alert'].hidden = true;
    dom['numero-conflict-alert'].textContent = '';

    if (dom['numero-team-key-wrap'] && dom['edit-clave-equipo']) {
      dom['numero-team-key-wrap'].hidden = !isClienteLibre;
      dom['edit-clave-equipo'].value = '';
      dom['edit-clave-equipo'].required = isClienteLibre;
    }

    if (dom['numero-ticket-token-box'] && dom['numero-ticket-token-value']) {
      dom['numero-ticket-token-box'].hidden = !row.ticket_token;
      dom['numero-ticket-token-value'].textContent = row.ticket_token || '';
    }

    const isSeller = state.actor.rol === Logic.ROLES.VENDEDOR || isClienteLibre;
    const isPaidLocked = state.actor.rol === Logic.ROLES.VENDEDOR && row.estado === 'pagado';
    const defaultEstado = isClienteLibre ? 'apartado' : row.estado;

    dom['form-numero'].querySelectorAll('input[name="edit-estado"]').forEach((r) => {
      r.checked = r.value === defaultEstado;
      r.disabled = isPaidLocked && r.value !== 'pagado';
    });

    dom['edit-vendedor'].value = isSeller && !row.vendedor ? state.actor.nombre : row.vendedor;
    dom['edit-vendedor'].readOnly = isSeller;
    dom['edit-vendedor-tel'].value = row.vendedor_telefono;
    dom['edit-comprador-nombre'].value = row.comprador_nombre;
    dom['edit-comprador-cedula'].value = row.comprador_cedula;
    dom['edit-comprador-tel'].value = row.comprador_telefono;
    dom['edit-referencia'].value = row.referencia_pago;
    dom['edit-updated-at'].textContent = `Última actualización: ${formatDateTime(row.updated_at)}`;

    dom['btn-liberar-numero'].hidden = isClienteLibre;
    dom['btn-liberar-numero'].disabled = isPaidLocked;
    dom['btn-liberar-numero'].title = isPaidLocked
      ? 'Solo el administrador puede liberar un número pagado'
      : '';

    syncModalEstadoConstraints();
    syncBuyerWhatsAppLink();
    dom['modal-numero'].showModal();
  }

  function getSelectedModalEstado() {
    const checked = dom['form-numero'].querySelector('input[name="edit-estado"]:checked');
    return checked ? checked.value : 'libre';
  }

  function syncModalEstadoConstraints() {
    const estado = getSelectedModalEstado();
    const needsBuyer = estado === 'apartado' || estado === 'pagado';
    const needsRef = estado === 'pagado';

    dom['edit-comprador-nombre'].required = needsBuyer;
    dom['edit-referencia'].required = needsRef;

    if (!needsBuyer) {
      dom['edit-comprador-nombre'].setAttribute('aria-invalid', 'false');
      dom['edit-comprador-nombre'].classList.remove('user-invalid-fallback');
    }
    if (!needsRef) {
      dom['edit-referencia'].setAttribute('aria-invalid', 'false');
      dom['edit-referencia'].classList.remove('user-invalid-fallback');
    }
  }

  function syncBuyerWhatsAppLink() {
    const digits = sanitizePhoneDigits(dom['edit-comprador-tel'].value);
    const link = dom['btn-open-buyer-wa'];
    if (digits.length >= 7) {
      const msg = encodeURIComponent(
        `¡Hola! Te confirmamos tu número *${state.editingNumero}* de *${state.config.titulo}* 🎄`
      );
      link.href = `https://wa.me/${digits}?text=${msg}`;
      link.hidden = false;
    } else {
      link.hidden = true;
      link.href = '#';
    }
  }

  async function saveNumberModal(e) {
    e.preventDefault();
    syncModalEstadoConstraints();
    if (!dom['form-numero'].reportValidity()) return;

    const numero = state.editingNumero;
    const snapshot = state.editingSnapshot;
    if (!numero || !snapshot) return;

    const isCliente = state.actor.rol === Logic.ROLES.CLIENTE;
    const claveEquipo = isCliente ? dom['edit-clave-equipo']?.value?.trim() || '' : '';
    if (isCliente && claveEquipo.length < 4) {
      dom['numero-conflict-alert'].textContent = 'Ingresa la Clave de Equipo (mínimo 4 caracteres) para vender o apartar este número.';
      dom['numero-conflict-alert'].hidden = false;
      dom['edit-clave-equipo']?.focus();
      return;
    }

    const input = {
      estado: getSelectedModalEstado(),
      vendedor: dom['edit-vendedor'].value,
      vendedor_telefono: dom['edit-vendedor-tel'].value,
      comprador_nombre: dom['edit-comprador-nombre'].value,
      comprador_cedula: dom['edit-comprador-cedula'].value,
      comprador_telefono: dom['edit-comprador-tel'].value,
      referencia_pago: dom['edit-referencia'].value,
      expectedEstado: snapshot.estado,
      expectedUpdatedAt: snapshot.updated_at,
      ...(isCliente ? { clave_equipo: claveEquipo } : {}),
    };

    const validationActor = isCliente
      ? { ...state.actor, rol: Logic.ROLES.VENDEDOR }
      : state.actor;
    const validation = Logic.validateNumberUpdate(input, snapshot, validationActor);
    if (!validation.ok) {
      dom['numero-conflict-alert'].textContent = validation.errors.join(' ');
      dom['numero-conflict-alert'].hidden = false;
      return;
    }

    dom['btn-save-numero'].disabled = true;
    state.isSavingNumber = true;

    try {
      const res = await apiFetch(`/api/numeros/${numero}`, {
        method: 'PATCH',
        body: input,
      });

      if (res.status === 409 && res.data?.current) {
        const normFresh = normalizeRecord(res.data.current);
        state.numbers.set(numero, normFresh);
        updateTileDOM(numero);
        refreshStatsAndSellers();
        applyFilters();
        showConflictInModal(normFresh);
        return;
      }

      if (!res.ok) {
        dom['numero-conflict-alert'].textContent = res.data?.error || 'No se pudo guardar.';
        dom['numero-conflict-alert'].hidden = false;
        return;
      }

      if (res.data?.actor && res.data.actor.rol !== state.actor.rol) {
        state.actor = res.data.actor;
        applyRoleUI();
      }

      const updated = normalizeRecord(res.data.row);
      state.numbers.set(numero, updated);
      updateTileDOM(numero);
      refreshStatsAndSellers();
      applyFilters();
      dom['modal-numero'].close('saved');
      const tokenNote = updated.ticket_token ? ` · Token: ${updated.ticket_token}` : '';
      showToast(`Número ${numero} actualizado a "${updated.estado}"${tokenNote}.`, 'success');
      syncBootstrap({ quiet: true });
    } catch {
      dom['numero-conflict-alert'].textContent = 'Error de red al guardar los cambios.';
      dom['numero-conflict-alert'].hidden = false;
    } finally {
      state.isSavingNumber = false;
      dom['btn-save-numero'].disabled = false;
    }
  }

  function showConflictInModal(freshRow) {
    state.editingSnapshot = { ...freshRow };
    const alertBox = dom['numero-conflict-alert'];
    const who = freshRow.comprador_nombre ? ` para ${freshRow.comprador_nombre}` : '';
    const by = freshRow.vendedor ? ` (Encargada: ${freshRow.vendedor})` : '';
    alertBox.textContent = `¡Número ya tomado en simultáneo! El #${freshRow.numero} cambió a "${freshRow.estado.toUpperCase()}"${who}${by}. No se sobrescribió la venta previa.`;
    alertBox.hidden = false;
  }

  /* ========================================================================
     MODALES DE LOTES (ASIGNAR 100 NÚMEROS + 1 PAGO MÓVIL POR LOTE)
     ======================================================================== */
  function openLoteAsignarModal(lot) {
    if (!Logic.canAssignBlocks(state.actor)) {
      showToast('Solo la Organizadora Principal puede asignar lotes.', 'warning');
      return;
    }

    state.editingLote = lot.lote;
    dom['modal-lote-asignar-badge'].textContent = `Lote ${lot.lote + 1} (${lot.rango})`;
    dom['lote-asignar-nombre'].value = lot.encargada_nombre || '';
    dom['lote-asignar-tel'].value = lot.encargada_telefono || '';
    dom['lote-asignar-email'].value = '';
    dom['lote-asignar-solo-libres'].checked = true;
    dom['lote-asignar-error-box'].hidden = true;
    dom['lote-asignar-error-box'].textContent = '';
    dom['btn-lote-liberar'].hidden = !lot.encargada_nombre;
    dom['modal-lote-asignar'].showModal();
  }

  async function submitLoteAsignar(accion) {
    if (!Logic.canAssignBlocks(state.actor)) return;
    const lote = state.editingLote;
    if (!Number.isInteger(lote) || lote < 0 || lote > 9) return;

    if (accion === 'asignar' && !dom['form-lote-asignar'].reportValidity()) return;

    dom['lote-asignar-error-box'].hidden = true;
    dom['btn-submit-lote-asignar'].disabled = true;
    dom['btn-lote-liberar'].disabled = true;

    try {
      const res = await apiFetch(`/api/lotes/${lote}/asignar`, {
        method: 'POST',
        body: {
          accion,
          encargada_nombre: dom['lote-asignar-nombre'].value.trim(),
          encargada_telefono: dom['lote-asignar-tel'].value.trim(),
          encargada_email: dom['lote-asignar-email'].value.trim().toLowerCase(),
          soloLibres: dom['lote-asignar-solo-libres'].checked,
        },
      });

      if (!res.ok) {
        dom['lote-asignar-error-box'].textContent = res.data?.error || 'No se pudo asignar el lote.';
        dom['lote-asignar-error-box'].hidden = false;
        return;
      }

      if (res.data?.lot) {
        state.lotes.set(lote, res.data.lot);
      }
      for (const r of res.data?.updated || []) {
        const norm = normalizeRecord(r);
        state.numbers.set(norm.numero, norm);
        updateTileDOM(norm.numero);
      }

      refreshStatsAndSellers();
      applyFilters();
      dom['modal-lote-asignar'].close('saved');
      const countUpd = res.data?.updated?.length || 0;
      const inviteMsg = res.data?.invited ? ' · Correo autorizado para acceso.' : '';
      showToast(
        accion === 'liberar'
          ? `Lote ${lote + 1} liberado (${countUpd} números sin encargada).`
          : `Lote ${lote + 1} asignado (${countUpd} números actualizados)${inviteMsg}`,
        'success'
      );
      syncBootstrap({ quiet: true });
    } catch {
      dom['lote-asignar-error-box'].textContent = 'Error de red al guardar el lote.';
      dom['lote-asignar-error-box'].hidden = false;
    } finally {
      dom['btn-submit-lote-asignar'].disabled = false;
      dom['btn-lote-liberar'].disabled = false;
    }
  }

  function getSelectedLotePagoEstado() {
    const checked = dom['form-lote-pago'].querySelector('input[name="lote-estado-pago"]:checked');
    return checked ? checked.value : 'pendiente';
  }

  function syncLotePagoConstraints() {
    const estadoPago = getSelectedLotePagoEstado();
    const needsRef = estadoPago === 'reportado' || estadoPago === 'verificado';
    dom['lote-pago-ref'].required = needsRef;
    if (!needsRef) {
      dom['lote-pago-ref'].setAttribute('aria-invalid', 'false');
      dom['lote-pago-ref'].classList.remove('user-invalid-fallback');
    }
  }

  function openLotePagoModal(lot) {
    const perm = Logic.canReportLotPayment(lot, state.actor);
    const isAdmin = Logic.canVerifyLotPayment(state.actor);
    if (!perm.allowed && !isAdmin) {
      showToast(perm.reason, 'warning');
      return;
    }

    state.editingLote = lot.lote;
    dom['modal-lote-pago-badge'].textContent = `Lote ${lot.lote + 1} · ${lot.rango}`;
    dom['lote-pago-resumen'].textContent =
      `Encargada: ${lot.encargada_nombre || 'Sin asignar'} · Pagados: ${lot.pagados}/100 · Recaudado: ${formatMoney(lot.recaudado)} / ${formatMoney(lot.metaLote)}`;
    dom['lote-pago-error-box'].hidden = true;
    dom['lote-pago-error-box'].textContent = '';

    const defaultState = !isAdmin && lot.estado_pago === 'pendiente' ? 'reportado' : lot.estado_pago;
    const isVerifiedLocked = !isAdmin && lot.estado_pago === 'verificado';

    dom['form-lote-pago'].querySelectorAll('input[name="lote-estado-pago"]').forEach((r) => {
      r.checked = r.value === defaultState;
      r.disabled = isVerifiedLocked || (!isAdmin && r.value === 'verificado');
    });

    dom['lote-pago-ref'].value = lot.referencia_pago_movil || '';
    dom['lote-pago-monto'].value = lot.monto_reportado || '';
    dom['lote-pago-notas'].value = lot.notas || '';
    dom['lote-pago-ref'].readOnly = isVerifiedLocked;
    dom['lote-pago-monto'].readOnly = isVerifiedLocked;
    dom['lote-pago-notas'].readOnly = isVerifiedLocked;
    dom['btn-submit-lote-pago'].disabled = isVerifiedLocked;

    const metaParts = [];
    if (lot.reportado_at) metaParts.push(`Reportado: ${formatDateTime(lot.reportado_at)}`);
    if (lot.verificado_at) metaParts.push(`Verificado por ${lot.verificado_por || 'Admin'}: ${formatDateTime(lot.verificado_at)}`);
    dom['lote-pago-meta'].textContent = metaParts.length ? metaParts.join(' · ') : 'Pendiente de liquidación del Pago Móvil único.';

    syncLotePagoConstraints();
    dom['modal-lote-pago'].showModal();
  }

  async function saveLotePago(e) {
    e.preventDefault();
    syncLotePagoConstraints();
    if (!dom['form-lote-pago'].reportValidity()) return;

    const lote = state.editingLote;
    if (!Number.isInteger(lote) || lote < 0 || lote > 9) return;

    const summary = Logic.computeLotStats(state.lotes, state.numbers, state.config.precioTicket);
    const currentLot = summary.lotes[lote];
    const input = {
      estado_pago: getSelectedLotePagoEstado(),
      referencia_pago_movil: dom['lote-pago-ref'].value,
      monto_reportado: dom['lote-pago-monto'].value,
      notas: dom['lote-pago-notas'].value,
    };

    const validation = Logic.validateLotPaymentUpdate(input, currentLot, state.actor);
    if (!validation.ok) {
      dom['lote-pago-error-box'].textContent = validation.errors.join(' ');
      dom['lote-pago-error-box'].hidden = false;
      return;
    }

    dom['lote-pago-error-box'].hidden = true;
    dom['btn-submit-lote-pago'].disabled = true;

    try {
      const res = await apiFetch(`/api/lotes/${lote}/pago`, {
        method: 'PATCH',
        body: input,
      });

      if (!res.ok) {
        dom['lote-pago-error-box'].textContent = res.data?.error || 'No se pudo guardar el Pago Móvil.';
        dom['lote-pago-error-box'].hidden = false;
        return;
      }

      if (res.data?.lot) {
        state.lotes.set(lote, res.data.lot);
      }

      refreshStatsAndSellers();
      dom['modal-lote-pago'].close('saved');
      showToast(`Liquidación de Lote ${lote + 1} guardada (${res.data?.lot?.estado_pago || input.estado_pago}).`, 'success');
      syncBootstrap({ quiet: true });
    } catch {
      dom['lote-pago-error-box'].textContent = 'Error de red al guardar el Pago Móvil del lote.';
      dom['lote-pago-error-box'].hidden = false;
    } finally {
      dom['btn-submit-lote-pago'].disabled = false;
    }
  }

  /* ========================================================================
     ASIGNACIÓN EN LOTE DE VENDEDORES Y BLOQUES (POST /api/bloques)
     ======================================================================== */
  function getParsedBlockTargets() {
    const mode = dom['mode-range'].checked ? 'range' : 'list';
    return Logic.parseNumerosInput(
      mode,
      dom['bloque-desde'].value,
      dom['bloque-hasta'].value,
      dom['bloque-lista'].value
    );
  }

  function updateBlockPreview() {
    if (dom['mode-range'].checked) {
      const d = Number(dom['bloque-desde'].value);
      const h = Number(dom['bloque-hasta'].value);
      if (dom['bloque-desde'].value !== '' && dom['bloque-hasta'].value !== '' && d > h) {
        dom['bloque-hasta'].setCustomValidity('El número final debe ser mayor o igual al inicial.');
      } else {
        dom['bloque-hasta'].setCustomValidity('');
      }
    } else {
      dom['bloque-hasta'].setCustomValidity('');
    }

    const targets = getParsedBlockTargets();
    const preview = dom['block-preview'];
    if (!targets.length) {
      preview.textContent = 'Ingresa un rango válido (ej. 100 al 149) o una lista válida del 000 al 999.';
      return;
    }

    const { elegibles, omitidosEstado, omitidosVendedor } = Logic.filterBlockTargets(targets, state.numbers, {
      soloLibres: dom['bloque-solo-libres'].checked,
      soloSinVendedor: dom['bloque-solo-sin-vendedor'].checked,
      accion: dom['bloque-accion'].value,
    });

    const accion = dom['bloque-accion'].value;
    const vendedor = dom['bloque-vendedor'].value.trim();

    if (accion === 'asignar') {
      preview.textContent = `Se asignarán ${elegibles.length} números${vendedor ? ` a "${vendedor}"` : ''} (de ${targets.length} seleccionados). Omitidos por seguridad: ${omitidosEstado} ocupados, ${omitidosVendedor} con vendedor previo.`;
    } else {
      preview.textContent = `Se quitará el vendedor a ${elegibles.length} números (de ${targets.length} seleccionados). Omitidos: ${omitidosEstado} apartados/pagados.`;
    }
  }

  async function submitBlockForm(e) {
    e.preventDefault();

    if (!Logic.canAssignBlocks(state.actor)) {
      showToast('Solo el Administrador puede asignar o liberar bloques.', 'warning');
      return;
    }

    const accion = dom['bloque-accion'].value;
    const isRange = dom['mode-range'].checked;
    dom['bloque-desde'].required = isRange;
    dom['bloque-hasta'].required = isRange;
    dom['bloque-lista'].required = !isRange;
    dom['bloque-vendedor'].required = accion === 'asignar';

    if (!dom['form-bloque'].reportValidity()) return;

    const targets = getParsedBlockTargets();
    if (!targets.length) {
      showToast('Revisa el rango o la lista de números (000 a 999).', 'warning');
      return;
    }

    dom['btn-submit-bloque'].disabled = true;

    try {
      const res = await apiFetch('/api/bloques', {
        method: 'POST',
        body: {
          mode: isRange ? 'range' : 'list',
          desde: dom['bloque-desde'].value,
          hasta: dom['bloque-hasta'].value,
          lista: dom['bloque-lista'].value,
          accion,
          vendedor: dom['bloque-vendedor'].value.trim(),
          vendedor_telefono: dom['bloque-vendedor-tel'].value.trim(),
          soloLibres: dom['bloque-solo-libres'].checked,
          soloSinVendedor: dom['bloque-solo-sin-vendedor'].checked,
        },
      });

      if (!res.ok) {
        showToast(res.data?.error || 'Error guardando el bloque.', 'error');
        return;
      }

      const updatedRows = res.data?.updated || [];
      for (const r of updatedRows) {
        const norm = normalizeRecord(r);
        state.numbers.set(norm.numero, norm);
        updateTileDOM(norm.numero);
      }

      refreshStatsAndSellers();
      applyFilters();
      syncBootstrap({ quiet: true });
      showToast(
        `¡Lote sincronizado! ${updatedRows.length} números actualizados (${res.data?.skipped || 0} protegidos/omitidos).`,
        'success'
      );
    } catch {
      showToast('Error de red al guardar el bloque.', 'error');
    } finally {
      dom['btn-submit-bloque'].disabled = false;
    }
  }

  /* ========================================================================
     VISTA PARA ESTADOS DE WHATSAPP + PNG 1080×1920
     ======================================================================== */
  function setWhatsAppMode(enabled) {
    state.whatsappMode = enabled;
    document.body.classList.toggle('whatsapp-mode', enabled);
    document.body.classList.toggle('wa-highlight-free', enabled && state.whatsappHighlightFree);
    document.body.classList.remove('wa-toolbar-hidden');

    dom['whatsapp-toolbar'].hidden = !enabled;
    dom['wa-summary-strip'].hidden = !enabled;
    dom['wa-restore-hint'].hidden = true;
    const showNoticeRole = state.actor.rol === Logic.ROLES.PUBLIC || state.actor.rol === Logic.ROLES.CLIENTE;
    dom['public-readonly-notice'].hidden = enabled || !state.serviceOk || !showNoticeRole;

    if (enabled) {
      switchTab('grid');
      if (state.stopSnow) state.stopSnow();
    } else if (state.snowEnabled && state.startSnow) {
      state.startSnow();
    }

    applyFilters();
  }

  function exportWhatsAppStatusPNG() {
    const width = 1080;
    const height = 1920;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scope = state.whatsappBlockFilter;
    const targetNums = ORDERED_KEYS.filter((num) => {
      if (scope === 'all') return true;
      if (scope.startsWith('vendor:')) {
        const vName = scope.slice('vendor:'.length);
        const row = state.numbers.get(num);
        return canSeePrivateDetails(row) && row?.vendedor === vName;
      }
      return Math.floor(Number(num) / 100) === Number(scope);
    });

    const freeCount = targetNums.filter((n) => state.numbers.get(n)?.estado === 'libre').length;

    // Fondo navideño de lujo (rojo Navidad profundo a verde pino) con doble marco dorado
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#4E0914');
    bgGrad.addColorStop(0.58, '#7E1120');
    bgGrad.addColorStop(1, '#0E4231');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#E8B948';
    ctx.lineWidth = 5;
    ctx.strokeRect(28, 28, width - 56, height - 56);

    ctx.strokeStyle = 'rgba(252, 230, 163, 0.48)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(42, 42, width - 84, height - 84);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FCE6A3';
    ctx.font = '700 24px "IBM Plex Mono", monospace';
    ctx.fillText('EDICIÓN NAVIDAD · SERIE 000–999', width / 2, 108);

    ctx.fillStyle = '#FFFDF9';
    ctx.font = '800 50px "Fraunces", Georgia, serif';
    wrapCenterText(ctx, state.config.titulo, width / 2, 174, 900, 56);

    ctx.fillStyle = '#FCE6A3';
    ctx.font = '600 25px "DM Sans", sans-serif';
    ctx.fillText(state.config.subtitulo, width / 2, 266);

    // Talón dorado del boleto
    drawRoundedRect(ctx, width / 2 - 205, 294, 410, 64, 8, '#F2C350', '#FFF3CC', 2);
    ctx.fillStyle = '#4E0914';
    ctx.font = '700 30px "IBM Plex Mono", monospace';
    ctx.fillText(`TICKET: ${formatMoney(state.config.precioTicket)} USD`, width / 2, 336);

    // Manifiesto numerado de premios 01–06 (sin emojis)
    ctx.textAlign = 'left';
    const prizes = state.config.premios.slice(0, 6);
    prizes.forEach((p, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const px = col === 0 ? 112 : 572;
      const py = 408 + row * 38;
      const numCode = String(idx + 1).padStart(2, '0');
      ctx.fillStyle = '#F7D06B';
      ctx.font = '700 21px "IBM Plex Mono", monospace';
      ctx.fillText(numCode, px, py);
      ctx.fillStyle = '#FFFDF9';
      ctx.font = '600 23px "DM Sans", sans-serif';
      ctx.fillText(p, px + 42, py);
    });

    ctx.textAlign = 'center';
    drawRoundedRect(ctx, 70, 526, width - 140, 60, 8, '#FFFDF9', '#E8B948', 2);
    ctx.fillStyle = '#0E4231';
    ctx.font = '700 25px "IBM Plex Mono", monospace';
    const scopeLabel = scope === 'all'
      ? 'Tablero Completo (000–999)'
      : scope.startsWith('vendor:')
        ? 'Selección Disponible'
        : `Bloque ${scope}00–${scope}99`;
    ctx.fillText(`${freeCount} DISPONIBLES · ${scopeLabel.toUpperCase()}`, width / 2, 565);

    const gridX = 58;
    const gridY = 616;
    const gridW = width - 116;

    const count = targetNums.length;
    const cols = count <= 100 ? 10 : 20;
    const rows = Math.ceil(count / cols);
    const gap = count <= 100 ? 10 : 3;
    const maxGridH = count <= 100 ? 1170 : 1200;
    const cellW = (gridW - gap * (cols - 1)) / cols;
    const cellH = Math.min(96, (maxGridH - gap * (rows - 1)) / rows);

    ctx.textBaseline = 'middle';
    targetNums.forEach((num, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const x = gridX + c * (cellW + gap);
      const y = gridY + r * (cellH + gap);
      const isFree = state.numbers.get(num)?.estado === 'libre';

      if (isFree) {
        drawRoundedRect(ctx, x, y, cellW, cellH, count <= 100 ? 10 : 4, '#FFFDF9', '#0E4231', count <= 100 ? 2.5 : 1.3);
        ctx.fillStyle = '#0E4231';
      } else {
        drawRoundedRect(ctx, x, y, cellW, cellH, count <= 100 ? 10 : 4, 'rgba(66, 9, 18, 0.72)', 'rgba(232, 185, 72, 0.25)', 1);
        ctx.fillStyle = 'rgba(255, 253, 249, 0.34)';
      }

      ctx.font = count <= 100
        ? '700 30px "IBM Plex Mono", monospace'
        : '600 14px "IBM Plex Mono", monospace';
      ctx.fillText(num, x + cellW / 2, y + cellH / 2 + 1);
    });

    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#FCE6A3';
    ctx.font = '700 24px "DM Sans", sans-serif';
    ctx.fillText('Escríbeme por WhatsApp y aparta tu número de la suerte', width / 2, 1852);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const suffix = scope === 'all' ? '000-999' : scope.replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `rifa-navidena-${suffix}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Imagen 9:16 lista para tu Estado de WhatsApp.', 'success');
    }, 'image/png');
  }

  function drawRoundedRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 1) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }

  function wrapCenterText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(' ');
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i += 1) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = words[i];
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
  }

  /* ========================================================================
     NAVEGACIÓN Y EVENTOS
     ======================================================================== */
  function switchTab(tab) {
    if (tab !== 'grid' && (state.actor.rol === Logic.ROLES.PUBLIC || state.actor.rol === Logic.ROLES.CLIENTE)) tab = 'grid';
    state.activeTab = tab;
    dom['tab-grid'].classList.toggle('is-active', tab === 'grid');
    dom['tab-grid'].setAttribute('aria-selected', String(tab === 'grid'));
    dom['tab-sellers'].classList.toggle('is-active', tab === 'sellers');
    dom['tab-sellers'].setAttribute('aria-selected', String(tab === 'sellers'));
    dom['tab-logs'].classList.toggle('is-active', tab === 'logs');
    dom['tab-logs'].setAttribute('aria-selected', String(tab === 'logs'));

    dom['view-grid'].hidden = tab !== 'grid';
    dom['view-sellers'].hidden = tab !== 'sellers';
    dom['view-logs'].hidden = tab !== 'logs';
  }

  function syncFilterPills() {
    document.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.filterState === state.filters.estado);
    });
    document.querySelectorAll('.centena-pill').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.centena === state.filters.centena);
    });
  }

  function bindEvents() {
    dom['tab-grid'].addEventListener('click', () => switchTab('grid'));
    dom['tab-sellers'].addEventListener('click', () => switchTab('sellers'));
    dom['tab-logs'].addEventListener('click', () => switchTab('logs'));

    dom['btn-service-retry'].addEventListener('click', () => syncBootstrap());
    dom['btn-auth'].addEventListener('click', openAuthModal);
    dom['btn-notice-login'].addEventListener('click', openAuthModal);

    dom['auth-mode-login'].addEventListener('change', syncAuthModeFields);
    dom['auth-mode-signup'].addEventListener('change', syncAuthModeFields);
    dom['form-auth'].addEventListener('submit', submitAuthForm);

    if (dom['btn-google-login']) {
      dom['btn-google-login'].addEventListener('click', (e) => {
        if (!state.googleEnabled) {
          e.preventDefault();
          dom['auth-error-box'].textContent =
            'El acceso con Google aún no está activado en el servidor. Ingresa con correo y contraseña o configura tu Google Client ID.';
          dom['auth-error-box'].hidden = false;
        }
      });
    }

    dom['btn-logout'].addEventListener('click', async () => {
      await apiFetch('/api/auth/logout', { method: 'POST' });
      dom['modal-auth'].close('logout');
      await syncBootstrap();
      showToast('Sesión cerrada. Vista pública activada.', 'info');
    });

    dom['btn-whatsapp-mode'].addEventListener('click', () => setWhatsAppMode(true));
    dom['btn-open-block'].addEventListener('click', () => {
      if (!Logic.canAssignBlocks(state.actor)) {
        showToast('Solo el Administrador puede asignar bloques.', 'warning');
        return;
      }
      switchTab('sellers');
      dom['bloque-vendedor'].focus();
    });
    dom['btn-open-config'].addEventListener('click', () => {
      if (!Logic.canAssignBlocks(state.actor)) {
        showToast('Solo el Administrador puede configurar la rifa.', 'warning');
        return;
      }
      dom['config-titulo'].value = state.config.titulo;
      dom['config-subtitulo'].value = state.config.subtitulo;
      dom['config-precio'].value = String(state.config.precioTicket);
      dom['config-moneda'].value = state.config.moneda;
      dom['config-premios'].value = state.config.premios.join('\n');
      dom['modal-config'].showModal();
    });

    dom['btn-toggle-snow'].addEventListener('click', () => {
      state.snowEnabled = !state.snowEnabled;
      dom['btn-toggle-snow'].textContent = state.snowEnabled ? 'Pausar nieve' : 'Activar nieve';
      if (state.snowEnabled) state.startSnow?.();
      else state.stopSnow?.();
    });

    dom['search-input'].addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      dom['btn-clear-search'].hidden = !state.filters.search;
      applyFilters();
    });

    dom['btn-clear-search'].addEventListener('click', () => {
      dom['search-input'].value = '';
      state.filters.search = '';
      dom['btn-clear-search'].hidden = true;
      applyFilters();
      dom['search-input'].focus();
    });

    document.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.estado = btn.dataset.filterState;
        syncFilterPills();
        applyFilters();
      });
    });

    dom['filter-vendedor'].addEventListener('change', (e) => {
      state.filters.vendedor = e.target.value;
      applyFilters();
    });

    document.querySelectorAll('.centena-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.centena = btn.dataset.centena;
        syncFilterPills();
        applyFilters();
      });
    });

    dom['btn-reset-filters'].addEventListener('click', () => {
      state.filters = { search: '', estado: 'todos', vendedor: '__ALL__', centena: 'all' };
      dom['search-input'].value = '';
      dom['btn-clear-search'].hidden = true;
      dom['filter-vendedor'].value = '__ALL__';
      syncFilterPills();
      applyFilters();
    });

    dom['grid-container'].addEventListener('click', (e) => {
      if (state.whatsappMode) return;
      const tile = e.target.closest('.num-tile');
      if (!tile) return;
      openNumberModal(tile.dataset.numero);
    });

    dom['form-numero'].querySelectorAll('input[name="edit-estado"]').forEach((r) => {
      r.addEventListener('change', syncModalEstadoConstraints);
    });
    dom['edit-comprador-tel'].addEventListener('input', syncBuyerWhatsAppLink);
    dom['form-numero'].addEventListener('submit', saveNumberModal);

    dom['btn-liberar-numero'].addEventListener('click', () => {
      if (state.actor.rol === Logic.ROLES.VENDEDOR && state.editingSnapshot?.estado === 'pagado') {
        showToast('Solo el Administrador puede liberar un número pagado.', 'warning');
        return;
      }
      const radioLibre = dom['form-numero'].querySelector('input[name="edit-estado"][value="libre"]');
      if (radioLibre) radioLibre.checked = true;
      dom['edit-comprador-nombre'].value = '';
      dom['edit-comprador-cedula'].value = '';
      dom['edit-comprador-tel'].value = '';
      dom['edit-referencia'].value = '';
      syncModalEstadoConstraints();
      syncBuyerWhatsAppLink();
      dom['form-numero'].requestSubmit();
    });

    document.querySelectorAll('.ref-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const preset = chip.dataset.refPreset || '';
        dom['edit-referencia'].value = preset;
        const radioPagado = dom['form-numero'].querySelector('input[name="edit-estado"][value="pagado"]');
        if (radioPagado && !radioPagado.disabled) radioPagado.checked = true;
        syncModalEstadoConstraints();
        dom['edit-referencia'].focus();
      });
    });

    dom['btn-copy-ticket'].addEventListener('click', () => {
      const num = state.editingNumero;
      const est = getSelectedModalEstado().toUpperCase();
      const comprador = dom['edit-comprador-nombre'].value.trim() || 'Por asignar';
      const cedula = dom['edit-comprador-cedula'].value.trim();
      const vendedor = dom['edit-vendedor'].value.trim() || 'Organización';
      const ref = dom['edit-referencia'].value.trim();
      const token = state.editingSnapshot?.ticket_token || '';
      const text = [
        `🎄 *${state.config.titulo}*`,
        `🎟️ *Número:* ${num}`,
        `📌 *Estado:* ${est}`,
        `👤 *Comprador:* ${comprador}`,
        cedula ? `🪪 *Cédula:* ${cedula}` : null,
        `🤝 *Encargada:* ${vendedor}`,
        ref ? `💳 *Referencia:* ${ref}` : null,
        token ? `🔑 *Token Ticket:* ${token}` : null,
        `💵 *Valor:* ${formatMoney(state.config.precioTicket)} USD`,
      ]
        .filter(Boolean)
        .join('\n');
      copyText(text).then(() => showToast(`Comprobante del #${num} copiado.`, 'success'));
    });

    dom['form-lote-asignar'].addEventListener('submit', (e) => {
      e.preventDefault();
      submitLoteAsignar('asignar');
    });
    dom['btn-lote-liberar'].addEventListener('click', () => submitLoteAsignar('liberar'));

    dom['form-lote-pago'].querySelectorAll('input[name="lote-estado-pago"]').forEach((r) => {
      r.addEventListener('change', syncLotePagoConstraints);
    });
    dom['form-lote-pago'].addEventListener('submit', saveLotePago);

    const syncBlockMode = () => {
      const isRange = dom['mode-range'].checked;
      dom['bloque-rango-wrap'].hidden = !isRange;
      dom['bloque-lista-wrap'].hidden = isRange;
      updateBlockPreview();
    };
    dom['mode-range'].addEventListener('change', syncBlockMode);
    dom['mode-list'].addEventListener('change', syncBlockMode);

    const applySpanQuick = (delta) => {
      const desde = Math.max(0, Math.min(999, Number(dom['bloque-desde'].value) || 0));
      dom['bloque-desde'].value = String(desde);
      dom['bloque-hasta'].value = String(Math.min(999, desde + delta - 1));
      updateBlockPreview();
    };
    dom['btn-add-50'].addEventListener('click', () => applySpanQuick(50));
    dom['btn-add-100'].addEventListener('click', () => applySpanQuick(100));

    dom['bloque-accion'].addEventListener('change', () => {
      const liberar = dom['bloque-accion'].value === 'liberar';
      dom['bloque-vendedor-wrap'].hidden = liberar;
      dom['bloque-tel-wrap'].hidden = liberar;
      updateBlockPreview();
    });

    [
      'bloque-desde',
      'bloque-hasta',
      'bloque-lista',
      'bloque-vendedor',
      'bloque-solo-libres',
      'bloque-solo-sin-vendedor',
    ].forEach((id) => {
      dom[id].addEventListener('input', updateBlockPreview);
      dom[id].addEventListener('change', updateBlockPreview);
    });

    dom['form-bloque'].addEventListener('submit', submitBlockForm);
    dom['form-invitar'].addEventListener('submit', submitInviteForm);

    if (dom['form-redeem-team-key']) {
      dom['form-redeem-team-key'].addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!dom['form-redeem-team-key'].reportValidity()) return;
        const clave = dom['auth-redeem-key-input']?.value?.trim() || '';
        dom['auth-redeem-error'].hidden = true;
        dom['btn-redeem-team-key'].disabled = true;
        try {
          const res = await apiFetch('/api/auth/clave-equipo', {
            method: 'POST',
            body: { clave },
          });
          if (!res.ok) {
            dom['auth-redeem-error'].textContent = res.data?.error || 'Clave de equipo incorrecta.';
            dom['auth-redeem-error'].hidden = false;
            return;
          }
          dom['modal-auth'].close('team-key');
          await syncBootstrap();
          showToast('¡Clave aceptada! Ya puedes vender y apartar números del equipo.', 'success');
        } catch {
          dom['auth-redeem-error'].textContent = 'Error de red validando la clave.';
          dom['auth-redeem-error'].hidden = false;
        } finally {
          dom['btn-redeem-team-key'].disabled = false;
        }
      });
    }

    if (dom['form-team-key']) {
      dom['form-team-key'].addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!dom['form-team-key'].reportValidity()) return;
        const clave = dom['admin-team-key-input']?.value?.trim() || '';
        dom['btn-save-team-key'].disabled = true;
        try {
          const res = await apiFetch('/api/config/clave-equipo', {
            method: 'PUT',
            body: { clave },
          });
          if (!res.ok) {
            showToast(res.data?.error || 'No se pudo actualizar la clave.', 'error');
            return;
          }
          state.teamKey = res.data?.teamKey || clave;
          dom['admin-team-key-input'].value = state.teamKey;
          showToast(`Clave de Equipo actualizada (${state.teamKey}).`, 'success');
        } catch {
          showToast('Error de red al guardar la Clave de Equipo.', 'error');
        } finally {
          dom['btn-save-team-key'].disabled = false;
        }
      });
    }

    if (dom['btn-copy-team-key']) {
      dom['btn-copy-team-key'].addEventListener('click', () => {
        const val = dom['admin-team-key-input']?.value?.trim() || state.teamKey;
        if (!val) return;
        copyText(val).then(() => showToast('Clave de Equipo copiada.', 'success'));
      });
    }

    if (dom['btn-gen-team-key']) {
      dom['btn-gen-team-key'].addEventListener('click', () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        const arr = new Uint32Array(4);
        crypto.getRandomValues(arr);
        const suffix = [...arr].map((n) => chars[n % chars.length]).join('');
        dom['admin-team-key-input'].value = `RIFA-${suffix}`;
      });
    }

    dom['logs-search'].addEventListener('input', (e) => {
      state.logFilters.search = e.target.value;
      renderLogsTable();
    });
    dom['logs-action-filter'].addEventListener('change', (e) => {
      state.logFilters.accion = e.target.value;
      renderLogsTable();
    });
    dom['btn-export-logs-csv'].addEventListener('click', exportLogsCsv);
    if (dom['btn-export-xlsx']) dom['btn-export-xlsx'].addEventListener('click', exportRifaXlsx);
    if (dom['btn-export-xlsx-lotes']) dom['btn-export-xlsx-lotes'].addEventListener('click', exportRifaXlsx);
    if (dom['btn-export-xlsx-logs']) dom['btn-export-xlsx-logs'].addEventListener('click', exportRifaXlsx);

    const openFlyerModal = () => {
      if (dom['modal-flyer']) dom['modal-flyer'].showModal();
    };
    if (dom['btn-flyer-thumb']) dom['btn-flyer-thumb'].addEventListener('click', openFlyerModal);
    if (dom['btn-open-flyer']) dom['btn-open-flyer'].addEventListener('click', openFlyerModal);

    dom['form-config'].addEventListener('submit', (e) => {
      e.preventDefault();
      if (!dom['form-config'].reportValidity()) return;
      const premios = dom['config-premios'].value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      saveConfig({
        titulo: dom['config-titulo'].value.trim(),
        subtitulo: dom['config-subtitulo'].value.trim(),
        precioTicket: Number(dom['config-precio'].value) || DEFAULT_CONFIG.precioTicket,
        moneda: dom['config-moneda'].value.trim() || '$',
        premios: premios.length ? premios : [...DEFAULT_CONFIG.premios],
      });
      dom['modal-config'].close('saved');
      showToast('Configuración de la rifa actualizada.', 'success');
    });

    dom['btn-config-reset'].addEventListener('click', () => {
      saveConfig(structuredClone(DEFAULT_CONFIG));
      dom['modal-config'].close('reset');
      showToast('Se restauraron los datos del Combo Hogar Damasco.', 'info');
    });

    dom['wa-block-filter'].addEventListener('change', (e) => {
      state.whatsappBlockFilter = e.target.value;
      applyFilters();
    });

    dom['wa-highlight-free'].addEventListener('change', (e) => {
      state.whatsappHighlightFree = e.target.checked;
      document.body.classList.toggle('wa-highlight-free', state.whatsappMode && state.whatsappHighlightFree);
    });

    dom['btn-wa-download-png'].addEventListener('click', exportWhatsAppStatusPNG);

    dom['btn-wa-hide-bar'].addEventListener('click', () => {
      dom['whatsapp-toolbar'].hidden = true;
      document.body.classList.add('wa-toolbar-hidden');
      dom['wa-restore-hint'].hidden = false;
    });

    dom['hero-header'].addEventListener('click', () => {
      if (state.whatsappMode && document.body.classList.contains('wa-toolbar-hidden')) {
        dom['whatsapp-toolbar'].hidden = false;
        document.body.classList.remove('wa-toolbar-hidden');
        dom['wa-restore-hint'].hidden = true;
      }
    });

    dom['btn-wa-exit'].addEventListener('click', () => setWhatsAppMode(false));
  }

  function consumeAuthQueryParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const authError = params.get('auth_error') || '';
      const openAuth = params.get('open_auth') === '1';
      if (authError || openAuth) {
        window.history.replaceState({}, '', window.location.pathname || '/');
      }
      return { authError, openAuth };
    } catch {
      return { authError: '', openAuth: false };
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const queryAction = consumeAuthQueryParams();
    cacheDOM();
    setupModernPlatformFeatures();
    renderConfig();
    buildGridOnce();
    initSnowEffect();
    bindEvents();
    syncBootstrap().then(() => {
      if (queryAction.authError) {
        showToast(
          AUTH_ERROR_MESSAGES[queryAction.authError] || 'No se pudo completar el acceso con Google.',
          'error'
        );
      } else if (queryAction.openAuth && state.actor.rol === Logic.ROLES.PUBLIC) {
        openAuthModal();
      }
    });

    setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]')) {
        syncBootstrap({ quiet: true });
      }
    }, SYNC_INTERVAL_MS);
  });
})();
