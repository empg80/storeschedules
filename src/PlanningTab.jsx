import { useState } from "react";
import {
  colorChipAusencia,
  colorFondoAusencia,
  etiquetaAusencia,
  letraAusencia,
} from "./utils/ausenciasColor";
import { formatoFechaISO, getISOWeekNumber, lunesDeSemana } from "./utils/fechas";
import { descargarCSV } from "./utils/csv";
import { formatoHoras, horaToMinutos, horasEmpleadoEnRango, parseHoras } from "./utils/horas";

const HORA_INICIO = 6;
const HORA_FIN = 23; // exclusiva
const NUM_HORAS = HORA_FIN - HORA_INICIO;
const MINUTOS_TOTAL = NUM_HORAS * 60;

function formatoFechaHumana(d) {
  return d.toLocaleDateString("es-ES", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function PlanningTab({
  empleados,
  turnos,
  setTurnos,
  ausencias,
  notas,
  setNotas,
  notasDiaGlobal,
  setNotasDiaGlobal,
  festivos,
  setFestivos,
  planningFecha,
  setPlanningFecha,
}) {
  const festivosLista = Array.isArray(festivos) ? festivos : [];
  
  const [empleadoIdSel, setEmpleadoIdSel] = useState("");
  const [inicio, setInicio] = useState("");
  const [fin, setFin] = useState("");
  const [notaTexto, setNotaTexto] = useState("");
  const [notaGlobalTexto, setNotaGlobalTexto] = useState("");
  const [verSemana, setVerSemana] = useState(false);
  // Turno copiado para pegar en otro día o colaborador: { inicio, fin, origen }
  const [portapapeles, setPortapapeles] = useState(null);
  
  const semanaISO = getISOWeekNumber(planningFecha);

  const fechaISOActual = formatoFechaISO(planningFecha);

  const esFestivo = festivosLista.includes(fechaISOActual)

  const listaGlobalDelDia = Array.isArray(notasDiaGlobal) ? notasDiaGlobal : [];

  const notaGlobalDelDia = listaGlobalDelDia.find((n) => n.fecha === fechaISOActual) || null;

  const fechaActual = new Date(planningFecha);

  // Semana (lunes a domingo) y mes, como cadenas "YYYY-MM-DD" para comparar sin líos de zona horaria
  const inicioSemana = lunesDeSemana(fechaActual);
  const diasSemana = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(inicioSemana);
    d.setDate(inicioSemana.getDate() + i);
    return d;
  });
  const inicioSemanaISO = formatoFechaISO(diasSemana[0]);
  const finSemanaISO = formatoFechaISO(diasSemana[6]);
  const inicioMesISO = formatoFechaISO(new Date(fechaActual.getFullYear(), fechaActual.getMonth(), 1));
  const finMesISO = formatoFechaISO(new Date(fechaActual.getFullYear(), fechaActual.getMonth() + 1, 0));

function handleAddNotaDia() {
  if (!empleadoIdSel || !notaTexto.trim()) return;

  const fechaISO = formatoFechaISO(planningFecha);
  setNotas((prev) => [
    ...prev,
    {
      id: crypto.randomUUID(),
      empleadoId: empleadoIdSel,
      fecha: fechaISO,
      texto: notaTexto.trim(),
    },
  ]);

  setNotaTexto("");
}

function handleDeleteNotaDia(id) {
  setNotas(prev =>
    Array.isArray(prev) ? prev.filter((n) => n.id !== id) : []
  );
}


function handleAddNotaGlobalDia() {
  if (!notaGlobalTexto.trim()) return;

  const fechaISO = formatoFechaISO(planningFecha);
  setNotasDiaGlobal((prev) => {
    const sinEseDia = prev.filter((n) => n.fecha !== fechaISO);
    return [
      ...sinEseDia,
      {
        fecha: fechaISO,
        texto: notaGlobalTexto.trim(),
      },
    ];
  });
  setNotaGlobalTexto("");
}


  function cambiarDia(delta) {
    setPlanningFecha((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + delta);
      return d;
    });
  }

  /** Comprueba festivo, ausencia, horas y solapes. Devuelve true si se ha añadido. */
  function crearTurno(empleadoId, fechaISO, ini, fn) {
    if (horaToMinutos(fn) <= horaToMinutos(ini)) {
      alert("La hora de fin debe ser posterior al inicio");
      return false;
    }
    if (festivosLista.includes(fechaISO)) {
      alert("Este día es festivo. No se pueden añadir turnos.");
      return false;
    }
    if (ausencias.some((a) => a.empleadoId === empleadoId && a.fecha === fechaISO)) {
      alert("Este empleado tiene vacaciones/permiso/ausencia este día. No se pueden añadir turnos.");
      return false;
    }
    const delDia = turnos.filter((t) => t.empleadoId === empleadoId && t.fecha === fechaISO);
    const solapa = delDia.some(
      (t) => horaToMinutos(ini) < horaToMinutos(t.fin) && horaToMinutos(fn) > horaToMinutos(t.inicio)
    );
    if (solapa) {
      alert("Este turno se solapa con otro del mismo empleado ese día.");
      return false;
    }
    if (delDia.length > 0 && !window.confirm("Este empleado ya tiene turno este día. ¿Quieres añadir otro de todas formas?")) {
      return false;
    }
    setTurnos((prev) => [
      ...prev,
      { id: crypto.randomUUID(), empleadoId, fecha: fechaISO, inicio: ini, fin: fn },
    ]);
    return true;
  }

  function handleAddTurno() {
    if (!empleadoIdSel || !inicio || !fin) return;
    if (crearTurno(empleadoIdSel, formatoFechaISO(planningFecha), inicio, fin)) {
      setInicio("");
      setFin("");
    }
  }

  function copiarTurno(t, emp) {
    setPortapapeles({
      inicio: t.inicio,
      fin: t.fin,
      origen: `${emp.nombre}, ${formatoFechaHumana(planningFecha)}`,
    });
  }

  function pegarTurno(empleadoId) {
    if (!portapapeles) return;
    crearTurno(empleadoId, fechaISOActual, portapapeles.inicio, portapapeles.fin);
  }

  function handleDeleteTurno(id) {
    if (!window.confirm("¿Borrar este turno?")) return;
    setTurnos((prev) => prev.filter((t) => t.id !== id));
  }

  
function exportarVistaSemanalACSV() {
  const filas = [];

  // Cabecera
  const cabecera = ["Empleado"];
  diasSemana.forEach((d, idx) => {
    const nombreDia = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][idx];
    const fecha = d.toLocaleDateString("es-ES");
    cabecera.push(`${nombreDia} ${fecha}`);
  });
  filas.push(cabecera);

  // Filas empleados
  empleados.forEach((emp) => {
    const fila = [emp.nombre];

    diasSemana.forEach((d) => {
      const fechaISO = formatoFechaISO(d);
      const turnosDia = turnos.filter(
        (t) => t.empleadoId === emp.id && t.fecha === fechaISO
      );
      const turnosTexto = turnosDia
        .map((t) => `${t.inicio} - ${t.fin}`)
        .join("; ");
      fila.push(turnosTexto || "");
    });

    filas.push(fila);
  });

  descargarCSV(filas, `Planificacion_${formatoFechaISO(diasSemana[0])}.csv`);
}

  // ---------------- Resumen de horas ----------------

  const resumenHoras = empleados.map((emp) => {
    const horasDia = horasEmpleadoEnRango(emp, turnos, ausencias, fechaISOActual, fechaISOActual);
    const horasSemana = horasEmpleadoEnRango(emp, turnos, ausencias, inicioSemanaISO, finSemanaISO);
    const horasMes = horasEmpleadoEnRango(emp, turnos, ausencias, inicioMesISO, finMesISO);
    const baseSemanal = parseHoras(emp.baseHoraria) || 0;
    const diferencia = horasSemana - baseSemanal;

    return {
      empleadoId: emp.id,
      empleadoNombre: emp.nombre,
      horasDia,
      horasSemana,
      horasMes,
      baseSemanal,
      horasExtra: diferencia > 0 ? diferencia : 0,
      diferencia,
    };
  });

 return (
    <section className="app-tab">

      <h2>Planning diario</h2>




      {/* Cabecera fecha */}
  <div 
  style={{ 
    display: "flex", 
    alignItems: "center", 
    justifyContent: "center", 
    fontSize: 40, 
    fontWeight: 500,
    cursor: "pointer",
    }}>

      Semana {semanaISO}
  </div>

  <div
  style={{
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
    marginBottom: 15,
  }}
>
  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
    <button
      onClick={() => cambiarDia(-1)}
      style={{
        padding: "8px 12px",
        background: "#1976d2",
        color: "#fff",
        border: "none",
        borderRadius: 3,
        cursor: "pointer",
      }}
    >
      &lt;
    </button>

    <input
      type="date"
      value={formatoFechaISO(planningFecha)}  // "YYYY-MM-DD"
      onChange={(e) => {
        const [year, month, day] = e.target.value.split("-").map(Number);
        setPlanningFecha(new Date(year, month - 1, day));
      }}
      style={{
        padding: "6px 8px",
        fontSize: 14,
        borderRadius: 4,
        border: "1px solid #ccc",
        cursor: "pointer",
      }}
    />

    <button
      onClick={() => cambiarDia(1)}
      style={{
        padding: "8px 12px",
        background: "#1976d2",
        color: "#fff",
        border: "none",
        borderRadius: 3,
        cursor: "pointer",
      }}
    >
      &gt;
    </button>

    <button
      onClick={() => setVerSemana(!verSemana)}
      style={{
        padding: "8px 12px",
        background: verSemana ? "#388e3c" : "#1976d2",
        color: "#fff",
        border: "none",
        borderRadius: 3,
        cursor: "pointer",
      }}
    >
      {verSemana ? "Vista día" : "Vista semana"}
    </button>
    
  </div>
</div>
<div
  style={{
    marginTop: 10,
    padding: 8,
    border: "1px solid #ddd",
    borderRadius: 4,
    background: "#fafafa",
    fontSize: 12,
  }}
>
  <div style={{ marginBottom: 6, fontWeight: "bold" }}>
    Festivos Tienda
  </div>

  {/* Botón para marcar/desmarcar el día actual como festivo */}
  <button
    onClick={() => {
      const hoyISO = formatoFechaISO(planningFecha);
      if (festivosLista.includes(hoyISO)) {
        // quitar
        setFestivos((prev) => prev.filter((f) => f !== hoyISO));
      } else {
        // añadir
        setFestivos((prev) => [...prev, hoyISO]);
      }
    }}
    style={{
      padding: "4px 8px",
      marginRight: 8,
    }}
  >
    {esFestivo ? "Quitar festivo en este día" : "Marcar este día como festivo"}
  </button>

  {/* Lista rápida de festivos */}
  {festivosLista.length > 0 ? (
  <div style={{ marginTop: 6 }}>
    {festivosLista
      .slice()
      .sort()
      .map((f) => (
        <span key={f} /* ... */>
          {f}
          <button
            onClick={() =>
              setFestivos((prev) => prev.filter((x) => x !== f))
            }
          >
            ×
          </button>
        </span>
      ))}
  </div>
) : (
  <div style={{ marginTop: 4, fontStyle: "italic" }}>
    No hay festivos configurados.
  </div>
)}

</div>


{notaGlobalDelDia && (
  <div className="nota-global-del-dia"
    style={{
      marginBottom: 8,
      padding: "4px 6px",
      borderRadius: 3,
      background: "#ff0055",
      border: "1px solid #000000",
      fontSize: 13,
    }}
  >
    Nota del día: {notaGlobalDelDia.texto}
  </div>
)}

{verSemana && (
   <div
    style={{
      marginBottom: 15,
      padding: 10,
      background: "#fafafa",
      borderRadius: 4,
      border: "1px solid #ddd",
      overflowX: "auto",
    }}
  >
     <button
      onClick={exportarVistaSemanalACSV}
      style={{
        marginBottom: 10,
        padding: "8px 16px",
        backgroundColor: "#4CAF50",
        color: "white",
        border: "none",
        borderRadius: 4,
        cursor: "pointer",
      }}
    >
      Exportar semana (CSV)
    </button>
    
    <table
      className="table-basic"
      style={{ width: "100%", borderCollapse: "collapse", fontSize: 12,textAlign: "center" }}
    >
      <thead>
        <tr>
          <th>Empleado</th>
{diasSemana.map((d, idx) => {
  const fechaISO = formatoFechaISO(d);
  const esFestivoSemana = festivosLista.includes(fechaISO);

  return (
    <th
      key={idx}
      style={{
        backgroundColor: esFestivoSemana ? "#ffe5e5" : undefined,
      }}
    >
      {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][idx]}
      <br />
      {d.toLocaleDateString("es-ES")}
    </th>
  );
})}

        </tr>
      </thead>
      <tbody>
  {empleados.map((emp) => (
    <tr key={emp.id}>
      <td>{emp.nombre}</td>
      {diasSemana.map((d, idx) => {
        const fechaISO = formatoFechaISO(d);
        const esFestivoSemana = festivosLista.includes(fechaISO);

        const turnosDia = turnos.filter(
          (t) => t.empleadoId === emp.id && t.fecha === fechaISO
        );
        const ausenciasDia = ausencias.filter(
          (a) => a.empleadoId === emp.id && a.fecha === fechaISO
        );

        const etiquetaAus = ausenciasDia.map((a) => letraAusencia(a.tipo)).join(" ");

        return (
          <td
            key={idx}
            style={{
              backgroundColor: esFestivoSemana ? "#ffe5e5" : undefined,
            }}
          >
            {turnosDia.length > 0 &&
              turnosDia.map((t) => (
                <div key={t.id}>
                  {t.inicio} - {t.fin}
                </div>
              ))}

            {etiquetaAus && (
              <div style={{ marginTop: 2, fontSize: 10 }}>{etiquetaAus}</div>
            )}
          </td>
        );
      })}
    </tr>
  ))}
</tbody>

    </table>
  </div>
 
)}


  <div style={{ marginBottom: 10 }}>
  <input
    type="text"
    placeholder="Nota global del día (p.ej. Visita del área manager)"
    value={notaGlobalTexto}
    onChange={(e) => setNotaGlobalTexto(e.target.value)}
    style={{ width: "70%", padding: 6, marginRight: 8 }}
  />
  <button
    type="button"
    onClick={handleAddNotaGlobalDia}
    style={{
      padding: "6px 10px",
      background: "#455a64",
      color: "#fff",
      border: "none",
      borderRadius: 3,
      cursor: "pointer",
    }}
  >
    Guardar nota día
  </button>
</div>
 
      {/* Formulario turno */}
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
            value={empleadoIdSel}
            onChange={(e) => setEmpleadoIdSel(e.target.value)}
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
          Inicio
          <input
            type="time"
            value={inicio}
            onChange={(e) => setInicio(e.target.value)}
            style={{ marginTop: 4, padding: 6 }}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column" }}>
          Fin
          <input
            type="time"
            value={fin}
            onChange={(e) => setFin(e.target.value)}
            style={{ marginTop: 4, padding: 6 }}
          />
        </label>

        <button
          onClick={handleAddTurno}
          disabled={esFestivo}
          style={{
            padding: "8px 15px",
            background: "#1976d2",
            color: "#fff",
            border: "none",
            borderRadius: 3,
            cursor: "pointer",
          }}
        >
          Añadir turno
        </button>
        
        <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
  <input
    type="text"
    placeholder="Anotación para este día"
    value={notaTexto}
    onChange={(e) => setNotaTexto(e.target.value)}
    style={{ flex: 1, padding: 6 }}
  />
  <button
    type="button"
    onClick={handleAddNotaDia}
    style={{
      padding: "6px 10px",
      background: "#607d8b",
      color: "#fff",
      border: "none",
      borderRadius: 3,
      cursor: "pointer",
    }}
  >
    Guardar nota
  </button>
</div>
      </div>

      {esFestivo && (
          <div style={{ fontSize: 24, color: "#d32f2f", marginTop: 4, display: "flex", alignItems: "center", justifyContent: "center" }}>
            DÍA FESTIVO
          </div>
        )}

      {portapapeles && (
        <div
          style={{
            margin: "8px 0",
            padding: "8px 12px",
            background: "#e3f2fd",
            border: "1px solid #90caf9",
            borderRadius: 4,
            fontSize: 13,
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span>
            ⧉ Turno copiado: <b>{portapapeles.inicio}–{portapapeles.fin}</b> ({portapapeles.origen}).
            Cambia de día si quieres y pulsa <b>Pegar</b> junto al colaborador.
          </span>
          <button onClick={() => setPortapapeles(null)} style={{ marginLeft: "auto" }}>
            Terminar
          </button>
        </div>
      )}

      {/* Cabecera de horas */}
      <div
        style={{
          marginLeft: 150,
          borderLeft: "1px solid #ddd",
          marginBottom: 4,
        }}
      >
        <div style={{ display: "flex" }}>
          {Array.from({ length: NUM_HORAS }).map((_, i) => {
            const h = HORA_INICIO + i;
            return (
              <div
                key={h}
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontSize: 11,
                  borderRight: "1px solid #eee",
                  padding: "4px 0",
                  fontWeight: "bold",
                }}
              >
                {String(h).padStart(2, "0")}:00
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid por empleado */}
      <div style={{ borderTop: "1px solid #ddd" }}>
        {empleados.map((emp) => {
            const turnosDia = turnos.filter(
                (t) => t.empleadoId === emp.id && t.fecha === fechaISOActual
            );

           const ausenciasDia = ausencias.filter(
            (a) => a.empleadoId === emp.id && a.fecha === fechaISOActual
                );
            const tieneAusencia = ausenciasDia.length > 0;
            const tipoAusencia = tieneAusencia ? ausenciasDia[0].tipo : null;
            const notasDia = notas.filter(
              (n) => n.empleadoId === emp.id && n.fecha === fechaISOActual
            );

            return (
                <div
                    key={emp.id}
                    style={{
                        borderBottom: "1px solid #eee",
                        padding: "4px 0",
                        minHeight: 40,                        
                    }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <div
                    style={{
                        width: 150,
                        paddingRight: 10,
                        fontSize: 13,
                        fontWeight: 500,
                    }}
                >
                    {emp.nombre}
                    {portapapeles && (
                      <button
                        onClick={() => pegarTurno(emp.id)}
                        disabled={esFestivo}
                        title={`Pegar ${portapapeles.inicio}–${portapapeles.fin} en este día`}
                        style={{
                          display: "block",
                          marginTop: 2,
                          padding: "1px 6px",
                          fontSize: 11,
                          border: "1px solid #1976d2",
                          background: "#e3f2fd",
                          color: "#1976d2",
                          borderRadius: 3,
                          cursor: "pointer",
                        }}
                      >
                        Pegar {portapapeles.inicio}–{portapapeles.fin}
                      </button>
                    )}
                </div>

                <div
                    style={{
                    position: "relative",
                    flex: 1,
                    height: 32,
                    backgroundColor: tieneAusencia
                        ? colorFondoAusencia(tipoAusencia)   // mismo helper que en Ausencias
                        : "#fff",
                    backgroundImage: tieneAusencia
                        ? "none"
                        : "linear-gradient(to right, #fafafa 1px, transparent 1px)",
                    backgroundSize: `calc(100% / ${NUM_HORAS}) 100%`,
                    borderLeft: "1px solid #ddd",
}}
>
                    {turnosDia.map((t) => {
                            const inicioMin = horaToMinutos(t.inicio);
                            const finMin = horaToMinutos(t.fin);
                            const base = HORA_INICIO * 60;

                            const startOffset = Math.max(0, inicioMin - base);
                            const endOffset = Math.min(
                                MINUTOS_TOTAL,
                                finMin - base
                            );
                            const widthMin = Math.max(0, endOffset - startOffset);

                            const leftPercent =
                                (startOffset / MINUTOS_TOTAL) * 100;
                            const widthPercent =
                                (widthMin / MINUTOS_TOTAL) * 100;

                            return (
                                <div
                                key={t.id}
                                style={{
                                    position: "absolute",
                                    top: 4,
                                    height: 24,
                                    background: "#4caf50",
                                    color: "#fff",
                                    fontSize: 11,
                                    padding: "2px 4px",
                                    borderRadius: 3,
                                    boxSizing: "border-box",
                                    overflow: "hidden",
                                    whiteSpace: "nowrap",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    left: `${leftPercent}%`,
                                    width: `${widthPercent}%`,
                                }}
                                >
                                <span>
                                    {t.inicio}–{t.fin}
                                </span>
                                <span style={{ display: "flex", alignItems: "center" }}>
                                <button
                                    onClick={() => copiarTurno(t, emp)}
                                    title="Copiar turno para pegarlo en otro día o colaborador"
                                    style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "#fff",
                                    cursor: "pointer",
                                    fontSize: 12,
                                    padding: 0,
                                    }}
                                >
                                    ⧉
                                </button>
                                <button
                                    onClick={() => handleDeleteTurno(t.id)}
                                    style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "#fff",
                                    cursor: "pointer",
                                    marginLeft: 4,
                                    fontSize: 12,
                                    }}
                                >
                                    ✕
                                </button>
                                </span>
                                </div>
                            );
                            })}{/* Leyenda del tipo de ausencia, como en Resumen */}
  {tieneAusencia && (
    <div
      style={{
        position: "absolute",
        right: 4,
        bottom: 4,
        fontSize: 11,
        padding: "2px 4px",
        borderRadius: 2,
        color: "#fff",
        background: colorChipAusencia(tipoAusencia),
      }}
    >
      {etiquetaAusencia(tipoAusencia)}
    </div>
  )}
    </div>
        </div>
        {/* NOTAS DEL DÍA, debajo de la barra */}
        {notasDia.map((n) => (
          <div
            key={n.id}
            style={{
              marginTop: 2,
              marginLeft: 150,            // alineado con la barra (mismo ancho que nombre)
              fontSize: 11,
              padding: "2px 4px",
              borderRadius: 2,
              background: "#fff8e1",
              border: "1px solid #ffecb3",
              color: "#795548",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>Nota: {n.texto}</span>
            <button
              onClick={() => handleDeleteNotaDia(n.id)}
              style={{
                fontSize: 10,
                padding: "0 4px",
                borderRadius: 2,
                border: "1px solid #ccc",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>
  ))}
</div>


    );
})}
      </div>
      {/* Resumen de horas */}
      <div
        style={{
          marginTop: 24,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            maxWidth: 700,
            width: "100%",
            background: "#fff",
            borderRadius: 12,
            boxShadow: "0 4px 10px rgba(0,0,0,0.18)",
            border: "1px solid #1976d2",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "linear-gradient(135deg, #1e88e5, #42a5f5)",
              color: "#fff",
              padding: "10px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: 16,
              }}
            >
              Resumen de horas
            </h3>
            <span
              style={{
                fontSize: 12,
                opacity: 0.9,
              }}
            >
              Día: {formatoFechaHumana(planningFecha)}
            </span>
          </div>

          <div style={{ padding: 16 }}>
            <div className="table-wrapper">
              <table className="table-basic">
                <thead>
                  <tr>
                    <th style={{ width: "40%" }}>
                      Empleado</th>
                    <th style={{ width: "20%", textAlign: "right" }}>
                      Horas día
                    </th>
                    <th style={{ width: "20%", textAlign: "right" }}>
                      Horas semana
                    </th>
                    <th style={{ width: "20%", textAlign: "right" }}>
                      Horas mes
                    </th>
                    <th style={{ width: "20%", textAlign: "right" }}>
                      Base semanal
                    </th>
                    <th style={{ width: "20%", textAlign: "right" }}>
                      Horas extra
                    </th>
                  </tr>
                </thead>
                <tbody>
  {resumenHoras.map((row) => {
    const diferencia = Math.round((row.horasSemana - row.baseSemanal) * 100) / 100;

    let colorSemana = "inherit";
    if (diferencia === 0) {
      colorSemana = "green";   // justo base horaria
    } else if (diferencia < 0) {
      colorSemana = "red";     // por debajo de base
    }

    return (
      <tr key={row.empleadoId}>
        <td>{row.empleadoNombre}</td>

        <td style={{ textAlign: "right" }}>
          {formatoHoras(row.horasDia)}
        </td>

        <td style={{ textAlign: "right", color: colorSemana }}>
          {formatoHoras(row.horasSemana)}
        </td>

        <td style={{ textAlign: "right" }}>
          {formatoHoras(row.horasMes)}
        </td>

        <td style={{ textAlign: "right" }}>
          {formatoHoras(row.baseSemanal)}
        </td>

        <td
          style={{
            textAlign: "right",
            color: row.horasExtra > 0 ? "red" : "inherit",
          }}
        >
          {formatoHoras(row.horasExtra)}
        </td>
      </tr>
    );
  })}
</tbody>

              </table>
            </div>
          </div>
        </div>
      </div>

    </section>
  );
}

export default PlanningTab;
