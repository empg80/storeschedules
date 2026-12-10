// Sincronización entre ordenadores a través del archivo de copia (p. ej. en Google Drive).
// Cada elemento (empleado, turno, ausencia…) lleva la hora de su último cambio y los borrados
// quedan anotados. Al leer el archivo se juntan los datos de los dos ordenadores en vez de pisarse.

export const LISTAS = ["empleados", "turnos", "ausencias", "notas", "notasDiaGlobal", "festivos", "plantillas", "bloqueos"];
export const OBJETOS = ["ajustesTienda", "personalizacion"];

/** Clave estable de un elemento: su id; la fecha para las notas del día; el propio valor para los festivos. */
export const claveItem = (x) => (typeof x === "string" ? x : x?.id ?? x?.fecha ?? JSON.stringify(x));
const firma = (x) => JSON.stringify(x);

export function metaVacia() {
  return { sellos: {}, borrados: {}, firmas: {}, actualizado: 0, iniciada: false };
}

/** Firma de cada elemento: «lista:clave» → JSON. */
export function firmasDe(datos) {
  const f = {};
  LISTAS.forEach((c) => (Array.isArray(datos[c]) ? datos[c] : []).forEach((it) => (f[`${c}:${claveItem(it)}`] = firma(it))));
  OBJETOS.forEach((c) => {
    if (datos[c] && typeof datos[c] === "object") f[c] = firma(datos[c]);
  });
  return f;
}

/**
 * Compara los datos con la última versión conocida y apunta qué ha cambiado y qué se ha borrado.
 * La primera vez los datos existentes cuentan como «antiguos» (sello 0): así un ordenador nuevo,
 * con los datos por defecto, no pisa los del otro.
 */
export function registrarCambios(datos, meta, ahora = Date.now()) {
  const sello = meta.iniciada ? ahora : 0;
  const firmas = firmasDe(datos);
  const sellos = { ...meta.sellos };
  const borrados = { ...meta.borrados };
  let cambio = false;
  for (const [k, f] of Object.entries(firmas)) {
    if (meta.firmas[k] !== f) {
      sellos[k] = sello;
      delete borrados[k];
      cambio = true;
    }
  }
  for (const k of Object.keys(meta.firmas)) {
    if (!(k in firmas)) {
      borrados[k] = ahora;
      delete sellos[k];
      cambio = true;
    }
  }
  return {
    meta: { sellos, borrados, firmas, actualizado: cambio && meta.iniciada ? ahora : meta.actualizado, iniciada: true },
    cambio: cambio && meta.iniciada,
  };
}

/**
 * Junta los datos de aquí con los del archivo. En empate gana el archivo.
 * @returns {{datos, meta}}
 */
export function fusionar(local, metaL, remoto, metaR) {
  const sL = metaL.sellos || {}, sR = metaR.sellos || {};
  const borrados = { ...(metaL.borrados || {}) };
  Object.entries(metaR.borrados || {}).forEach(([k, t]) => (borrados[k] = Math.max(borrados[k] || 0, t)));
  const sellos = {};
  const datos = { ...local };

  const elegir = (k, itL, itR) => {
    const a = sL[k] ?? 0, b = sR[k] ?? 0;
    let it, s;
    if (itL === undefined) [it, s] = [itR, b];
    else if (itR === undefined) [it, s] = [itL, a];
    else [it, s] = b >= a ? [itR, b] : [itL, a];
    if (k in borrados && borrados[k] >= s) return undefined;
    sellos[k] = s;
    return it;
  };

  LISTAS.forEach((c) => {
    const L = Array.isArray(local[c]) ? local[c] : [];
    const R = Array.isArray(remoto[c]) ? remoto[c] : [];
    const mR = new Map(R.map((it) => [`${c}:${claveItem(it)}`, it]));
    const vistos = new Set();
    const res = [];
    // Se respeta el orden de aquí y se añade al final lo que solo está en el archivo
    L.forEach((it) => {
      const k = `${c}:${claveItem(it)}`;
      if (vistos.has(k)) return;
      vistos.add(k);
      const x = elegir(k, it, mR.get(k));
      if (x !== undefined) res.push(x);
    });
    R.forEach((it) => {
      const k = `${c}:${claveItem(it)}`;
      if (vistos.has(k)) return;
      vistos.add(k);
      const x = elegir(k, undefined, it);
      if (x !== undefined) res.push(x);
    });
    datos[c] = res;
  });
  OBJETOS.forEach((c) => {
    const x = elegir(c, local[c] ?? undefined, remoto[c] ?? undefined);
    if (x !== undefined) datos[c] = x;
  });

  return {
    datos,
    meta: {
      sellos,
      borrados,
      firmas: firmasDe(datos),
      actualizado: Math.max(metaL.actualizado || 0, metaR.actualizado || 0),
      iniciada: true,
    },
  };
}

/** Resumen del contenido que no depende del orden: sirve para saber si dos versiones son iguales. */
export const huella = (datos) => JSON.stringify(Object.entries(firmasDe(datos)).sort());

/** Separa los datos y la información de sincronización de un archivo leído. */
export function leerContenido(texto) {
  const obj = JSON.parse(texto);
  const { _sync, ...datos } = obj || {};
  return {
    datos,
    meta: { sellos: _sync?.sellos || {}, borrados: _sync?.borrados || {}, actualizado: _sync?.actualizado || 0 },
  };
}

export function crearContenido(datos, meta) {
  return JSON.stringify({ ...datos, _sync: { sellos: meta.sellos, borrados: meta.borrados, actualizado: meta.actualizado } });
}
