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
import { MENSAJES_ERROR, copiarSemana, textoTramos, validarTurno } from "./utils/turnos";
import { calcularCobertura } from "./utils/cobertura";
import { enlaceWhatsApp, textoHorarioSemana } from "./utils/mensajes";
import { bloqueosDelDia, esTodoElDia, textoBloqueo } from "./utils/bloqueos";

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
  plantillas = [],
  ajustesTienda = null,
  bloqueos = [],
  setBloqueos = () => {},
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
  // Última copia de semana, para poder deshacerla: { ids, saltados }
  const [ultimaCopia, setUltimaCopia] = useState(null);
  // Turno que se está editando (se carga en el panel "Añadir turno")
  const [editTurno, setEditTurno] = useState(null);
  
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

  /**
   * Añade uno o varios tramos (p. ej. jornada partida) a un empleado en una fecha.
   * Comprueba festivo, ausencia, horas y solapes. Devuelve true si se han añadido.
   */
  function crearTurnos(empleadoId, fechaISO, tramos) {
    const nuevos = tramos.map((t) => ({
      id: crypto.randomUUID(),
      empleadoId,
      fecha: fechaISO,
      inicio: t.inicio,
      fin: t.fin,
    }));
    let acumulado = turnos;
    for (const n of nuevos) {
      const error = validarTurno(n, { turnos: acumulado, ausencias, festivos: festivosLista, bloqueos });
      if (error) {
        alert(MENSAJES_ERROR[error]);
        return false;
      }
      acumulado = [...acumulado, n];
    }
    const yaTiene = turnos.some((t) => t.empleadoId === empleadoId && t.fecha === fechaISO);
    if (yaTiene && !window.confirm("Este empleado ya tiene turno este día. ¿Quieres añadir otro de todas formas?")) {
      return false;
    }
    setTurnos((prev) => [...prev, ...nuevos]);
    return true;
  }

  function aplicarPlantilla(plantilla) {
    if (!empleadoIdSel) {
      alert("Elige primero el empleado.");
      return;
    }
    crearTurnos(empleadoIdSel, fechaISOActual, plantilla.tramos);
  }

  function copiarSemanaAnterior() {
    const lunesAnterior = new Date(inicioSemana);
    lunesAnterior.setDate(inicioSemana.getDate() - 7);
    const desdeISO = formatoFechaISO(lunesAnterior);
    const turnosOrigen = turnos.filter((t) => t.fecha >= desdeISO && t.fecha < inicioSemanaISO).length;
    if (turnosOrigen === 0) {
      alert("La semana anterior no tiene turnos que copiar.");
      return;
    }
    const yaHay = turnos.filter((t) => t.fecha >= inicioSemanaISO && t.fecha <= finSemanaISO).length;
    const aviso = yaHay
      ? `Esta semana ya tiene ${yaHay} turnos. Se añadirán los ${turnosOrigen} de la semana anterior sin duplicar ni solapar.\n\n¿Continuar?`
      : `Se copiarán los ${turnosOrigen} turnos de la semana anterior a esta semana. ¿Continuar?`;
    if (!window.confirm(aviso)) return;

    const { nuevos, saltados } = copiarSemana(
      { turnos, ausencias, festivos: festivosLista, empleados, bloqueos },
      desdeISO,
      inicioSemanaISO
    );
    setTurnos((prev) => [...prev, ...nuevos]);
    setUltimaCopia({ ids: nuevos.map((t) => t.id), copiados: nuevos.length, saltados });
  }

  function deshacerCopia() {
    if (!ultimaCopia) return;
    const ids = new Set(ultimaCopia.ids);
    setTurnos((prev) => prev.filter((t) => !ids.has(t.id)));
    setUltimaCopia(null);
  }

  function cargarParaEditar(t) {
    setEditTurno(t);
    setEmpleadoIdSel(t.empleadoId);
    setInicio(t.inicio);
    setFin(t.fin);
  }

  /** Bloquea las horas indicadas en el panel para el colaborador elegido, solo este día. */
  function bloquearHoras() {
    if (!empleadoIdSel || !inicio || !fin) return;
    if (horaToMinutos(fin) <= horaToMinutos(inicio)) {
      alert(MENSAJES_ERROR.HORAS);
      return;
    }
    const conflicto = turnos.some(
      (t) =>
        t.empleadoId === empleadoIdSel &&
        t.fecha === fechaISOActual &&
        horaToMinutos(t.inicio) < horaToMinutos(fin) &&
        horaToMinutos(t.fin) > horaToMinutos(inicio)
    );
    if (conflicto && !window.confirm("Ya tiene un turno en esas horas. ¿Bloquearlas igualmente? (el turno no se borra)")) return;
    const motivo = window.prompt("Motivo (opcional):", "") ?? null;
    if (motivo === null) return;
    setBloqueos((prev) => [
      ...prev,
      { id: crypto.randomUUID(), empleadoId: empleadoIdSel, tipo: "fecha", diaSemana: null, fecha: fechaISOActual, inicio, fin, motivo: motivo.trim() },
    ]);
    setInicio("");
    setFin("");
  }

  function quitarBloqueo(b) {
    if (b.tipo === "semanal") {
      alert(`Este bloqueo se repite cada semana (${textoBloqueo(b)}). Puedes quitarlo en Equipo → Horas bloqueadas.`);
      return;
    }
    if (window.confirm(`¿Quitar el bloqueo ${textoBloqueo(b)}?`)) setBloqueos((prev) => prev.filter((x) => x.id !== b.id));
  }

  function cancelarEdicion() {
    setEditTurno(null);
    setInicio("");
    setFin("");
  }

  function guardarEdicion() {
    const cambiado = { ...editTurno, empleadoId: empleadoIdSel, inicio, fin };
    const otros = turnos.filter((t) => t.id !== editTurno.id);
    const error = validarTurno(cambiado, { turnos: otros, ausencias, festivos: festivosLista, bloqueos });
    if (error) {
      alert(MENSAJES_ERROR[error]);
      return;
    }
    setTurnos((prev) => prev.map((t) => (t.id === editTurno.id ? cambiado : t)));
    cancelarEdicion();
  }

  function handleAddTurno() {
    if (!empleadoIdSel || !inicio || !fin) return;
    if (editTurno) {
      guardarEdicion();
      return;
    }
    if (crearTurnos(empleadoIdSel, fechaISOActual, [{ inicio, fin }])) {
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
    crearTurnos(empleadoId, fechaISOActual, [{ inicio: portapapeles.inicio, fin: portapapeles.fin }]);
  }

  function handleDeleteTurno(id) {
    if (!window.confirm("¿Borrar este turno?")) return;
    setTurnos((prev) => prev.filter((t) => t.id !== id));
    if (editTurno?.id === id) cancelarEdicion();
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

  const motivosSaltados = ultimaCopia
    ? Object.entries(
        ultimaCopia.saltados.reduce((acc, x) => ({ ...acc, [x.motivo]: (acc[x.motivo] || 0) + 1 }), {})
      )
        .map(([m, n]) => `${n} por ${{ FESTIVO: "festivo", AUSENCIA: "ausencia", SOLAPE: "solape", HORAS: "horario", BLOQUEO: "horas bloqueadas" }[m]}`)
        .join(", ")
    : "";
  const empleadoSel = empleados.find((e) => e.id === empleadoIdSel);

  // Cobertura mínima (personas a la vez dentro del horario de apertura)
  const coberturaActiva = !!ajustesTienda?.coberturaActiva;
  const coberturaDe = (iso) =>
    coberturaActiva && !festivosLista.includes(iso)
      ? calcularCobertura(
          turnos.filter((t) => t.fecha === iso),
          ajustesTienda
        )
      : { tramos: [], huecos: [] };
  const coberturaHoy = coberturaDe(fechaISOActual);

  function enviarHorario(emp) {
    const texto = textoHorarioSemana(emp, diasSemana, {
      turnos,
      ausencias,
      festivos: festivosLista,
      numeroSemana: semanaISO,
    });
    window.open(enlaceWhatsApp(emp.telefono, texto), "_blank", "noopener");
  }

  return (
    <section className="app-tab">
      <div className="planning-head">
        <div>
          <h2 style={{ margin: 0 }}>Planning</h2>
          <div className="muted">
            Semana {semanaISO} · {formatoFechaHumana(planningFecha)}
          </div>
        </div>
        <div className="row">
          <button className="btn btn-icon" onClick={() => cambiarDia(-1)} title="Día anterior">
            ‹
          </button>
          <input
            type="date"
            value={fechaISOActual}
            onChange={(e) => {
              if (!e.target.value) return;
              const [year, month, day] = e.target.value.split("-").map(Number);
              setPlanningFecha(new Date(year, month - 1, day));
            }}
          />
          <button className="btn btn-icon" onClick={() => cambiarDia(1)} title="Día siguiente">
            ›
          </button>
          <button className="btn" onClick={() => setPlanningFecha(new Date())}>
            Hoy
          </button>
          <button className={"btn" + (verSemana ? " btn-dark" : "")} onClick={() => setVerSemana(!verSemana)}>
            {verSemana ? "Ocultar semana" : "Vista semana"}
          </button>
          <button className="btn" onClick={copiarSemanaAnterior} title="Copia los turnos de la semana anterior a esta">
            ⧉ Copiar semana anterior
          </button>
          <button
            className="btn"
            onClick={() =>
              setFestivos((prev) =>
                prev.includes(fechaISOActual) ? prev.filter((f) => f !== fechaISOActual) : [...prev, fechaISOActual]
              )
            }
          >
            {esFestivo ? "Quitar festivo" : "Marcar festivo"}
          </button>
        </div>
      </div>

      {ultimaCopia && (
        <div className="banner banner--info">
          <span>
            ✓ Copiados <b>{ultimaCopia.copiados}</b> turnos de la semana anterior
            {ultimaCopia.saltados.length > 0 && ` · no copiados ${ultimaCopia.saltados.length} (${motivosSaltados})`}.
          </span>
          <span className="row" style={{ marginLeft: "auto" }}>
            <button className="btn btn-sm" onClick={deshacerCopia}>
              Deshacer
            </button>
            <button className="btn btn-sm" onClick={() => setUltimaCopia(null)}>
              Cerrar
            </button>
          </span>
        </div>
      )}

      {esFestivo && <div className="banner banner--festivo">🎉 Día festivo: no se pueden añadir turnos.</div>}

      {coberturaHoy.huecos.length > 0 && (
        <div className="banner banner--aviso">
          ⚠ Falta gente:{" "}
          {coberturaHoy.huecos.map((h, i) => (
            <span key={i}>
              <b>
                {h.inicio}–{h.fin}
              </b>{" "}
              ({h.personas} de {ajustesTienda.minimo}){i < coberturaHoy.huecos.length - 1 ? "," : ""}
            </span>
          ))}
        </div>
      )}

      {notaGlobalDelDia && <div className="banner banner--nota">📌 Nota del día: {notaGlobalDelDia.texto}</div>}

      {verSemana && (
        <div className="panel">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
            <div className="panel-title" style={{ margin: 0 }}>
              Semana {semanaISO}
            </div>
            <button className="btn btn-sm" onClick={exportarVistaSemanalACSV}>
              ⬇ Exportar semana (CSV)
            </button>
          </div>
          <div className="table-wrapper">
            <table className="table table--semana">
              <thead>
                <tr>
                  <th>Empleado</th>
                  {diasSemana.map((d, idx) => {
                    const iso = formatoFechaISO(d);
                    return (
                      <th
                        key={idx}
                        className={
                          (festivosLista.includes(iso) ? "is-festivo " : "") + (iso === fechaISOActual ? "is-hoy" : "")
                        }
                        onClick={() => setPlanningFecha(new Date(d))}
                        style={{ cursor: "pointer" }}
                        title="Ir a este día"
                      >
                        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"][idx]}
                        {coberturaDe(iso).huecos.length > 0 && (
                          <span className="aviso-dia" title="Falta gente en alguna franja">
                            {" "}⚠
                          </span>
                        )}
                        <br />
                        <span className="muted">{d.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" })}</span>
                      </th>
                    );
                  })}
                  <th title="Enviar a cada empleado su horario de la semana">Enviar</th>
                </tr>
              </thead>
              <tbody>
                {empleados.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <b>{emp.nombre}</b>
                    </td>
                    {diasSemana.map((d, idx) => {
                      const iso = formatoFechaISO(d);
                      const turnosDia = turnos.filter((t) => t.empleadoId === emp.id && t.fecha === iso);
                      const ausenciasDia = ausencias.filter((a) => a.empleadoId === emp.id && a.fecha === iso);
                      return (
                        <td
                          key={idx}
                          className={
                            (festivosLista.includes(iso) ? "is-festivo " : "") + (iso === fechaISOActual ? "is-hoy" : "")
                          }
                        >
                          {turnosDia.map((t) => (
                            <div key={t.id} className="turno-mini">
                              {t.inicio}–{t.fin}
                            </div>
                          ))}
                          {bloqueosDelDia(bloqueos, emp.id, iso).map((b) => (
                            <div key={b.id} className="bloqueo-mini" title={textoBloqueo(b)}>
                              🔒 {esTodoElDia(b) ? "no disponible" : `${b.inicio}–${b.fin}`}
                            </div>
                          ))}
                          {ausenciasDia.map((a) => (
                            <span
                              key={a.id}
                              className="aus-mini"
                              style={{ background: colorChipAusencia(a.tipo) }}
                              title={etiquetaAusencia(a.tipo)}
                            >
                              {letraAusencia(a.tipo)}
                            </span>
                          ))}
                        </td>
                      );
                    })}
                    <td>
                      <button
                        className="btn btn-sm"
                        onClick={() => enviarHorario(emp)}
                        title={emp.telefono ? `Enviar por WhatsApp a ${emp.telefono}` : "Enviar por WhatsApp (elige el contacto)"}
                      >
                        💬
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="panel">
        <div className="panel-title">
          {editTurno ? `Editar turno del ${formatoFechaHumana(new Date(editTurno.fecha + "T00:00"))}` : "Añadir turno"}
        </div>
        <div className="form-row">
          <label className="field">
            Empleado
            <select value={empleadoIdSel} onChange={(e) => setEmpleadoIdSel(e.target.value)}>
              <option value="">Selecciona…</option>
              {empleados.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Inicio
            <input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <label className="field">
            Fin
            <input type="time" value={fin} onChange={(e) => setFin(e.target.value)} />
          </label>
          <button
            className="btn btn-primary"
            onClick={handleAddTurno}
            disabled={(!editTurno && esFestivo) || !empleadoIdSel || !inicio || !fin}
          >
            {editTurno ? "Guardar cambios" : "Añadir turno"}
          </button>
          {editTurno && (
            <button className="btn" onClick={cancelarEdicion}>
              Cancelar
            </button>
          )}
          {!editTurno && (
            <button
              className="btn"
              onClick={bloquearHoras}
              disabled={!empleadoIdSel || !inicio || !fin}
              title="El colaborador no estará disponible en esas horas este día"
            >
              🔒 Bloquear estas horas
            </button>
          )}
        </div>

        {!editTurno && plantillas.length > 0 && (
          <div className="plantillas-row">
            <span className="muted">Plantillas{empleadoSel ? ` para ${empleadoSel.nombre}` : " (elige empleado)"}:</span>
            {plantillas.map((p) => (
              <button
                key={p.id}
                className="chip chip--btn"
                onClick={() => aplicarPlantilla(p)}
                disabled={esFestivo || !empleadoIdSel}
                title={`Añadir ${textoTramos(p)}`}
              >
                <b>{p.nombre}</b>&nbsp;{textoTramos(p)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="notes-grid">
        <div className="row">
          <input
            type="text"
            placeholder={empleadoSel ? `Anotación para ${empleadoSel.nombre} este día` : "Anotación de empleado (elige empleado arriba)"}
            value={notaTexto}
            onChange={(e) => setNotaTexto(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="button" className="btn" onClick={handleAddNotaDia} disabled={!empleadoIdSel}>
            Guardar nota
          </button>
        </div>
        <div className="row">
          <input
            type="text"
            placeholder="Nota global del día (p. ej. visita del área manager)"
            value={notaGlobalTexto}
            onChange={(e) => setNotaGlobalTexto(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="button" className="btn" onClick={handleAddNotaGlobalDia}>
            Guardar nota del día
          </button>
        </div>
      </div>

      {portapapeles && (
        <div
          style={{
            margin: "8px 0",
            padding: "8px 12px",
            background: "var(--pri-soft)",
            border: "1px solid var(--pri-border)",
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

      <div className="timeline-scroll">
      <div className="timeline">
      {/* Cabecera de horas */}
      <div
        style={{
          marginLeft: 150,
          borderLeft: "1px solid var(--line)",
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
                  borderRight: "1px solid var(--line)",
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
      <div style={{ borderTop: "1px solid var(--line)" }}>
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
                        borderBottom: "1px solid var(--line)",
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
                          border: "1px solid var(--pri)",
                          background: "var(--pri-soft)",
                          color: "var(--pri-text)",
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
                        : "var(--card)",
                    backgroundImage: tieneAusencia
                        ? "none"
                        : "linear-gradient(to right, var(--line) 1px, transparent 1px)",
                    backgroundSize: `calc(100% / ${NUM_HORAS}) 100%`,
                    borderLeft: "1px solid var(--line)",
}}
>
                    {bloqueosDelDia(bloqueos, emp.id, fechaISOActual).map((b) => {
                      const base = HORA_INICIO * 60;
                      const ini = Math.max(0, horaToMinutos(b.inicio) - base);
                      const fn = Math.min(MINUTOS_TOTAL, horaToMinutos(b.fin) - base);
                      if (fn <= ini) return null;
                      return (
                        <div
                          key={b.id}
                          className="bloqueo-franja"
                          style={{ left: `${(ini / MINUTOS_TOTAL) * 100}%`, width: `${((fn - ini) / MINUTOS_TOTAL) * 100}%` }}
                          title={`No disponible: ${textoBloqueo(b)} — clic para quitar`}
                          onClick={() => quitarBloqueo(b)}
                        >
                          🔒 {b.motivo || "No disponible"}
                        </div>
                      );
                    })}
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
                                    background: "var(--turno)",
                                    color: "var(--texto-sobre)",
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
                                <span
                                    onClick={() => cargarParaEditar(t)}
                                    title="Editar turno"
                                    style={{ cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis" }}
                                >
                                    {t.inicio}–{t.fin}
                                </span>
                                <span style={{ display: "flex", alignItems: "center" }}>
                                <button
                                    onClick={() => copiarTurno(t, emp)}
                                    title="Copiar turno para pegarlo en otro día o colaborador"
                                    style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "var(--texto-sobre)",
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
                                    color: "var(--texto-sobre)",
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
        color: "var(--texto-sobre)",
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
              background: "var(--nota-bg)",
              border: "1px solid var(--nota-borde)",
              color: "var(--nota-texto)",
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
                border: "1px solid var(--line)",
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
      {coberturaActiva && !esFestivo && (
        <div className="cobertura-fila">
          <div className="cobertura-label">Cobertura</div>
          <div className="cobertura-pista">
            {coberturaHoy.tramos.map((tr) => {
              const base = HORA_INICIO * 60;
              const left = ((tr.desde - base) / MINUTOS_TOTAL) * 100;
              const width = ((tr.hasta - tr.desde) / MINUTOS_TOTAL) * 100;
              const ok = tr.personas >= ajustesTienda.minimo;
              return (
                <div
                  key={tr.inicio}
                  className={"cobertura-tramo" + (ok ? "" : " cobertura-tramo--falta")}
                  style={{ left: `${left}%`, width: `${width}%` }}
                  title={`${tr.inicio}–${tr.fin}: ${tr.personas} persona(s)`}
                >
                  {tr.personas}
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>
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
            background: "var(--card)",
            borderRadius: 12,
            boxShadow: "var(--sh)",
            border: "1px solid var(--line)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              background: "var(--pri-soft)",
              color: "var(--ink)",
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
      colorSemana = "var(--ok)";   // justo base horaria
    } else if (diferencia < 0) {
      colorSemana = "var(--danger)";     // por debajo de base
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
            color: row.horasExtra > 0 ? "var(--warn)" : "inherit",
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
