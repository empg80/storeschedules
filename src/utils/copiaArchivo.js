import { useCallback, useEffect, useRef, useState } from "react";
import { crearContenido, fusionar, huella, leerContenido, metaVacia, registrarCambios } from "./sincronizar";

// Copia automática de todos los datos en un archivo .json del ordenador (Chrome/Edge),
// que además sirve para usar la app en varios ordenadores (archivo en Google Drive…).
// El "permiso" del archivo se guarda en IndexedDB; el navegador puede pedir confirmarlo
// de nuevo al abrir la app otro día.

const DB = "storeschedules-copia";
const CLAVE_HANDLE = "archivo";
const CLAVE_ULTIMA_DESCARGA = "ultimaCopiaDescargada";

export const soportaArchivo = typeof window !== "undefined" && "showSaveFilePicker" in window;

function idb(modo, fn) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("kv");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      try {
        const tx = req.result.transaction("kv", modo);
        const r = fn(tx.objectStore("kv"));
        tx.oncomplete = () => resolve(r?.result);
        tx.onerror = () => reject(tx.error);
      } catch (err) {
        reject(err); // p. ej. un valor que no se puede guardar
      }
    };
  });
}
const idbGet = (k) => idb("readonly", (s) => s.get(k));
const idbSet = (k, v) => idb("readwrite", (s) => s.put(v, k));
const idbDel = (k) => idb("readwrite", (s) => s.delete(k));

export function marcarDescarga() {
  try {
    localStorage.setItem(CLAVE_ULTIMA_DESCARGA, String(Date.now()));
  } catch {
    /* sin almacenamiento: no pasa nada */
  }
}
export function ultimaDescarga() {
  return Number(localStorage.getItem(CLAVE_ULTIMA_DESCARGA)) || 0;
}

const TIPOS = [{ description: "Copia de horarios", accept: { "application/json": [".json"] } }];

const CLAVE_META = "sync-meta";
function leerMeta() {
  try {
    const m = JSON.parse(localStorage.getItem(CLAVE_META) || "null");
    if (m && typeof m === "object" && m.firmas) return { ...metaVacia(), ...m };
  } catch {
    /* dato dañado: se empieza de cero */
  }
  return metaVacia();
}
function guardarMeta(m) {
  try {
    localStorage.setItem(CLAVE_META, JSON.stringify(m));
  } catch (err) {
    console.warn("No se pudo guardar la información de sincronización", err);
  }
}

/**
 * Copia automática en archivo + sincronización entre ordenadores.
 * Si el archivo está en una carpeta compartida (Google Drive…), cada ordenador lo lee cada 20 s,
 * junta los cambios del otro con los suyos y vuelve a escribirlo.
 *
 * @param datos   objeto con todos los datos a guardar
 * @param onCargar función que aplica en la app los datos juntados
 * @returns { estado: "sin" | "ok" | "permiso" | "error", nombre, ultima, vincular, reanudar, desvincular, sincronizar }
 */
export function useCopiaArchivo(datos, onCargar) {
  const [handle, setHandle] = useState(null);
  const [estado, setEstado] = useState("sin");
  const [ultima, setUltima] = useState(null);
  const json = JSON.stringify(datos);
  const temporizador = useRef(null);
  const meta = useRef(null);
  const datosRef = useRef(datos);
  const onCargarRef = useRef(onCargar);
  const cola = useRef(Promise.resolve());
  const textoArchivo = useRef(null); // contenido del archivo tal como lo leímos o escribimos por última vez
  const pendiente = useRef(false); // hay cambios de aquí que aún no están en el archivo

  useEffect(() => {
    datosRef.current = datos;
    onCargarRef.current = onCargar;
  });

  // Apuntar qué ha cambiado (aunque no haya archivo vinculado, para poder juntarlo después)
  useEffect(() => {
    if (!meta.current) meta.current = leerMeta();
    const r = registrarCambios(JSON.parse(json), meta.current);
    meta.current = r.meta;
    guardarMeta(r.meta);
    if (r.cambio) pendiente.current = true;
  }, [json]);

  // Al arrancar: recuperar el archivo vinculado y comprobar el permiso
  useEffect(() => {
    if (!soportaArchivo) return;
    idbGet(CLAVE_HANDLE)
      .then(async (h) => {
        if (!h) return;
        setHandle(h);
        const p = await h.queryPermission({ mode: "readwrite" });
        setEstado(p === "granted" ? "ok" : "permiso");
      })
      .catch(() => {});
  }, []);

  /** Lee el archivo, junta lo que haya cambiado en el otro ordenador y escribe si hace falta. */
  const sincronizarCon = useCallback((h, forzarEscritura = false) => {
    cola.current = cola.current.then(async () => {
      try {
        if (!meta.current) meta.current = leerMeta();
        let escribirlo = forzarEscritura || pendiente.current;
        const texto = await (await h.getFile()).text();
        if (texto.trim()) {
          let leido = null;
          try {
            leido = leerContenido(texto);
          } catch {
            // Puede que Drive lo esté descargando a medias: se reintenta en la próxima revisión (20 s)
            return;
          }
          if (Array.isArray(leido.datos.empleados) && texto !== textoArchivo.current) {
            const r = fusionar(datosRef.current, meta.current, leido.datos, leido.meta);
            const cambiaAqui = huella(r.datos) !== huella(datosRef.current);
            meta.current = r.meta;
            guardarMeta(r.meta);
            textoArchivo.current = texto;
            if (cambiaAqui) {
              datosRef.current = r.datos;
              onCargarRef.current(r.datos);
            }
            if (huella(r.datos) !== huella(leido.datos)) escribirlo = true;
          }
        } else {
          escribirlo = true;
        }
        if (escribirlo) {
          const w = await h.createWritable();
          const contenido = crearContenido(datosRef.current, meta.current);
          await w.write(contenido);
          await w.close();
          textoArchivo.current = contenido;
          pendiente.current = false;
          setUltima(new Date());
        }
        setEstado("ok");
      } catch (err) {
        console.error("Copia automática: no se pudo sincronizar", err);
        setEstado(err?.name === "NotAllowedError" ? "permiso" : "error");
      }
    });
    return cola.current;
  }, []);

  // Cada cambio en los datos se guarda en el archivo (agrupando cambios seguidos)
  useEffect(() => {
    if (!handle || estado !== "ok") return undefined;
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => sincronizarCon(handle), 800);
    return () => clearTimeout(temporizador.current);
  }, [json, handle, estado, sincronizarCon]);

  // Mirar el archivo cada 20 s y al volver a la ventana, por si el otro ordenador ha cambiado algo
  useEffect(() => {
    if (!handle || estado !== "ok") return undefined;
    const mirar = () => {
      if (document.visibilityState === "visible") sincronizarCon(handle);
    };
    const id = setInterval(mirar, 20000);
    window.addEventListener("focus", mirar);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", mirar);
    };
  }, [handle, estado, sincronizarCon]);

  async function vincular(nuevo) {
    try {
      let h;
      if (nuevo) {
        h = await window.showSaveFilePicker({ suggestedName: "horarios-copia.json", types: TIPOS });
      } else {
        [h] = await window.showOpenFilePicker({ types: TIPOS });
        const texto = await (await h.getFile()).text();
        if (texto.trim()) {
          let valido = false;
          try {
            valido = Array.isArray(leerContenido(texto).datos.empleados);
          } catch {
            /* archivo no válido */
          }
          if (!valido && !window.confirm("El archivo no parece una copia de esta app. ¿Sobrescribirlo con los datos de aquí?")) {
            return;
          }
        }
        const p = await h.requestPermission({ mode: "readwrite" });
        if (p !== "granted") return;
      }
      try {
        await idbSet(CLAVE_HANDLE, h);
      } catch (err) {
        // Si el navegador no deja recordar el archivo, la copia funciona igual en esta sesión
        console.warn("No se pudo recordar el archivo de copia", err);
      }
      textoArchivo.current = null;
      setHandle(h);
      setEstado("ok");
      // Archivo existente: se juntan sus datos con los de aquí (no se pierde nada de ninguno)
      await sincronizarCon(h, true);
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error(err);
        alert("No se pudo vincular el archivo: " + err.message);
      }
    }
  }

  async function reanudar() {
    if (!handle) return;
    try {
      const p = await handle.requestPermission({ mode: "readwrite" });
      if (p === "granted") {
        setEstado("ok");
        await sincronizarCon(handle, true);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function desvincular() {
    await idbDel(CLAVE_HANDLE).catch(() => {});
    setHandle(null);
    setEstado("sin");
    setUltima(null);
  }

  return {
    estado,
    nombre: handle?.name || "",
    ultima,
    vincular,
    reanudar,
    desvincular,
    sincronizar: () => handle && sincronizarCon(handle),
  };
}
