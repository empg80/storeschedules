import { soportaArchivo, ultimaDescarga } from "./utils/copiaArchivo";

const hora = (d) => d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });

/** Ventana de la copia automática en archivo. */
function CopiaAutomatica({ copia, onDescargar, onCerrar }) {
  const ultima = ultimaDescarga();
  return (
    <div className="modal-fondo" onClick={onCerrar}>
      <div className="modal" role="dialog" aria-label="Copia automática" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 style={{ margin: 0 }}>💾 Copia automática</h2>
          <button className="btn btn-sm" onClick={onCerrar}>
            Cerrar
          </button>
        </div>

        {soportaArchivo ? (
          <>
            <p style={{ marginTop: 0 }}>
              Guarda todos los datos en un archivo de tu ordenador cada vez que cambia algo. Si se borran los datos del
              navegador o cambias de ordenador, puedes recuperarlo todo desde ese archivo. Ponlo en una carpeta con copia
              en la nube (OneDrive, Google Drive…) para más seguridad.
            </p>
            {copia.estado === "ok" && (
              <div className="banner banner--info">
                ✓ Guardando en <b>{copia.nombre}</b>
                {copia.ultima && <> · última copia a las {hora(copia.ultima)}</>}
              </div>
            )}
            {copia.estado === "permiso" && (
              <div className="banner banner--aviso">
                ⏸ En pausa: el navegador necesita que confirmes el permiso para <b>{copia.nombre}</b>.
                <button className="btn btn-sm btn-primary" onClick={copia.reanudar}>
                  Reanudar
                </button>
              </div>
            )}
            {copia.estado === "error" && (
              <div className="banner banner--aviso">⚠ No se pudo escribir en {copia.nombre}. Vuelve a elegir el archivo.</div>
            )}
            <div className="row">
              <button className="btn btn-primary" onClick={() => copia.vincular(true)}>
                Crear archivo de copia…
              </button>
              <button className="btn" onClick={() => copia.vincular(false)}>
                Usar un archivo existente…
              </button>
              {copia.estado !== "sin" && (
                <button className="btn btn-danger" onClick={copia.desvincular}>
                  Dejar de copiar
                </button>
              )}
            </div>
            <p className="muted">
              <b>Para usar la app en dos ordenadores:</b> guarda el archivo en una carpeta de Google Drive (u OneDrive) y, en
              el otro ordenador, pulsa «Usar un archivo existente» y elige ese mismo archivo. Los cambios de los dos se juntan
              solos: la app revisa el archivo cada 20 segundos y al volver a la ventana.
            </p>
          </>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>
              Este navegador no permite guardar automáticamente en un archivo (funciona en Chrome y Edge de ordenador).
              Descarga una copia de vez en cuando; la app te lo recordará cada semana.
            </p>
            <p className="muted">
              Última copia descargada: {ultima ? new Date(ultima).toLocaleDateString("es-ES") : "nunca"}
            </p>
            <button className="btn btn-primary" onClick={onDescargar}>
              ⬇ Descargar copia ahora
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default CopiaAutomatica;
