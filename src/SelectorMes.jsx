import { MESES } from "./utils/fechas";

/** Mes y año con flechas para ir al anterior/siguiente. */
function SelectorMes({ mes, anio, onCambiar }) {
  function mover(delta) {
    const d = new Date(anio, mes + delta, 1);
    onCambiar(d.getMonth(), d.getFullYear());
  }
  return (
    <div className="row">
      <button type="button" className="btn btn-icon" onClick={() => mover(-1)} title="Mes anterior">
        ‹
      </button>
      <select value={mes} onChange={(e) => onCambiar(Number(e.target.value), anio)}>
        {MESES.map((nombre, i) => (
          <option key={i} value={i}>
            {nombre}
          </option>
        ))}
      </select>
      <input
        type="number"
        value={anio}
        onChange={(e) => onCambiar(mes, Number(e.target.value))}
        style={{ width: 90 }}
      />
      <button type="button" className="btn btn-icon" onClick={() => mover(1)} title="Mes siguiente">
        ›
      </button>
    </div>
  );
}

export default SelectorMes;
