import { useEffect, useMemo, useState } from "react";
import { Syringe, Stethoscope, Plus, CalendarDays, ChevronDown, RefreshCw } from "lucide-react";
import "./HealthRecords.css";
import Pagination from "../Pagination/Pagination";
import WeightTracker from "../WeightTracker/WeightTracker";
import HealthSeriesCard from "./HealthSeriesCard";
import { healthKinds, getReminders, daysLabel, groupHealthSeries, seriesKeyOf } from "../../utils/reminders";
import { useToast } from "../Toast/Toast";

const todayISO = () => new Date().toISOString().slice(0, 10);
const COMMON_VACCINES = ["Antirrábica", "Séxtuple", "Óctuple", "Tos de las perreras", "Triple felina", "Leucemia felina"];
const FILTERS = [
  { id: "all", label: "Todo" },
  { id: "vaccine", label: "Vacunas" },
  { id: "other", label: "Controles y otros" },
];

export default function HealthRecords({ entries, setEntries, pet }) {
  const { toast, confirm } = useToast();
  const [kind, setKind] = useState("vaccine");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [nextDate, setNextDate] = useState("");
  const [notes, setNotes] = useState("");
  const [vet, setVet] = useState(pet.vetName || "");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [openKey, setOpenKey] = useState(null);
  const [renewKey, setRenewKey] = useState(null);
  const pageSize = 6;

  const allSeries = useMemo(() => groupHealthSeries(entries), [entries]);
  const series = useMemo(
    () =>
      allSeries.filter((s) =>
        filter === "all" ? true : filter === "vaccine" ? s.type === "vaccine" : s.type !== "vaccine",
      ),
    [allSeries, filter],
  );
  const totalApplications = allSeries.reduce((sum, s) => sum + s.items.length, 0);
  const pageSeries = series.slice((page - 1) * pageSize, page * pageSize);

  const titleOptions = useMemo(() => {
    const own = allSeries.filter((s) => s.subtype === kind).map((s) => s.title);
    const base = kind === "vaccine" ? COMMON_VACCINES : [];
    return [...new Set([...own, ...base])];
  }, [allSeries, kind]);

  // Si la página queda vacía (por ejemplo al eliminar), se vuelve a la última válida.
  useEffect(() => {
    const pages = Math.max(1, Math.ceil(series.length / pageSize));
    if (page > pages) setPage(pages);
  }, [series.length, page]);

  const newRecord = ({ type, subtype, title: t, date: d, nextDate: n, note, vetName }) => ({
    id: crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type,
    subtype,
    title: t,
    date: new Date(`${d}T12:00:00`).toISOString(),
    nextDate: n || "",
    note: (note || "").trim(),
    vetName: (vetName || "").trim(),
    petId: pet.id || "",
  });

  const add = (event) => {
    event.preventDefault();
    if (!title.trim() || !date) return;
    if (nextDate && nextDate < date) {
      toast("La próxima fecha tiene que ser posterior a la fecha del registro.", "error");
      return;
    }
    const record = newRecord({
      type: healthKinds[kind].type,
      subtype: kind,
      title: title.trim(),
      date,
      nextDate,
      note: notes,
      vetName: vet,
    });
    const key = seriesKeyOf(record);
    const existing = allSeries.find((s) => s.key === key);
    setEntries((current) => [record, ...current]);
    setFilter("all");
    setPage(1);
    setOpenKey(key);
    setRenewKey(null);
    setTitle("");
    setNextDate("");
    setNotes("");
    setFormOpen(false);
    toast(existing ? `Se sumó una aplicación a “${existing.title}” ✓` : "Registro de salud guardado ✓");
  };

  const renew = (s, { date: d, nextDate: n, vet: v, note }) => {
    if (!d) return;
    if (n && n < d) {
      toast("La próxima fecha tiene que ser posterior a la aplicación.", "error");
      return;
    }
    const record = newRecord({
      type: s.type,
      subtype: s.subtype || (s.type === "vaccine" ? "vaccine" : "vet"),
      title: s.title,
      date: d,
      nextDate: n,
      note,
      vetName: v,
    });
    setEntries((current) => [record, ...current]);
    setRenewKey(null);
    toast(n ? "Aplicación registrada. Recordatorio renovado ✓" : "Aplicación registrada ✓");
  };

  const remove = async (record, isLast) => {
    const ok = await confirm({
      title: isLast ? "¿Eliminar este registro?" : "¿Eliminar esta aplicación?",
      message: isLast
        ? `Es la única aplicación de “${record.title}”, así que se quitará del historial de salud.`
        : `Se quitará la aplicación del ${new Date(record.date).toLocaleDateString("es-UY")} de “${record.title}”.`,
      confirmLabel: "Eliminar",
      danger: true,
    });
    if (ok) setEntries((current) => current.filter((e) => e.id !== record.id));
  };

  const reminders = getReminders(pet, entries).filter((r) => r.kind !== "birthday");

  const goToSeries = (key, startRenew) => {
    setFilter("all");
    const index = allSeries.findIndex((s) => s.key === key);
    if (index >= 0) setPage(Math.floor(index / pageSize) + 1);
    setOpenKey(key);
    setRenewKey(startRenew ? key : null);
    window.setTimeout(() => {
      document.getElementById(`hs-${key.replace(/[^a-z0-9]/gi, "-")}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  };

  const onReminder = (r) => {
    if (r.seriesKey) return goToSeries(r.seriesKey, true);
    // Recordatorio de la ficha: se prepara el formulario para registrar la vacuna.
    setKind("vaccine");
    setFormOpen(true);
    window.setTimeout(() => document.getElementById("health-form")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  return (
    <section className="health-page">
      <div className="health-hero">
        <div className="health-hero-icon">
          <Stethoscope size={28} />
        </div>
        <div>
          <span className="section-kicker">CUIDAR TAMBIÉN ES RECORDAR</span>
          <h2>La salud de {pet.name || "tu mascota"}</h2>
          <p>
            Tené a mano vacunas, controles y próximas fechas importantes. Este
            registro te ayuda a organizarte, pero no sustituye las indicaciones
            de tu veterinario.
          </p>
        </div>
      </div>
      {reminders.length > 0 && (
        <div className="health-reminders" role="region" aria-label="Próximas fechas">
          <strong>Próximas fechas</strong>
          <ul>
            {reminders.slice(0, 4).map((r) => (
              <li key={r.id} className={r.daysLeft < 0 ? "is-overdue" : r.daysLeft <= 7 ? "is-soon" : ""}>
                <span>{r.title}</span>
                <small>{daysLabel(r.daysLeft)}</small>
                <button type="button" onClick={() => onReminder(r)}>
                  <RefreshCw size={12} /> {r.seriesKey ? "Ya se aplicó" : "Registrar"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <WeightTracker entries={entries} setEntries={setEntries} pet={pet} />
      <div className="health-layout">
        <div className={`health-form-wrap${formOpen ? " is-open" : ""}`} id="health-form">
          <button
            type="button"
            className="health-form-toggle"
            onClick={() => setFormOpen((v) => !v)}
            aria-expanded={formOpen}
            aria-controls="health-form-body"
          >
            <span><Plus size={18} /> Agregar un registro</span>
            <ChevronDown size={18} />
          </button>
          <form className="health-form" id="health-form-body" onSubmit={add}>
            <h3>
              <Plus size={18} /> Agregar un registro
            </h3>
            <label>
              Tipo de registro
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                {Object.entries(healthKinds).map(([value, item]) => (
                  <option key={value} value={value}>{item.label}</option>
                ))}
              </select>
            </label>
            <label>
              {kind === "vaccine"
                ? "Nombre de la vacuna *"
                : kind === "vet" || kind === "checkup"
                  ? "Motivo de la visita *"
                  : "Producto o detalle *"}
              <input
                required
                list="health-title-options"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={kind === "vaccine" ? "Ej. Antirrábica" : "Ej. Control anual"}
              />
              <datalist id="health-title-options">
                {titleOptions.map((o) => <option key={o} value={o} />)}
              </datalist>
            </label>
            <p className="form-hint">
              Si ya existe uno con el mismo nombre, se suma a su historial y renueva el recordatorio.
            </p>
            <div className="form-row">
              <label>
                Fecha *
                <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <label>
                Próxima fecha
                <input type="date" min={date} value={nextDate} onChange={(e) => setNextDate(e.target.value)} />
              </label>
            </div>
            <label>
              Veterinaria o profesional
              <input value={vet} onChange={(e) => setVet(e.target.value)} placeholder="Nombre de la veterinaria" />
            </label>
            <label>
              Notas
              <textarea
                rows="3"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Indicaciones, lote, observaciones..."
              />
            </label>
            <button className="primary-button" type="submit">
              Guardar registro
            </button>
          </form>
        </div>
        <div className="health-history">
          <div className="health-history-heading">
            <div>
              <h3>Historial de salud</h3>
              <p>
                {allSeries.length} {allSeries.length === 1 ? "registro" : "registros"} · {totalApplications}{" "}
                {totalApplications === 1 ? "aplicación" : "aplicaciones"}
              </p>
            </div>
            <CalendarDays size={23} />
          </div>
          {allSeries.length > 0 && (
            <div className="health-filters" role="tablist" aria-label="Filtrar registros">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  className={filter === f.id ? "is-active" : ""}
                  onClick={() => { setFilter(f.id); setPage(1); }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
          {pageSeries.length ? (
            <div className="health-series-list">
              {pageSeries.map((s) => (
                <div key={s.key} id={`hs-${s.key.replace(/[^a-z0-9]/gi, "-")}`}>
                  <HealthSeriesCard
                    series={s}
                    open={openKey === s.key}
                    renewing={renewKey === s.key}
                    defaultVet={pet.vetName || ""}
                    onToggle={() => {
                      setOpenKey((k) => (k === s.key ? null : s.key));
                      if (renewKey === s.key) setRenewKey(null);
                    }}
                    onStartRenew={() => setRenewKey(s.key)}
                    onCancelRenew={() => setRenewKey(null)}
                    onRenew={(data) => renew(s, data)}
                    onRemove={remove}
                  />
                </div>
              ))}
            </div>
          ) : allSeries.length ? (
            <div className="health-empty">
              <h4>Nada en esta categoría</h4>
              <p>Probá con otro filtro.</p>
            </div>
          ) : (
            <div className="health-empty">
              <Syringe size={30} />
              <h4>Todo empieza con un registro</h4>
              <p>
                Agregá una vacuna o una visita para tener el historial de salud
                ordenado.
              </p>
            </div>
          )}
          <Pagination page={page} pageSize={pageSize} total={series.length} onChange={setPage} label="registros" />
        </div>
      </div>
    </section>
  );
}
