import { useCallback, useEffect, useRef, useState } from "react";

// Copia automática de todos los datos en un archivo .json del ordenador (Chrome/Edge).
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

/**
 * @param datos   objeto con todos los datos a guardar
 * @param onCargar función que aplica datos leídos de un archivo existente
 * @returns { estado: "sin" | "ok" | "permiso" | "error", nombre, ultima, vincular, reanudar, desvincular }
 */
export function useCopiaArchivo(datos, onCargar) {
  const [handle, setHandle] = useState(null);
  const [estado, setEstado] = useState("sin");
  const [ultima, setUltima] = useState(null);
  const json = JSON.stringify(datos);
  const temporizador = useRef(null);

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

  const escribir = useCallback(async (h, contenido) => {
    try {
      const w = await h.createWritable();
      await w.write(contenido);
      await w.close();
      setUltima(new Date());
      setEstado("ok");
    } catch (err) {
      console.error("Copia automática: no se pudo escribir", err);
      setEstado(err?.name === "NotAllowedError" ? "permiso" : "error");
    }
  }, []);

  // Cada cambio en los datos se guarda en el archivo (agrupando cambios seguidos)
  useEffect(() => {
    if (!handle || estado !== "ok") return undefined;
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => escribir(handle, json), 800);
    return () => clearTimeout(temporizador.current);
  }, [json, handle, estado, escribir]);

  async function vincular(nuevo) {
    try {
      let h;
      if (nuevo) {
        h = await window.showSaveFilePicker({ suggestedName: "horarios-copia.json", types: TIPOS });
      } else {
        [h] = await window.showOpenFilePicker({ types: TIPOS });
        const texto = await (await h.getFile()).text();
        if (texto.trim()) {
          let data = null;
          try {
            data = JSON.parse(texto);
          } catch {
            /* archivo no válido: se sobrescribe si el usuario acepta */
          }
          if (data && Array.isArray(data.empleados)) {
            const cargar = window.confirm(
              `El archivo tiene ${data.empleados.length} empleados y ${(data.turnos || []).length} turnos.\n\n` +
                "Aceptar = cargar los datos del archivo (sustituyen a los de aquí)\n" +
                "Cancelar = guardar en el archivo los datos de aquí"
            );
            if (cargar) onCargar(data);
          } else if (!window.confirm("El archivo no parece una copia de esta app. ¿Sobrescribirlo con los datos de aquí?")) {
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
      setHandle(h);
      setEstado("ok");
      await escribir(h, JSON.stringify(datos));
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
        await escribir(handle, json);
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

  return { estado, nombre: handle?.name || "", ultima, vincular, reanudar, desvincular };
}
