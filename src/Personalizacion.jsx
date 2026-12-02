import { useState } from "react";
import { COLORES_ACENTO, PERSONALIZACION_POR_DEFECTO, TEMAS, prepararLogo } from "./utils/personalizacion";

/** Ventana para poner el nombre, el logo y el color de la empresa. */
function Personalizacion({ valor, setValor, onCerrar }) {
  const [error, setError] = useState("");

  async function subirLogo(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const logo = await prepararLogo(file);
      setValor((v) => ({ ...v, logo }));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-label="Personalizar" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 style={{ margin: 0 }}>Personalizar</h2>
          <button className="btn btn-sm" onClick={onCerrar}>
            Cerrar
          </button>
        </div>

        <label className="field">
          Nombre de la empresa o de la app
          <input
            value={valor.nombre}
            onChange={(e) => setValor((v) => ({ ...v, nombre: e.target.value }))}
            placeholder={PERSONALIZACION_POR_DEFECTO.nombre}
          />
        </label>

        <div className="field" style={{ marginTop: 14 }}>
          Logo
          <div className="row">
            <div className="logo-preview">
              {valor.logo ? <img src={valor.logo} alt="Logo" /> : <span className="muted">Sin logo</span>}
            </div>
            <label className="btn btn-sm">
              Subir imagen…
              <input type="file" accept="image/*" onChange={subirLogo} style={{ display: "none" }} />
            </label>
            {valor.logo && (
              <button className="btn btn-sm btn-danger" onClick={() => setValor((v) => ({ ...v, logo: null }))}>
                Quitar logo
              </button>
            )}
          </div>
          {error && <span className="texto-error">{error}</span>}
          <span className="muted" style={{ fontWeight: 400 }}>
            Mejor PNG con fondo transparente. Se guarda solo en este navegador.
          </span>
        </div>

        <div className="field" style={{ marginTop: 14 }}>
          Color de acento
          <div className="row">
            {COLORES_ACENTO.map((c) => (
              <button
                key={c.id}
                className={"swatch" + (valor.color === c.color ? " swatch--on" : "")}
                style={{ background: c.color }}
                title={c.nombre}
                aria-label={c.nombre}
                onClick={() => setValor((v) => ({ ...v, color: c.color }))}
              />
            ))}
            <label className="swatch swatch--custom" title="Otro color">
              <input
                type="color"
                value={valor.color}
                onChange={(e) => setValor((v) => ({ ...v, color: e.target.value }))}
              />
            </label>
          </div>
        </div>

        <div className="field" style={{ marginTop: 14 }}>
          Tema
          <div className="segmentado">
            {TEMAS.map((t) => (
              <button
                key={t.id}
                className={valor.tema === t.id ? "on" : ""}
                onClick={() => setValor((v) => ({ ...v, tema: t.id }))}
              >
                {t.nombre}
              </button>
            ))}
          </div>
          <span className="muted" style={{ fontWeight: 400 }}>
            El oscuro cansa menos la vista con poca luz. "Automático" sigue la configuración del ordenador.
          </span>
        </div>

        <div className="row" style={{ marginTop: 20, justifyContent: "space-between" }}>
          <button className="btn btn-sm" onClick={() => setValor(PERSONALIZACION_POR_DEFECTO)}>
            Restablecer
          </button>
          <button className="btn btn-primary" onClick={onCerrar}>
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}

export default Personalizacion;
