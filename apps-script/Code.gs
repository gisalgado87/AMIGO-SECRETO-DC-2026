/**
 * Amigo Secreto 2026 · backend en Google Sheets
 *
 * Cómo instalar:
 * 1. Crea una hoja de cálculo nueva en Google Drive.
 * 2. Menú Extensiones > Apps Script. Borra lo que haya y pega este archivo completo.
 * 3. Guarda, luego Implementar > Nueva implementación > Tipo: Aplicación web.
 *    Ejecutar como: Yo. Quién tiene acceso: Cualquier persona.
 * 4. Autoriza los permisos y copia la URL que termina en /exec.
 */

const SHEET_NAME = 'Listas';
const HEADERS = ['id', 'clave', 'nombre', 'area', 'deseo1', 'deseo2', 'deseo3',
  'talla', 'colores', 'gustos', 'no', 'falta', 'actualizado', 'deseo4', 'pin'];
const DAYS = ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-30', '2026-12-01',
  '2026-12-02', '2026-12-03', '2026-12-07', '2026-12-08', '2026-12-09'];
const LIMITS = { nombre: 50, area: 50, deseo: 250, talla: 80, colores: 120, gustos: 500, no: 250 };

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  } else if (sh.getLastColumn() < HEADERS.length) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

// Evita que Sheets interprete textos que empiezan con = + - @ como fórmulas
function safe_(v) {
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

// Sheets convierte "2026-11-25" en fecha: aquí se lee de vuelta como texto
function faltaList_(v) {
  if (v instanceof Date) {
    const tz = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
    v = Utilities.formatDate(v, tz, 'yyyy-MM-dd');
  }
  return String(v == null ? '' : v).replace(/^'/, '').split(',')
    .map(x => x.trim()).filter(x => DAYS.indexOf(x) >= 0);
}

// Se guarda con apóstrofe para que Sheets lo deje como texto
function faltaCell_(list) {
  return list.length ? "'" + list.join(',') : '';
}

// El PIN se guarda cifrado: ni siquiera en la hoja se ve el número
function pinHash_(id, pin) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'amigo2026:' + id + ':' + pin);
  return 'h' + bytes.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
const validPin_ = p => /^\d{4}$/.test(String(p || ''));

function readAll_() {
  const sh = sheet_();
  const values = sh.getDataRange().getValues();
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0]) continue;
    rows.push({ row: i + 1, id: String(r[0]), clave: String(r[1]), data: r });
  }
  return rows;
}

function publicRow_(r) {
  const d = r.data;
  const str = x => String(x == null ? '' : x).replace(/^'/, '');
  return {
    id: str(d[0]), nombre: str(d[2]), area: str(d[3]),
    deseos: [str(d[4]), str(d[5]), str(d[6]), str(d[13])],
    talla: str(d[7]), colores: str(d[8]), gustos: str(d[9]), no: str(d[10]),
    falta: faltaList_(d[11]),
    tienePin: !!str(d[14])
  };
}

function doGet() {
  return json_({ ok: true, v: 2, rows: readAll_().map(publicRow_) });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const sh = sheet_();
    const rows = readAll_();

    // Entrar desde otro celular o compu con el PIN
    if (body.action === 'login') {
      const r = rows.find(x => x.id === String(body.id || ''));
      if (!r || !String(r.data[14] || '')) return json_({ ok: false, error: 'sinpin' });
      const cache = CacheService.getScriptCache();
      const key = 'fallos_' + r.id;
      const fails = Number(cache.get(key) || 0);
      if (fails >= 8) return json_({ ok: false, error: 'espera' });
      if (!validPin_(body.pin) || pinHash_(r.id, String(body.pin)) !== String(r.data[14])) {
        cache.put(key, String(fails + 1), 900);
        return json_({ ok: false, error: 'pin' });
      }
      cache.remove(key);
      return json_({ ok: true, id: r.id, clave: r.clave });
    }

    let mine = null;
    if (body.id) {
      mine = rows.find(r => r.id === String(body.id));
      if (!mine || mine.clave !== String(body.clave || '')) {
        return json_({ ok: false, error: 'clave' });
      }
    }

    if (body.action === 'save') {
      const d = body.data || {};
      const deseos = (Array.isArray(d.deseos) ? d.deseos : []).slice(0, 4);
      const nombre = clean_(d.nombre, LIMITS.nombre);
      if (!nombre) return json_({ ok: false, error: 'nombre' });
      const id = mine ? mine.id : Utilities.getUuid().slice(0, 8);
      const clave = mine ? mine.clave : Math.random().toString(36).slice(2, 8).toUpperCase();
      const falta = mine ? faltaCell_(faltaList_(mine.data[11])) : '';
      const pin = validPin_(d.pin) ? pinHash_(id, String(d.pin)) : (mine ? String(mine.data[14] || '') : '');
      const line = [id, clave, nombre, clean_(d.area, LIMITS.area),
        clean_(deseos[0], LIMITS.deseo), clean_(deseos[1], LIMITS.deseo), clean_(deseos[2], LIMITS.deseo),
        clean_(d.talla, LIMITS.talla), clean_(d.colores, LIMITS.colores),
        clean_(d.gustos, LIMITS.gustos), clean_(d.no, LIMITS.no), falta, new Date(),
        clean_(deseos[3], LIMITS.deseo), pin]
        .map((v, i) => ((i >= 2 && i <= 10) || i === 13) ? safe_(v) : v);
      if (mine) sh.getRange(mine.row, 1, 1, line.length).setValues([line]);
      else sh.appendRow(line);
      return json_({ ok: true, id: id, clave: clave });
    }

    if (body.action === 'falta') {
      if (!mine) return json_({ ok: false, error: 'clave' });
      const falta = (Array.isArray(body.falta) ? body.falta : [])
        .map(String).filter(x => DAYS.indexOf(x) >= 0);
      sh.getRange(mine.row, 12, 1, 2).setValues([[faltaCell_(falta), new Date()]]);
      return json_({ ok: true });
    }

    if (body.action === 'check') {
      return json_({ ok: !!mine });
    }

    return json_({ ok: false, error: 'accion' });
  } catch (err) {
    return json_({ ok: false, error: 'servidor' });
  } finally {
    lock.releaseLock();
  }
}
