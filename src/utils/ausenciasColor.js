// Tipos de ausencia: etiqueta, letra corta y colores en un único sitio.
// "Baja médica" se sustituye por "Ausencia justificada" para no guardar datos
// de salud (categoría especial del RGPD) en el planning.
export const TIPOS_AUSENCIA = {
  VACACIONES: { label: "Vacaciones", letra: "V", chip: "#3f51b5", fondo: "rgba(33, 150, 243, 0.15)" },
  PERMISO: { label: "Permiso", letra: "P", chip: "#ff9800", fondo: "rgba(255, 193, 7, 0.18)" },
  AUSENCIA_JUSTIFICADA: { label: "Ausencia justificada", letra: "J", chip: "#e91e63", fondo: "rgba(244, 67, 54, 0.15)" },
  AUSENCIA_INJUSTIFICADA: { label: "Ausencia injustificada", letra: "A", chip: "#9c27b0", fondo: "rgba(156, 39, 176, 0.15)" },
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
