// Festivos oficiales que se pueden cargar con un clic en la pestaña Festivos.
// Fuentes:
// - Andalucía 2027: Decreto 84/2026, de 29 de abril (BOJA nº 84, 5/5/2026).
//   28 de febrero y 15 de agosto caen en domingo y se trasladan al lunes.
// - Sevilla capital 2027: propuesta del Ayuntamiento (miércoles de Feria y Corpus);
//   pendiente de la resolución de fiestas locales en el BOJA. Comprobar antes de usar.
export const FESTIVOS_OFICIALES = [
  {
    id: "andalucia-2027",
    nombre: "Andalucía 2027 (nacionales y autonómicos)",
    nota: "Decreto 84/2026 (BOJA 5/5/2026)",
    dias: [
      { fecha: "2027-01-01", nombre: "Año Nuevo" },
      { fecha: "2027-01-06", nombre: "Epifanía del Señor" },
      { fecha: "2027-03-01", nombre: "Día de Andalucía (trasladado)" },
      { fecha: "2027-03-25", nombre: "Jueves Santo" },
      { fecha: "2027-03-26", nombre: "Viernes Santo" },
      { fecha: "2027-05-01", nombre: "Fiesta del Trabajo" },
      { fecha: "2027-08-16", nombre: "Asunción de la Virgen (trasladado)" },
      { fecha: "2027-10-12", nombre: "Fiesta Nacional de España" },
      { fecha: "2027-11-01", nombre: "Todos los Santos" },
      { fecha: "2027-12-06", nombre: "Día de la Constitución" },
      { fecha: "2027-12-08", nombre: "Inmaculada Concepción" },
      { fecha: "2027-12-25", nombre: "Natividad del Señor" },
    ],
  },
  {
    id: "sevilla-2027",
    nombre: "Sevilla capital 2027 (locales)",
    nota: "Propuesta del Ayuntamiento, pendiente de publicación oficial",
    dias: [
      { fecha: "2027-04-14", nombre: "Miércoles de Feria (Sevilla)" },
      { fecha: "2027-05-27", nombre: "Corpus Christi (Sevilla)" },
    ],
  },
];

/** Nombre del festivo oficial de una fecha, si lo hay. */
export function nombreFestivoOficial(fechaISO) {
  for (const grupo of FESTIVOS_OFICIALES) {
    const d = grupo.dias.find((x) => x.fecha === fechaISO);
    if (d) return d.nombre;
  }
  return null;
}
