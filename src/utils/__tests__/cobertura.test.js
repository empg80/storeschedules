import { describe, expect, it } from "vitest";
import { calcularCobertura } from "../cobertura";
import { enlaceWhatsApp, textoHorarioSemana } from "../mensajes";
import { nombreFestivoOficial } from "../../data/festivosOficiales";

describe("calcularCobertura", () => {
  const turnos = [
    { empleadoId: "e1", inicio: "10:00", fin: "14:00" },
    { empleadoId: "e2", inicio: "10:00", fin: "14:00" },
    { empleadoId: "e1", inicio: "17:00", fin: "21:00" },
  ];
  it("detecta huecos por debajo del mínimo y los agrupa", () => {
    const { huecos } = calcularCobertura(turnos, { apertura: "10:00", cierre: "21:00", minimo: 2 });
    expect(huecos).toEqual([
      { inicio: "14:00", fin: "17:00", personas: 0 },
      { inicio: "17:00", fin: "21:00", personas: 1 },
    ]);
  });
  it("sin huecos si se cumple el mínimo", () => {
    const { huecos } = calcularCobertura(turnos, { apertura: "10:00", cierre: "14:00", minimo: 2 });
    expect(huecos).toEqual([]);
  });
  it("no cuenta dos veces al mismo empleado", () => {
    const dup = [
      { empleadoId: "e1", inicio: "10:00", fin: "12:00" },
      { empleadoId: "e1", inicio: "11:00", fin: "13:00" },
    ];
    const { tramos } = calcularCobertura(dup, { apertura: "11:00", cierre: "11:30", minimo: 1 });
    expect(tramos[0].personas).toBe(1);
  });
});

describe("mensajes", () => {
  it("genera el horario semanal", () => {
    const dias = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 30 + i));
    const txt = textoHorarioSemana({ id: "e1", nombre: "Ana López" }, dias, {
      turnos: [{ empleadoId: "e1", fecha: "2026-12-01", inicio: "10:00", fin: "14:00" }],
      ausencias: [{ empleadoId: "e1", fecha: "2026-11-30", tipo: "VACACIONES" }],
      festivos: ["2026-12-08"],
      numeroSemana: 49,
    });
    expect(txt).toContain("Hola Ana");
    expect(txt).toContain("Lun 30/11: Vacaciones");
    expect(txt).toContain("Mar 1/12: 10:00–14:00");
    expect(txt).toContain("Dom 6/12: Libre");
  });
  it("añade el prefijo 34 a móviles de 9 cifras", () => {
    expect(enlaceWhatsApp("600 11 22 33", "hola")).toBe("https://wa.me/34600112233?text=hola");
    expect(enlaceWhatsApp("", "hola")).toBe("https://wa.me/?text=hola");
  });
  it("conoce los festivos oficiales", () => {
    expect(nombreFestivoOficial("2027-03-01")).toBe("Día de Andalucía (trasladado)");
    expect(nombreFestivoOficial("2027-03-02")).toBeNull();
  });
});
