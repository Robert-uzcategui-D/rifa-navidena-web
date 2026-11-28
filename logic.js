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
    CLIENTE: 'cliente',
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
    if (actor.rol === ROLES.CLIENTE) {
      return {
        allowed: false,
        needsTeamKey: true,
        reason: 'Ingresa la Clave de Equipo para vender o apartar este número.',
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

  function sanitizeExcelText(value) {
    if (value === null || value === undefined) return '';
    let str = String(value).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
    if (/^[=+\-@\t\r]/.test(str) || /^[=+\-@]/.test(str.trimStart())) {
      str = `'${str}`;
    }
    return str;
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function excelColName(indexZeroBased) {
    let n = indexZeroBased + 1;
    let name = '';
    while (n > 0) {
      const rem = (n - 1) % 26;
      name = String.fromCharCode(65 + rem) + name;
      n = Math.floor((n - 1) / 26);
    }
    return name;
  }

  function sanitizeSheetName(raw, usedNames) {
    let base = String(raw || 'Hoja')
      .replace(/[:\\/?*\[\]]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Hoja';
    if (base.length > 31) base = base.slice(0, 31).trim();
    let candidate = base;
    let suffix = 2;
    while (usedNames.has(candidate.toLowerCase())) {
      const tag = ` (${suffix})`;
      candidate = `${base.slice(0, Math.max(1, 31 - tag.length))}${tag}`;
      suffix += 1;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
  }

  const CRC32_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
      let c = i;
      for (let k = 0; k < 8; k += 1) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function createStoredZip(entries) {
    const encoder = new TextEncoder();
    const prepared = entries.map((entry) => {
      const nameBytes = encoder.encode(entry.name);
      const dataBytes = entry.data instanceof Uint8Array ? entry.data : encoder.encode(String(entry.data));
      return {
        nameBytes,
        dataBytes,
        crc: crc32(dataBytes),
        offset: 0,
      };
    });

    let localTotal = 0;
    let cdTotal = 0;
    for (const item of prepared) {
      item.offset = localTotal;
      localTotal += 30 + item.nameBytes.length + item.dataBytes.length;
      cdTotal += 46 + item.nameBytes.length;
    }

    const totalSize = localTotal + cdTotal + 22;
    const out = new Uint8Array(totalSize);
    const view = new DataView(out.buffer);
    let pos = 0;

    for (const item of prepared) {
      view.setUint32(pos, 0x04034b50, true);
      view.setUint16(pos + 4, 20, true);
      view.setUint16(pos + 6, 0x0800, true);
      view.setUint16(pos + 8, 0, true);
      view.setUint16(pos + 10, 0, true);
      view.setUint16(pos + 12, 0x5421, true);
      view.setUint32(pos + 14, item.crc, true);
      view.setUint32(pos + 18, item.dataBytes.length, true);
      view.setUint32(pos + 22, item.dataBytes.length, true);
      view.setUint16(pos + 26, item.nameBytes.length, true);
      view.setUint16(pos + 28, 0, true);
      out.set(item.nameBytes, pos + 30);
      out.set(item.dataBytes, pos + 30 + item.nameBytes.length);
      pos += 30 + item.nameBytes.length + item.dataBytes.length;
    }

    const cdOffset = pos;
    for (const item of prepared) {
      view.setUint32(pos, 0x02014b50, true);
      view.setUint16(pos + 4, 20, true);
      view.setUint16(pos + 6, 20, true);
      view.setUint16(pos + 8, 0x0800, true);
      view.setUint16(pos + 10, 0, true);
      view.setUint16(pos + 12, 0, true);
      view.setUint16(pos + 14, 0x5421, true);
      view.setUint32(pos + 16, item.crc, true);
      view.setUint32(pos + 20, item.dataBytes.length, true);
      view.setUint32(pos + 24, item.dataBytes.length, true);
      view.setUint16(pos + 28, item.nameBytes.length, true);
      view.setUint16(pos + 30, 0, true);
      view.setUint16(pos + 32, 0, true);
      view.setUint16(pos + 34, 0, true);
      view.setUint16(pos + 36, 0, true);
      view.setUint32(pos + 38, 0, true);
      view.setUint32(pos + 42, item.offset, true);
      out.set(item.nameBytes, pos + 46);
      pos += 46 + item.nameBytes.length;
    }

    view.setUint32(pos, 0x06054b50, true);
    view.setUint16(pos + 4, 0, true);
    view.setUint16(pos + 6, 0, true);
    view.setUint16(pos + 8, prepared.length, true);
    view.setUint16(pos + 10, prepared.length, true);
    view.setUint32(pos + 12, cdTotal, true);
    view.setUint32(pos + 16, cdOffset, true);
    view.setUint16(pos + 20, 0, true);

    return out;
  }

  function buildWorksheetXml(sheet) {
    const rows = Array.isArray(sheet?.rows) ? sheet.rows : [];
    const maxCols = Math.max(
      1,
      rows.reduce((acc, r) => (Array.isArray(r) && r.length > acc ? r.length : acc), 0)
    );
    const colWidths = Array.from({ length: maxCols }, (_, cIdx) => {
      const explicit = Number(sheet?.colWidths?.[cIdx]);
      if (Number.isFinite(explicit) && explicit > 0) return explicit;
      let maxLen = 10;
      for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
        const val = rows[rIdx]?.[cIdx];
        if (val !== null && val !== undefined) {
          const len = String(val).length;
          if (len > maxLen) maxLen = len;
        }
      }
      return Math.min(44, Math.max(10, maxLen + 4));
    });

    const colsXml = colWidths
      .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
      .join('');

    const rowsXml = [];
    for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
      const row = Array.isArray(rows[rIdx]) ? rows[rIdx] : [];
      const rowNum = rIdx + 1;
      const defaultStyle = rIdx === 0 ? 1 : (Number.isInteger(sheet?.rowStyles?.[rIdx]) ? sheet.rowStyles[rIdx] : 0);
      const cellsXml = [];
      for (let cIdx = 0; cIdx < row.length; cIdx += 1) {
        const val = row[cIdx];
        const cellRef = `${excelColName(cIdx)}${rowNum}`;
        if (typeof val === 'number' && Number.isFinite(val)) {
          cellsXml.push(`<c r="${cellRef}" s="${defaultStyle}"><v>${val}</v></c>`);
        } else {
          const safe = escapeXml(sanitizeExcelText(val));
          cellsXml.push(`<c r="${cellRef}" t="inlineStr" s="${defaultStyle}"><is><t xml:space="preserve">${safe}</t></is></c>`);
        }
      }
      rowsXml.push(`<row r="${rowNum}">${cellsXml.join('')}</row>`);
    }

    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
      `<cols>${colsXml}</cols>`,
      `<sheetData>${rowsXml.join('')}</sheetData>`,
      '</worksheet>',
    ].join('');
  }

  function buildStylesXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
      '<fonts count="2">',
      '<font><sz val="11"/><color rgb="FF1F2937"/><name val="Calibri"/></font>',
      '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>',
      '</fonts>',
      '<fills count="5">',
      '<fill><patternFill patternType="none"/></fill>',
      '<fill><patternFill patternType="gray125"/></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FF7C0F1E"/><bgColor indexed="64"/></patternFill></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FFECFDF3"/><bgColor indexed="64"/></patternFill></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FFFEF9C3"/><bgColor indexed="64"/></patternFill></fill>',
      '</fills>',
      '<borders count="2">',
      '<border><left/><right/><top/><bottom/><diagonal/></border>',
      '<border>',
      '<left style="thin"><color rgb="FFD6C8AF"/></left>',
      '<right style="thin"><color rgb="FFD6C8AF"/></right>',
      '<top style="thin"><color rgb="FFD6C8AF"/></top>',
      '<bottom style="thin"><color rgb="FFD6C8AF"/></bottom>',
      '<diagonal/>',
      '</border>',
      '</borders>',
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
      '<cellXfs count="5">',
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>',
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>',
      '<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1"/>',
      '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1"/>',
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>',
      '</cellXfs>',
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
      '<dxfs count="0"/>',
      '<tableStyles count="0" defaultTableStyle="TableStyleMedium2" defaultPivotStyle="PivotStyleLight16"/>',
      '</styleSheet>',
    ].join('');
  }

  function buildXlsxBytes(sheets) {
    const safeSheets = Array.isArray(sheets) && sheets.length ? sheets : [{ name: 'Rifa', rows: [['Sin datos']] }];
    const usedNames = new Set();
    const normalized = safeSheets.map((s, idx) => ({
      name: sanitizeSheetName(s?.name || `Hoja ${idx + 1}`, usedNames),
      rows: Array.isArray(s?.rows) ? s.rows : [],
      colWidths: s?.colWidths,
      rowStyles: s?.rowStyles,
    }));

    const overridesXml = normalized
      .map(
        (_, i) =>
          `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      )
      .join('');

    const contentTypesXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
      overridesXml,
      '</Types>',
    ].join('');

    const rootRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
      '</Relationships>',
    ].join('');

    const sheetsXml = normalized
      .map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join('');

    const workbookXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
      `<sheets>${sheetsXml}</sheets>`,
      '</workbook>',
    ].join('');

    const workbookRelsXml = [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      normalized
        .map(
          (_, i) =>
            `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
        )
        .join(''),
      `<Relationship Id="rId${normalized.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
      '</Relationships>',
    ].join('');

    const entries = [
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'xl/workbook.xml', data: workbookXml },
      { name: 'xl/_rels/workbook.xml.rels', data: workbookRelsXml },
      { name: 'xl/styles.xml', data: buildStylesXml() },
      ...normalized.map((sheet, i) => ({
        name: `xl/worksheets/sheet${i + 1}.xml`,
        data: buildWorksheetXml(sheet),
      })),
    ];

    return createStoredZip(entries);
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
    sanitizeExcelText,
    buildXlsxBytes,
  });
});
