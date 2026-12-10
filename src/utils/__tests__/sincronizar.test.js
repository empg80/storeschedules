import { describe, expect, it } from "vitest";
import { crearContenido, fusionar, huella, leerContenido, metaVacia, registrarCambios } from "../sincronizar";

const base = () => ({
  empleados: [{ id: "e1", nombre: "Ana" }, { id: "e2", nombre: "Luis" }],
  turnos: [{ id: "t1", empleadoId: "e1", fecha: "2027-01-04", inicio: "10:00", fin: "14:00" }],
  ausencias: [], notas: [], notasDiaGlobal: [], festivos: ["2027-01-06"], plantillas: [], bloqueos: [],
  ajustesTienda: { coberturaMinima: 2 }, personalizacion: { nombre: "ALS" },
});
// Simula un ordenador: datos + meta, y una función para cambiar datos y registrar el cambio
const pc = (datos, meta = metaVacia()) => {
  const r = registrarCambios(datos, meta, 1);
  return { datos, meta: r.meta };
};
const cambiar = (p, fn, t) => {
  const datos = structuredClone(p.datos);
  fn(datos);
  return { datos, meta: registrarCambios(datos, p.meta, t).meta };
};

describe("registrarCambios", () => {
  it("la primera vez los datos existentes cuentan como antiguos (sello 0)", () => {
    const p = pc(base());
    expect(p.meta.sellos["empleados:e1"]).toBe(0);
    expect(p.meta.actualizado).toBe(0);
  });
  it("sella lo cambiado y anota lo borrado", () => {
    const p = cambiar(pc(base()), (d) => {
      d.empleados[0].nombre = "Ana M.";
      d.turnos = [];
    }, 500);
    expect(p.meta.sellos["empleados:e1"]).toBe(500);
    expect(p.meta.sellos["empleados:e2"]).toBe(0);
    expect(p.meta.borrados["turnos:t1"]).toBe(500);
  });
});

describe("fusionar", () => {
  it("junta cambios distintos de los dos ordenadores, también los antiguos", () => {
    let A = pc(base()), B = pc(base());
    B = cambiar(B, (d) => d.turnos.push({ id: "t2", empleadoId: "e2", fecha: "2027-01-05", inicio: "16:00", fin: "20:00" }), 100);
    A = cambiar(A, (d) => d.empleados.push({ id: "e3", nombre: "Marta" }), 900); // más reciente
    const enA = fusionar(A.datos, A.meta, B.datos, B.meta);
    expect(enA.datos.turnos.map((t) => t.id)).toEqual(["t1", "t2"]);
    expect(enA.datos.empleados.map((e) => e.id)).toEqual(["e1", "e2", "e3"]);
    const enB = fusionar(B.datos, B.meta, enA.datos, enA.meta);
    expect(huella(enB.datos)).toBe(huella(enA.datos));
  });
  it("gana el cambio más reciente del mismo elemento", () => {
    let A = pc(base()), B = pc(base());
    A = cambiar(A, (d) => (d.empleados[0].nombre = "Ana A"), 100);
    B = cambiar(B, (d) => (d.empleados[0].nombre = "Ana B"), 200);
    expect(fusionar(A.datos, A.meta, B.datos, B.meta).datos.empleados[0].nombre).toBe("Ana B");
    expect(fusionar(B.datos, B.meta, A.datos, A.meta).datos.empleados[0].nombre).toBe("Ana B");
  });
  it("lo borrado en un ordenador desaparece en el otro (incluidos festivos)", () => {
    let A = pc(base()), B = pc(base());
    A = cambiar(A, (d) => {
      d.turnos = [];
      d.festivos = [];
    }, 300);
    const r = fusionar(B.datos, B.meta, A.datos, A.meta);
    expect(r.datos.turnos).toEqual([]);
    expect(r.datos.festivos).toEqual([]);
  });
  it("un ordenador nuevo con datos por defecto no pisa los ajustes del otro", () => {
    const vacio = { ...base(), empleados: [], turnos: [], festivos: [], ajustesTienda: { coberturaMinima: 1 }, personalizacion: { nombre: "" } };
    let A = pc(base());
    A = cambiar(A, (d) => (d.ajustesTienda.coberturaMinima = 3), 400);
    const B = pc(vacio);
    const r = fusionar(B.datos, B.meta, A.datos, A.meta);
    expect(r.datos.ajustesTienda.coberturaMinima).toBe(3);
    expect(r.datos.personalizacion.nombre).toBe("ALS");
    expect(r.datos.empleados).toHaveLength(2);
  });
  it("el archivo conserva la información de sincronización", () => {
    const A = cambiar(pc(base()), (d) => (d.empleados = []), 50);
    const leido = leerContenido(crearContenido(A.datos, A.meta));
    expect(leido.datos.empleados).toEqual([]);
    expect(leido.meta.borrados["empleados:e1"]).toBe(50);
    expect(leido.datos._sync).toBeUndefined();
  });
  it("lee archivos de copia antiguos (sin _sync)", () => {
    const leido = leerContenido(JSON.stringify(base()));
    expect(leido.meta.sellos).toEqual({});
    expect(leido.datos.empleados).toHaveLength(2);
  });
});
