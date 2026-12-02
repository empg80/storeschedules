import { useState } from "react";
import { horaToMinutos } from "./utils/horas";
import { textoTramos } from "./utils/turnos";

const vacio = { nombre: "", i1: "", f1: "", i2: "", f2: "" };

/** Gestión de plantillas de turno (1 tramo o jornada partida con 2 tramos). */
function PlantillasTurno({ plantillas, setPlantillas }) {
  const [form, setForm] = useState(vacio);
  const [editId, setEditId] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function guardar(e) {
    e.preventDefault();
    const nombre = form.nombre.trim();
    if (!nombre || !form.i1 || !form.f1) {
      alert("Pon un nombre y al menos el primer tramo.");
      return;
    }
    const tramos = [{ inicio: form.i1, fin: form.f1 }];
    if (form.i2 || form.f2) {
      if (!form.i2 || !form.f2) {
        alert("Completa el inicio y el fin del segundo tramo, o déjalo vacío.");
        return;
      }
      tramos.push({ inicio: form.i2, fin: form.f2 });
    }
    if (tramos.some((t) => horaToMinutos(t.fin) <= horaToMinutos(t.inicio))) {
      alert("En cada tramo, la hora de fin debe ser posterior al inicio.");
      return;
    }
    if (tramos.length === 2 && horaToMinutos(tramos[1].inicio) < horaToMinutos(tramos[0].fin)) {
      alert("El segundo tramo debe empezar después de que acabe el primero.");
      return;
    }
    if (editId) {
      setPlantillas((prev) => prev.map((p) => (p.id === editId ? { ...p, nombre, tramos } : p)));
    } else {
      setPlantillas((prev) => [...prev, { id: crypto.randomUUID(), nombre, tramos }]);
    }
    setForm(vacio);
    setEditId(null);
  }

  function editar(p) {
    setEditId(p.id);
    setForm({
      nombre: p.nombre,
      i1: p.tramos[0]?.inicio || "",
      f1: p.tramos[0]?.fin || "",
      i2: p.tramos[1]?.inicio || "",
      f2: p.tramos[1]?.fin || "",
    });
  }

  function borrar(p) {
    if (!window.confirm(`¿Borrar la plantilla "${p.nombre}"?`)) return;
    setPlantillas((prev) => prev.filter((x) => x.id !== p.id));
  }

  return (
    <div className="panel" style={{ marginTop: 24 }}>
      <div className="panel-title">Plantillas de turno</div>
      <p className="muted" style={{ marginTop: 0 }}>
        Aparecen como botones en el Planning para añadir turnos con un clic. Para jornada partida, rellena
        el segundo tramo.
      </p>

      <div className="chips" style={{ marginBottom: 12 }}>
        {plantillas.length === 0 && <span className="muted">No hay plantillas.</span>}
        {plantillas.map((p) => (
          <span key={p.id} className={"chip" + (editId === p.id ? " chip--active" : "")}>
            <b>{p.nombre}</b>&nbsp;{textoTramos(p)}
            <button className="chip-btn" title="Editar" onClick={() => editar(p)}>
              ✎
            </button>
            <button className="chip-btn" title="Borrar" onClick={() => borrar(p)}>
              ✕
            </button>
          </span>
        ))}
      </div>

      <form onSubmit={guardar} className="form-grid form-grid--plantilla">
        <label className="field">
          Nombre
          <input value={form.nombre} onChange={set("nombre")} placeholder="Ej.: Cierre" />
        </label>
        <label className="field">
          Inicio
          <input type="time" value={form.i1} onChange={set("i1")} />
        </label>
        <label className="field">
          Fin
          <input type="time" value={form.f1} onChange={set("f1")} />
        </label>
        <label className="field">
          Inicio 2º tramo
          <input type="time" value={form.i2} onChange={set("i2")} />
        </label>
        <label className="field">
          Fin 2º tramo
          <input type="time" value={form.f2} onChange={set("f2")} />
        </label>
        <div className="field field--actions">
          <button type="submit" className="btn btn-primary">
            {editId ? "Guardar" : "Añadir plantilla"}
          </button>
          {editId && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setEditId(null);
                setForm(vacio);
              }}
            >
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

export default PlantillasTurno;
