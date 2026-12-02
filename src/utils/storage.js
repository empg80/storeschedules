import { useEffect, useState } from "react";

/** Lee un array de localStorage sin romper la app si el dato está dañado. */
export function leerLista(clave) {
  try {
    const parsed = JSON.parse(localStorage.getItem(clave) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn(`Dato dañado en "${clave}", se ignora.`, err);
    return [];
  }
}

/** useState que se guarda solo en localStorage. `migrar` adapta datos antiguos al cargar. */
export function usePersistentList(clave, migrar = (x) => x) {
  const [valor, setValor] = useState(() => migrar(leerLista(clave)));
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (err) {
      console.error(`No se pudo guardar "${clave}"`, err);
    }
  }, [clave, valor]);
  return [valor, setValor];
}

/** Como usePersistentList pero para un objeto de ajustes; se mezcla con los valores por defecto. */
export function usePersistentObject(clave, defecto) {
  const [valor, setValor] = useState(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(clave) ?? "null");
      return guardado && typeof guardado === "object" && !Array.isArray(guardado) ? { ...defecto, ...guardado } : defecto;
    } catch {
      return defecto;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
    } catch (err) {
      console.error(`No se pudo guardar "${clave}"`, err);
    }
  }, [clave, valor]);
  return [valor, setValor];
}
