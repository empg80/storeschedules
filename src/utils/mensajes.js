import { formatoFechaISO } from "./fechas";
import { etiquetaAusencia } from "./ausenciasColor";

const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

/** Texto del horario semanal de un empleado, listo para enviar por WhatsApp. */
export function textoHorarioSemana(emp, diasSemana, { turnos, ausencias, festivos, numeroSemana }) {
  const fmt = (d) => d.toLocaleDateString("es-ES", { day: "numeric", month: "numeric" });
  const lineas = diasSemana.map((d, i) => {
    const iso = formatoFechaISO(d);
    const aus = ausencias.find((a) => a.empleadoId === emp.id && a.fecha === iso);
    const ts = turnos
      .filter((t) => t.empleadoId === emp.id && t.fecha === iso)
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
    let valor = "Libre";
    if (festivos.includes(iso)) valor = "Festivo";
    else if (aus) valor = etiquetaAusencia(aus.tipo);
    else if (ts.length) valor = ts.map((t) => `${t.inicio}–${t.fin}`).join(" y ");
    return `${DIAS[i]} ${fmt(d)}: ${valor}`;
  });
  const nombre = (emp.nombre || "").split(" ")[0];
  return `Hola ${nombre}, este es tu horario de la semana ${numeroSemana} (${fmt(diasSemana[0])} al ${fmt(diasSemana[6])}):\n\n${lineas.join("\n")}`;
}

/** Enlace de WhatsApp. Sin teléfono, WhatsApp deja elegir el contacto. */
export function enlaceWhatsApp(telefono, texto) {
  let num = String(telefono || "").replace(/\D/g, "");
  if (num.startsWith("00")) num = num.slice(2);
  if (num.length === 9) num = "34" + num; // móvil español sin prefijo
  return `https://wa.me/${num}?text=${encodeURIComponent(texto)}`;
}
