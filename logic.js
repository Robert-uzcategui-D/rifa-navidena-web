/* ==========================================================================
   RIFA NAVIDEÑA · MÓDULO DE PERMISOS, VALIDACIONES Y CÁLCULOS (UMD)
   Compartido entre el navegador (globalThis.RifaLogic) y Node tests (require).
   ========================================================================== */
(function initRifaLogic(root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.RifaLogic = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';

  const ROLES = Object.freeze({
    ADMIN: 'admin',
    VENDEDOR: 'vendedor',
    PUBLIC: 'public',
  });

  const ESTADOS = Object.freeze(['libre', 'apartado', 'pagado']);
  const LOTE_ESTADOS = Object.freeze(['pendiente', 'reportado', 'verificado']);

  const LIMITS = Object.freeze({
    vendedor: 80,
    comprador_nombre: 100,
    comprador_cedula: 30,
    telefono: 25,
    referencia_pago: 120,
    monto_reportado: 40,
    notas: 240,
  });

  const PHONE_REGEX = /^[+0-9 ()-]{7,25}$/;
  const CEDULA_REGEX = /^[A-Za-z0-9 .-]{4,30}$/;

  function validatePhone(tel) {
    const trimmed = String(tel || '').trim();
    if (!trimmed) return true;
    if (trimmed.length > LIMITS.telefono) return false;
    if (!PHONE_REGEX.test(trimmed)) return false;
    const digits = trimmed.replace(/[^\d]/g, '');
    return digits.length >= 7 && digits.length <= 15;
  }

  function validateCedula(cedula) {
    const trimmed = String(cedula || '').trim();
    if (!trimmed) return true;
    if (trimmed.length > LIMITS.comprador_cedula) return false;
    return CEDULA_REGEX.test(trimmed);
  }

  function parseNumerosInput(mode, desdeRaw, hastaRaw, rawList) {
    if (mode === 'range') {
      const dStr = String(desdeRaw ?? '').trim();
      const hStr = String(hastaRaw ?? '').trim();
      if (!/^\d{1,3}$/.test(dStr) || !/^\d{1,3}$/.test(hStr)) return [];
      const desde = Number(dStr);
      const hasta = Number(hStr);
      if (desde < 0 || hasta > 999 || desde > hasta) return [];
      const out = [];
      for (let i = desde; i <= hasta; i += 1) {
        out.push(String(i).padStart(3, '0'));
      }
      return out;
    }

    const clean = String(rawList ?? '').trim();
    if (!clean) return [];
    const set = new Set();
    const tokens = clean.split(/[\s,;]+/).filter(Boolean);
    for (const token of tokens) {
      if (/^\d{1,3}-\d{1,3}$/.test(token)) {
        const [aStr, bStr] = token.split('-');
        const a = Number(aStr);
        const b = Number(bStr);
        if (a < 0 || b > 999 || a > b) return [];
        for (let i = a; i <= b; i += 1) {
          set.add(String(i).padStart(3, '0'));
        }
      } else if (/^\d{1,3}$/.test(token)) {
        const n = Number(token);
        if (n < 0 || n > 999) return [];
        set.add(String(n).padStart(3, '0'));
      } else {
        return [];
      }
    }
    return [...set].sort();
  }

  function canEditNumber(row, actor) {
    if (!actor || actor.rol === ROLES.PUBLIC) {
      return {
        allowed: false,
        reason: 'Inicia sesión como Admin o Vendedor para editar números.',
      };
    }
    if (actor.rol === ROLES.ADMIN) {
      return { allowed: true, reason: '' };
    }
    if (actor.rol === ROLES.VENDEDOR) {
      const rowVendor = String(row?.vendedor || '').trim();
      const actorName = String(actor.nombre || '').trim();
      if (rowVendor && rowVendor.toLowerCase() !== actorName.toLowerCase()) {
        return {
          allowed: false,
          reason: 'Este número pertenece al bloque de otro vendedor.',
        };
      }
      if (!rowVendor && row?.estado && row.estado !== 'libre') {
        return {
          allowed: false,
          reason: 'Este número ya está ocupado sin vendedor asignado. Solo Admin puede modificarlo.',
        };
      }
      return { allowed: true, reason: '' };
    }
    return { allowed: false, reason: 'Rol sin permisos de edición.' };
  }

  function canAssignBlocks(actor) {
    return Boolean(actor && actor.rol === ROLES.ADMIN);
  }

  function canViewLogs(actor) {
    return Boolean(actor && (actor.rol === ROLES.ADMIN || actor.rol === ROLES.VENDEDOR));
  }

  function validateNumberUpdate(input, currentRow, actor) {
    const perm = canEditNumber(currentRow, actor);
    if (!perm.allowed) {
      return { ok: false, errors: [perm.reason] };
    }

    const errors = [];
    const nuevoEstado = String(input?.estado || '').trim();
    if (!ESTADOS.includes(nuevoEstado)) {
      errors.push('El estado debe ser libre, apartado o pagado.');
    }

    let vendedor = String(input?.vendedor ?? '').trim();
    const vendedorTel = String(input?.vendedor_telefono ?? '').trim();
    const compradorNombre = String(input?.comprador_nombre ?? '').trim();
    const compradorCedula = String(input?.comprador_cedula ?? '').trim();
    const compradorTel = String(input?.comprador_telefono ?? '').trim();
    const referenciaPago = String(input?.referencia_pago ?? '').trim();

    if (actor.rol === ROLES.VENDEDOR) {
      const actorName = String(actor.nombre || '').trim();
      if (currentRow?.estado === 'pagado' && nuevoEstado !== 'pagado') {
        errors.push('Solo el administrador puede anular o liberar un número pagado.');
      }
      if (vendedor && actorName && vendedor.toLowerCase() !== actorName.toLowerCase()) {
        errors.push('Como administradora de lote no puedes reasignar el número a otra encargada.');
      }
      if (actorName) {
        vendedor = actorName;
      }
    }

    if (vendedor.length > LIMITS.vendedor) {
      errors.push(`El nombre de la encargada no puede superar ${LIMITS.vendedor} caracteres.`);
    }
    if (!validatePhone(vendedorTel)) {
      errors.push('Teléfono de la encargada inválido (usa entre 7 y 25 caracteres, ej. +58 412 0000000).');
    }

    if (nuevoEstado === 'apartado' || nuevoEstado === 'pagado') {
      if (compradorNombre.length < 2) {
        errors.push('Indica el nombre del comprador (mínimo 2 caracteres).');
      } else if (compradorNombre.length > LIMITS.comprador_nombre) {
        errors.push(`El nombre del comprador no puede superar ${LIMITS.comprador_nombre} caracteres.`);
      }

      if (!validateCedula(compradorCedula)) {
        errors.push('Cédula del comprador inválida (usa entre 4 y 30 caracteres alfanuméricos, ej. V-12345678).');
      }

      if (!validatePhone(compradorTel)) {
        errors.push('Teléfono del comprador inválido (usa entre 7 y 25 caracteres, ej. +58 414 0000000).');
      }

      if (nuevoEstado === 'pagado') {
        if (referenciaPago.length < 2) {
          errors.push('La referencia o método de pago es obligatoria para marcar como Pagado.');
        } else if (referenciaPago.length > LIMITS.referencia_pago) {
          errors.push(`La referencia de pago no puede superar ${LIMITS.referencia_pago} caracteres.`);
        }
      } else if (referenciaPago.length > LIMITS.referencia_pago) {
        errors.push(`La referencia de pago no puede superar ${LIMITS.referencia_pago} caracteres.`);
      }
    }

    if (errors.length > 0) {
      return { ok: false, errors };
    }

    const isFree = nuevoEstado === 'libre';
    return {
      ok: true,
      payload: {
        estado: nuevoEstado,
        vendedor: vendedor || null,
        vendedor_telefono: vendedorTel || null,
        comprador_nombre: isFree ? null : compradorNombre || null,
        comprador_cedula: isFree ? null : compradorCedula || null,
        comprador_telefono: isFree ? null : compradorTel || null,
        referencia_pago: isFree ? null : referenciaPago || null,
      },
    };
  }

  function canReportLotPayment(lotRow, actor) {
    if (!actor || actor.rol === ROLES.PUBLIC) {
      return { allowed: false, reason: 'Inicia sesión como Administradora para reportar pagos de lote.' };
    }
    if (actor.rol === ROLES.ADMIN) {
      return { allowed: true, reason: '' };
    }
    if (actor.rol === ROLES.VENDEDOR) {
      const encargada = String(lotRow?.encargada_nombre || '').trim();
      const actorName = String(actor.nombre || '').trim();
      if (!encargada || encargada.toLowerCase() !== actorName.toLowerCase()) {
        return { allowed: false, reason: 'Solo puedes reportar el Pago Móvil de tu propio lote.' };
      }
      if (lotRow?.estado_pago === 'verificado') {
        return { allowed: false, reason: 'Este lote ya fue verificado por la Organizadora Principal.' };
      }
      return { allowed: true, reason: '' };
    }
    return { allowed: false, reason: 'Rol sin permisos sobre lotes.' };
  }

  function canVerifyLotPayment(actor) {
    return Boolean(actor && actor.rol === ROLES.ADMIN);
  }

  function validateLotPaymentUpdate(input, currentLot, actor) {
    const perm = canReportLotPayment(currentLot, actor);
    if (!perm.allowed) {
      return { ok: false, errors: [perm.reason] };
    }

    const errors = [];
    const estadoPago = String(input?.estado_pago || '').trim();
    if (!LOTE_ESTADOS.includes(estadoPago)) {
      errors.push('El estado del lote debe ser pendiente, reportado o verificado.');
    }

    if (estadoPago === 'verificado' && !canVerifyLotPayment(actor)) {
      errors.push('Solo la Organizadora Principal puede marcar el Pago Móvil del lote como Verificado.');
    }

    const ref = String(input?.referencia_pago_movil ?? '').trim();
    const monto = String(input?.monto_reportado ?? '').trim();
    const notas = String(input?.notas ?? '').trim();

    if (estadoPago === 'reportado' || estadoPago === 'verificado') {
      if (ref.length < 2) {
        errors.push('Indica la referencia del Pago Móvil único del lote (mínimo 2 caracteres).');
      } else if (ref.length > LIMITS.referencia_pago) {
        errors.push(`La referencia no puede superar ${LIMITS.referencia_pago} caracteres.`);
      }
    } else if (ref.length > LIMITS.referencia_pago) {
      errors.push(`La referencia no puede superar ${LIMITS.referencia_pago} caracteres.`);
    }

    if (monto.length > LIMITS.monto_reportado) {
      errors.push(`El monto reportado no puede superar ${LIMITS.monto_reportado} caracteres.`);
    }
    if (notas.length > LIMITS.notas) {
      errors.push(`Las notas no pueden superar ${LIMITS.notas} caracteres.`);
    }

    if (errors.length > 0) {
      return { ok: false, errors };
    }

    const isPending = estadoPago === 'pendiente';
    return {
      ok: true,
      payload: {
        estado_pago: estadoPago,
        referencia_pago_movil: isPending ? null : ref || null,
        monto_reportado: isPending ? null : monto || null,
        notas: notas || null,
      },
    };
  }

  function computeLotStats(lotesMap, numbersMap, precioTicket) {
    const precio = Number(precioTicket) || 0;
    const lotes = [];
    let asignados = 0;
    let reportados = 0;
    let verificados = 0;
    let totalLiquidado = 0;

    for (let idx = 0; idx < 10; idx += 1) {
      const start = idx * 100;
      const end = start + 99;
      const rangoDefault = `${String(start).padStart(3, '0')}–${String(end).padStart(3, '0')}`;
      const existing = lotesMap instanceof Map ? lotesMap.get(idx) : Array.isArray(lotesMap) ? lotesMap.find((l) => Number(l.lote) === idx) : null;

      let libres = 0;
      let apartados = 0;
      let pagados = 0;
      for (let n = start; n <= end; n += 1) {
        const key = String(n).padStart(3, '0');
        const row = numbersMap instanceof Map ? numbersMap.get(key) : null;
        if (row?.estado === 'apartado') apartados += 1;
        else if (row?.estado === 'pagado') pagados += 1;
        else libres += 1;
      }

      const encargadaNombre = String(existing?.encargada_nombre || '').trim();
      const estadoPago = LOTE_ESTADOS.includes(existing?.estado_pago) ? existing.estado_pago : 'pendiente';
      const recaudado = pagados * precio;
      const metaLote = 100 * precio;

      if (encargadaNombre) asignados += 1;
      if (estadoPago === 'reportado') reportados += 1;
      if (estadoPago === 'verificado') {
        verificados += 1;
        totalLiquidado += metaLote;
      }

      lotes.push({
        lote: idx,
        rango: existing?.rango || rangoDefault,
        encargada_nombre: encargadaNombre,
        encargada_telefono: String(existing?.encargada_telefono || '').trim(),
        estado_pago: estadoPago,
        referencia_pago_movil: String(existing?.referencia_pago_movil || '').trim(),
        monto_reportado: String(existing?.monto_reportado || '').trim(),
        notas: String(existing?.notas || '').trim(),
        reportado_at: existing?.reportado_at || null,
        verificado_at: existing?.verificado_at || null,
        verificado_por: String(existing?.verificado_por || '').trim(),
        libres,
        apartados,
        pagados,
        recaudado,
        metaLote,
      });
    }

    return {
      lotes,
      asignados,
      reportados,
      verificados,
      totalLiquidado,
    };
  }

  function filterBlockTargets(targetList, sourceMap, options = {}) {
    const soloLibres = options.soloLibres !== false;
    const soloSinVendedor = Boolean(options.soloSinVendedor);
    const accion = options.accion === 'liberar' ? 'liberar' : 'asignar';

    const elegibles = [];
    let omitidosEstado = 0;
    let omitidosVendedor = 0;

    for (const num of targetList) {
      const row = sourceMap.get(num) || { numero: num, estado: 'libre', vendedor: '' };
      if (soloLibres && row.estado !== 'libre') {
        omitidosEstado += 1;
        continue;
      }
      if (accion === 'asignar' && soloSinVendedor && row.vendedor) {
        omitidosVendedor += 1;
        continue;
      }
      elegibles.push(row);
    }

    return { elegibles, omitidosEstado, omitidosVendedor };
  }

  function formatCompactRanges(nums) {
    if (!nums || !nums.length) return '';
    const sorted = [...nums].map(Number).sort((a, b) => a - b);
    const segments = [];
    let start = sorted[0];
    let prev = sorted[0];

    for (let i = 1; i <= sorted.length; i += 1) {
      const cur = sorted[i];
      if (cur === prev + 1) {
        prev = cur;
      } else {
        const s = String(start).padStart(3, '0');
        const p = String(prev).padStart(3, '0');
        segments.push(start === prev ? s : `${s}–${p}`);
        start = cur;
        prev = cur;
      }
    }
    return segments.length > 4 ? `${segments.slice(0, 4).join(', ')} (+${segments.length - 4})` : segments.join(', ');
  }

  function computeVendorStats(numbersMap, orderedKeys, precioTicket) {
    const map = new Map();
    let libres = 0;
    let apartados = 0;
    let pagados = 0;

    for (const key of orderedKeys) {
      const row = numbersMap.get(key);
      if (!row) continue;

      if (row.estado === 'libre') libres += 1;
      else if (row.estado === 'apartado') apartados += 1;
      else if (row.estado === 'pagado') pagados += 1;

      const vName = String(row.vendedor || '').trim();
      if (vName) {
        if (!map.has(vName)) {
          map.set(vName, {
            nombre: vName,
            telefono: row.vendedor_telefono || '',
            numeros: [],
            libres: 0,
            apartados: 0,
            pagados: 0,
            porCobrar: 0,
            totalEntregar: 0,
          });
        }
        const entry = map.get(vName);
        if (!entry.telefono && row.vendedor_telefono) {
          entry.telefono = row.vendedor_telefono;
        }
        entry.numeros.push(row.numero);
        if (row.estado === 'libre') entry.libres += 1;
        else if (row.estado === 'apartado') entry.apartados += 1;
        else entry.pagados += 1;
      }
    }

    const precio = Number(precioTicket) || 0;
    const vendors = [...map.values()]
      .map((v) => ({
        ...v,
        porCobrar: v.apartados * precio,
        totalEntregar: v.pagados * precio,
      }))
      .sort((a, b) => b.pagados - a.pagados || b.numeros.length - a.numeros.length || a.nombre.localeCompare(b.nombre, 'es'));

    return { libres, apartados, pagados, vendors };
  }

  function maskPhone(tel) {
    const clean = String(tel || '').trim();
    if (!clean) return '';
    const digits = clean.replace(/[^\d]/g, '');
    if (digits.length <= 4) return '****';
    const prefix = clean.startsWith('+') ? `+${digits.slice(0, 2)}` : '';
    return `${prefix}***${digits.slice(-4)}`;
  }

  function sanitizeCsvCell(value) {
    if (value === null || value === undefined) return '';
    let str = String(value);
    if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(str.trimStart())) {
      str = `'${str}`;
    }
    if (/[",\n\r;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  return Object.freeze({
    ROLES,
    ESTADOS,
    LOTE_ESTADOS,
    LIMITS,
    validatePhone,
    validateCedula,
    parseNumerosInput,
    canEditNumber,
    canAssignBlocks,
    canViewLogs,
    canReportLotPayment,
    canVerifyLotPayment,
    validateNumberUpdate,
    validateLotPaymentUpdate,
    filterBlockTargets,
    formatCompactRanges,
    computeVendorStats,
    computeLotStats,
    maskPhone,
    sanitizeCsvCell,
  });
});
