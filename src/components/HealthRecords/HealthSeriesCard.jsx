import { useEffect, useRef, useState } from "react";
import { Syringe, Stethoscope, ChevronDown, RefreshCw, Trash2, CheckCircle2 } from "lucide-react";
import { daysLabel, suggestNextDate } from "../../utils/reminders";

const todayISO = () => new Date().toISOString().slice(0, 10);
const fmt = (value) => {
  if (!value) return "";
  const d = new Date(String(value).length <= 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("es-UY");
};

function statusOf(series) {
  if (series.daysLeft === null) return { tone: "none", text: "Sin próxima fecha" };
  if (series.daysLeft < 0) return { tone: "overdue", text: daysLabel(series.daysLeft) };
  if (series.daysLeft <= 7) return { tone: "soon", text: daysLabel(series.daysLeft) };
  return { tone: "ok", text: daysLabel(series.daysLeft) };
}

export default function HealthSeriesCard({ series, open, renewing, defaultVet, onToggle, onStartRenew, onCancelRenew, onRenew, onRemove }) {
  const isVaccine = series.type === "vaccine";
  const status = statusOf(series);
  const panelId = `series-${series.key.replace(/[^a-z0-9]/gi, "-")}`;
  const formRef = useRef(null);

  const [date, setDate] = useState(todayISO());
  const [nextDate, setNextDate] = useState("");
  const [vet, setVet] = useState(series.latest.vetName || defaultVet || "");
  const [note, setNote] = useState("");
  const [nextTouched, setNextTouched] = useState(false);

  // Al abrir el formulario de renovación, se prepara con datos de la aplicación anterior.
  useEffect(() => {
    if (!renewing) return;
    const d = todayISO();
    setDate(d);
    setNextDate(suggestNextDate(series.latest, d));
    setNextTouched(false);
    setVet(series.latest.vetName || defaultVet || "");
    setNote("");
    formRef.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renewing]);

  const changeDate = (value) => {
    setDate(value);
    if (!nextTouched) setNextDate(suggestNextDate(series.latest, value));
  };

  const submit = (event) => {
    event.preventDefault();
    onRenew({ date, nextDate, vet, note });
  };

  return (
    <article className={`health-series is-${status.tone}${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="health-series-head"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className={`health-record-icon${isVaccine ? " vaccine" : ""}`}>
          {isVaccine ? <Syringe size={19} /> : <Stethoscope size={19} />}
        </span>
        <span className="health-series-main">
          <strong>{series.title}</strong>
          <small>
            {series.label} · {series.items.length} {series.items.length === 1 ? "aplicación" : "aplicaciones"} · última {fmt(series.latest.date)}
          </small>
        </span>
        <span className={`series-chip tone-${status.tone}`}>{status.text}</span>
        <ChevronDown size={18} className="series-chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="health-series-body" id={panelId}>
          {series.due && (
            <p className="series-next">
              Próxima fecha: <strong>{series.due.toLocaleDateString("es-UY")}</strong>
            </p>
          )}

          {renewing ? (
            <form className="renew-form" onSubmit={submit} ref={formRef}>
              <h5><RefreshCw size={15} /> Registrar nueva aplicación</h5>
              <div className="renew-grid">
                <label>
                  Fecha de aplicación *
                  <input type="date" required value={date} onChange={(e) => changeDate(e.target.value)} />
                </label>
                <label>
                  Próxima fecha
                  <input
                    type="date"
                    value={nextDate}
                    min={date}
                    onChange={(e) => { setNextDate(e.target.value); setNextTouched(true); }}
                  />
                </label>
              </div>
              <label>
                Veterinaria o profesional
                <input value={vet} onChange={(e) => setVet(e.target.value)} placeholder="Nombre de la veterinaria" />
              </label>
              <label>
                Notas
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lote, observaciones..." />
              </label>
              {suggestNextDate(series.latest, date) && !nextTouched && (
                <p className="renew-hint">Sugerimos la misma separación que la vez anterior. Podés cambiarla o dejarla vacía si no hay próxima fecha.</p>
              )}
              <div className="renew-actions">
                <button type="submit" className="primary-button"><CheckCircle2 size={16} /> Guardar aplicación</button>
                <button type="button" className="ghost-button" onClick={onCancelRenew}>Cancelar</button>
              </div>
            </form>
          ) : (
            <button type="button" className="renew-button" onClick={onStartRenew}>
              <RefreshCw size={16} /> {series.daysLeft !== null && series.daysLeft <= 7 ? "Ya se aplicó · renovar" : "Registrar nueva aplicación"}
            </button>
          )}

          <h5 className="series-history-title">Historial</h5>
          <ol className="series-history">
            {series.items.map((item, index) => (
              <li key={item.id}>
                <span className="series-dot" aria-hidden="true" />
                <div className="series-history-main">
                  <div className="series-history-row">
                    <strong>{fmt(item.date)}</strong>
                    {index === 0 && <em>Última</em>}
                  </div>
                  {(item.vetName || item.nextDate) && (
                    <small>
                      {item.vetName}
                      {item.vetName && item.nextDate ? " · " : ""}
                      {item.nextDate ? `Próxima: ${fmt(item.nextDate)}` : ""}
                    </small>
                  )}
                  {item.note && <p>{item.note}</p>}
                </div>
                <button
                  type="button"
                  className="health-delete"
                  onClick={() => onRemove(item, series.items.length === 1)}
                  aria-label={`Eliminar aplicación del ${fmt(item.date)}`}
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  );
}
