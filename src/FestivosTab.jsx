import { useState } from "react";
import { formatoFechaISO, parseISO } from "./utils/fechas";
import { descargarCSV } from "./utils/csv";
import { FESTIVOS_OFICIALES, nombreFestivoOficial } from "./data/festivosOficiales";

function FestivosTab({ festivos, setFestivos, planningFecha, setPlanningFecha }) {
  const festivosLista = Array.isArray(festivos) ? festivos : [];

  const fechaISOActual = formatoFechaISO(planningFecha);
  const esFestivoActual = festivosLista.includes(fechaISOActual);

  function toggleFestivoFecha(fechaISO) {
    setFestivos((prev) =>
      prev.includes(fechaISO)
        ? prev.filter((f) => f !== fechaISO)
        : [...prev, fechaISO]
    );
  }

  // EXPORTAR A CSV
  function exportarFestivosCSV() {
    if (festivosLista.length === 0) {
      alert("No hay festivos para exportar.");
      return;
    }

    descargarCSV([["fecha"], ...festivosLista.slice().sort().map((f) => [f])], "festivos_empresa.csv");
  }

  // IMPORTAR DESDE CSV
  function handleImportFestivosCSV(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text !== "string") return;

      const lineas = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      if (lineas.length === 0) return;

      const sinCabecera =
        lineas[0].toLowerCase().includes("fecha") ? lineas.slice(1) : lineas;

      const nuevas = sinCabecera
        .map((linea) => linea.split(/[;,]/)[0].trim())
        .filter((v) => /^\d{4}-\d{2}-\d{2}$/.test(v));

      if (nuevas.length === 0) {
        alert("No se encontraron fechas válidas en el CSV.");
        return;
      }

      setFestivos((prev) => {
        const set = new Set(prev);
        nuevas.forEach((f) => set.add(f));
        return Array.from(set).sort();
      });

      alert(`Importados ${nuevas.length} festivos.`);
      e.target.value = "";
    };

    reader.readAsText(file, "utf-8");
  }

  const fechaLarga = (iso) =>
    parseISO(iso).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  return (
    <section className="app-tab">
      <h2>Festivos de la tienda</h2>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div className="row">
            <button className="btn btn-icon" onClick={() => cambiar(-1)} title="Día anterior">
              ‹
            </button>
            <b>
              {(() => {
                const t = planningFecha.toLocaleDateString("es-ES", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                });
                return t.charAt(0).toUpperCase() + t.slice(1);
              })()}
            </b>
            <button className="btn btn-icon" onClick={() => cambiar(1)} title="Día siguiente">
              ›
            </button>
          </div>
          <button
            className={"btn " + (esFestivoActual ? "btn-danger" : "btn-primary")}
            onClick={() => toggleFestivoFecha(fechaISOActual)}
          >
            {esFestivoActual ? "Quitar festivo en este día" : "Marcar este día como festivo"}
          </button>
        </div>
        {esFestivoActual && <div className="banner banner--festivo" style={{ marginTop: 12, marginBottom: 0 }}>🎉 Este día está marcado como festivo.</div>}
      </div>

      <div className="panel">
        <div className="panel-title">Cargar festivos oficiales</div>
        <div className="row">
          {FESTIVOS_OFICIALES.map((g) => {
            const nuevos = g.dias.filter((d) => !festivosLista.includes(d.fecha));
            return (
              <button
                key={g.id}
                className="btn"
                disabled={nuevos.length === 0}
                title={g.nota}
                onClick={() => {
                  if (!window.confirm(`Se añadirán ${nuevos.length} festivos de ${g.nombre}.\n(${g.nota})\n\n¿Continuar?`)) return;
                  setFestivos((prev) => Array.from(new Set([...prev, ...nuevos.map((d) => d.fecha)])).sort());
                }}
              >
                {nuevos.length === 0 ? "✓ " : "+ "}
                {g.nombre}
                {nuevos.length > 0 && ` (${nuevos.length})`}
              </button>
            );
          })}
        </div>
        <p className="muted" style={{ marginBottom: 0 }}>
          Andalucía: Decreto 84/2026 (BOJA). Sevilla: propuesta del Ayuntamiento, pendiente de publicación oficial;
          compruébalo antes de usarlo. Si la tienda está en otro municipio, añade sus dos festivos locales a mano.
        </p>
      </div>

      <div className="panel">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <div className="panel-title" style={{ margin: 0 }}>
            Festivos configurados ({festivosLista.length})
          </div>
          <div className="row">
            <button className="btn btn-sm" onClick={exportarFestivosCSV}>
              ⬇ Exportar (CSV)
            </button>
            <label className="btn btn-sm">
              ⬆ Importar (CSV)
              <input type="file" accept=".csv,text/csv" onChange={handleImportFestivosCSV} style={{ display: "none" }} />
            </label>
          </div>
        </div>

        {festivosLista.length > 0 ? (
          <div className="chips">
            {festivosLista
              .slice()
              .sort()
              .map((f) => (
                <span key={f} className="chip" title={nombreFestivoOficial(f) || ""}>
                  {fechaLarga(f)}
                  {nombreFestivoOficial(f) && <span className="muted">· {nombreFestivoOficial(f)}</span>}
                  <button
                    className="chip-btn"
                    title="Quitar"
                    onClick={() => setFestivos((prev) => prev.filter((x) => x !== f))}
                  >
                    ✕
                  </button>
                </span>
              ))}
          </div>
        ) : (
          <p className="muted">No hay festivos configurados.</p>
        )}

        <FestivoManualForm onAdd={(f) => !festivosLista.includes(f) && toggleFestivoFecha(f)} />
      </div>
    </section>
  );

  function cambiar(delta) {
    const d = new Date(planningFecha);
    d.setDate(d.getDate() + delta);
    setPlanningFecha(d);
  }
}

function FestivoManualForm({ onAdd }) {
  const [valor, setValor] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!valor) return;
    onAdd(valor);   // valor ya viene como "YYYY-MM-DD" del input type="date"
    setValor("");
  }

  return (
    <form onSubmit={handleSubmit} className="row" style={{ marginTop: 16 }}>
      <span className="muted">Añadir festivo:</span>
      <input type="date" value={valor} onChange={(e) => setValor(e.target.value)} />
      <button type="submit" className="btn btn-sm btn-primary">
        Añadir
      </button>
    </form>
  );
}

export default FestivosTab;