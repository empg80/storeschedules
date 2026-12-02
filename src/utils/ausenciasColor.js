// Tipos de ausencia: etiqueta, letra corta y colores (apagados, suaves para la vista) en un único sitio.
// "Baja médica" se sustituye por "Ausencia justificada" para no guardar datos
// de salud (categoría especial del RGPD) en el planning.
export const TIPOS_AUSENCIA = {
  VACACIONES: { label: "Vacaciones", letra: "V", chip: "#5b7fa6", fondo: "rgba(91, 127, 166, 0.14)" },
  PERMISO: { label: "Permiso", letra: "P", chip: "#b8894a", fondo: "rgba(184, 137, 74, 0.15)" },
  AUSENCIA_JUSTIFICADA: { label: "Ausencia justificada", letra: "J", chip: "#ad6676", fondo: "rgba(173, 102, 118, 0.14)" },
  AUSENCIA_INJUSTIFICADA: { label: "Ausencia injustificada", letra: "A", chip: "#82689c", fondo: "rgba(130, 104, 156, 0.14)" },
};

const info = (tipo) => TIPOS_AUSENCIA[tipo] || { label: tipo, letra: "?", chip: "#9e9e9e", fondo: "transparent" };

export const etiquetaAusencia = (tipo) => info(tipo).label;
export const letraAusencia = (tipo) => info(tipo).letra;
export const colorChipAusencia = (tipo) => info(tipo).chip;
export const colorFondoAusencia = (tipo) => info(tipo).fondo;

/** Convierte datos antiguos (BAJA_MEDICA) al tipo nuevo. */
export function migrarAusencias(lista) {
  return lista.map((a) => (a.tipo === "BAJA_MEDICA" ? { ...a, tipo: "AUSENCIA_JUSTIFICADA" } : a));
}
