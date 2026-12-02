import { useState } from "react";
import { isoDesdePartes as formatoFechaISO } from "./utils/fechas";
import {
  TIPOS_AUSENCIA,
  colorChipAusencia,
  colorFondoAusencia,
  etiquetaAusencia,
} from "./utils/ausenciasColor";

function AusenciasTab({ empleados, ausencias, setAusencias }) {
  const [empleadoId, setEmpleadoId] = useState("");
  const [mes, setMes] = useState(new Date().getMonth());
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [tipo, setTipo] = useState("VACACIONES");

  // Clic en un día: si no hay ausencia se crea; si es del mismo tipo se quita;
  // si es de otro tipo se cambia al tipo seleccionado.
  function toggleAusencia(fechaISO) {
    if (!empleadoId) return;
    setAusencias((prev) => {
      const existente = prev.find((a) => a.empleadoId === empleadoId && a.fecha === fechaISO);
      if (!existente) {
        return [...prev, { id: crypto.randomUUID(), empleadoId, fecha: fechaISO, tipo }];
      }
      if (existente.tipo === tipo) return prev.filter((a) => a.id !== existente.id);
      return prev.map((a) => (a.id === existente.id ? { ...a, tipo } : a));
    });
  }

  function construirDiasMes() {
    const primerDia = new Date(anio, mes, 1);
    const ultimoDia = new Date(anio, mes + 1, 0);
    const numDias = ultimoDia.getDate();


    let offset = primerDia.getDay() - 1; // 0=Dom,1=Lun...
    if (offset < 0) offset = 6;


    const semanas = [];
    let diaActual = 1;
    for (let fila = 0; fila < 6; fila++) {
      const filaDias = [];
      for (let col = 0; col < 7; col++) {
        if ((fila === 0 && col < offset) || diaActual > numDias) {
          filaDias.push(null);
        } else {
          filaDias.push(diaActual);
          diaActual++;
        }
      }
      semanas.push(filaDias);
      if (diaActual > numDias) break;
    }
    return semanas;
  }


  const semanas = construirDiasMes();

  return (
    <section className="app-tab">
       
      <h2>Vacaciones / Ausencias</h2>


      {/* Controles */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 15,
          alignItems: "flex-end",
          background: "#fafafa",
          padding: 10,
          borderRadius: 4,
        }}
      >
        <label style={{ display: "flex", flexDirection: "column" }}>
          Empleado
          <select
            value={empleadoId}
            onChange={(e) => setEmpleadoId(e.target.value)}
            style={{ marginTop: 4, padding: 6 }}
          >
            <option value="">Selecciona...</option>
            {empleados.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nombre}
              </option>
            ))}
          </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column" }}>
        Tipo
        <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            style={{ marginTop: 4, padding: 6 }}
        >
            {Object.entries(TIPOS_AUSENCIA).map(([clave, t]) => (
              <option key={clave} value={clave}>
                {t.label}
              </option>
            ))}
        </select>
        </label>

        <label style={{ display: "flex", flexDirection: "column" }}>
          Mes
          <select
            value={mes}
            onChange={(e) => setMes(Number(e.target.value))}
            style={{ marginTop: 4, padding: 6 }}
          >
            {[
              "Enero",
              "Febrero",
              "Marzo",
              "Abril",
              "Mayo",
              "Junio",
              "Julio",
              "Agosto",
              "Septiembre",
              "Octubre",
              "Noviembre",
              "Diciembre",
            ].map((nombre, index) => (
              <option key={index} value={index}>
                {nombre}
              </option>
            ))}
          </select>
        </label>


        <label style={{ display: "flex", flexDirection: "column" }}>
          Año
          <input
            type="number"
            value={anio}
            onChange={(e) => setAnio(Number(e.target.value))}
            style={{ marginTop: 4, padding: 6, width: 100 }}
          />
        </label>
      </div>


      <p style={{ fontSize: 13, color: "#555" }}>
        Elige empleado y tipo, y pulsa sobre un día para marcarlo. Pulsar de nuevo
        lo quita; si el día ya tiene otro tipo, se cambia al seleccionado.
      </p>


      {/* Calendario */}
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr>
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
              <th
                key={d}
                style={{
                  border: "1px solid #ddd",
                  padding: 6,
                  fontSize: 12,
                  background: "#f0f0f0",
                }}
              >
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
  {semanas.map((fila, i) => (
    <tr key={i}>
      {fila.map((dia, j) => {
        if (!dia) {
          return (
            <td
              key={j}
              style={{
                border: "1px solid #ddd",
                padding: 6,
                height: 60,
                backgroundColor: "#fff",
              }}
            ></td>
          );
        }

        const fechaISO = formatoFechaISO(anio, mes, dia);

        const ausenciasDia = ausencias.filter(
          (a) => a.empleadoId === empleadoId && a.fecha === fechaISO
        );
        const tieneAusencia = ausenciasDia.length > 0;
        const tipoDia = tieneAusencia ? ausenciasDia[0].tipo : null;

        return (
          <td
            key={j}
            onClick={() => empleadoId && toggleAusencia(fechaISO)}
            style={{
              border: "1px solid #ddd",
              padding: 6,
              height: 60,
              fontSize: 12,
              cursor: empleadoId ? "pointer" : "default",
              backgroundColor: tieneAusencia
                ? colorFondoAusencia(tipoDia)
                : "#fff",
            }}
          >
            <span style={{ fontWeight: "bold" }}>{dia}</span>
            {tieneAusencia && (
              <div
                style={{
                  marginTop: 4,
                  fontSize: 11,
                  background: colorChipAusencia(tipoDia),
                  color: "#fff",
                  padding: "2px 4px",
                  borderRadius: 2,
                  display: "inline-block",
                }}
              >
                {etiquetaAusencia(tipoDia)}
              </div>
            )}
          </td>
        );
      })}
    </tr>
  ))}
</tbody>

      </table>
    </section>
  );
}


export default AusenciasTab;