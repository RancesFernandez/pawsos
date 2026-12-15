import { useEffect, useMemo, useRef, useState } from "react";
import { Scale, Plus, Trash2, TrendingDown, TrendingUp, Minus, ChevronDown } from "lucide-react";
import { weightEntries } from "../../utils/reminders";
import { useToast } from "../Toast/Toast";
import "./WeightTracker.css";

const H = 104;
const PAD = { top: 14, right: 14, bottom: 22, left: 34 };
const shortDate = (d) => new Date(d).toLocaleDateString("es-UY", { day: "numeric", month: "short" });

export default function WeightTracker({ entries, setEntries, pet }) {
  const { toast } = useToast();
  const [value, setValue] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [showList, setShowList] = useState(false);
  const [width, setWidth] = useState(0);
  const wrapRef = useRef(null);
  const points = useMemo(() => weightEntries(entries), [entries]);

  // El gráfico se dibuja al ancho real del contenedor para no deformar textos ni puntos.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setWidth(Math.round(el.clientWidth));
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const add = (e) => {
    e.preventDefault();
    const kg = Number(String(value).replace(",", "."));
    if (!Number.isFinite(kg) || kg <= 0 || kg > 999) {
      toast("Ingresá un peso válido en kilos.", "error");
      return;
    }
    setEntries((current) => [
      {
        id: crypto.randomUUID?.() || String(Date.now()),
        type: "weight",
        title: `${kg} kg`,
        value: Math.round(kg * 100) / 100,
        date: new Date(`${date}T12:00:00`).toISOString(),
        petId: pet.id || "",
      },
      ...current,
    ]);
    setValue("");
    toast("Peso registrado ✓");
  };
  const remove = (id) => setEntries((current) => current.filter((x) => x.id !== id));

  const chart = useMemo(() => {
    if (points.length < 2 || width < 120) return null;
    const values = points.map((p) => Number(p.value));
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const t0 = new Date(points[0].date).getTime();
    const t1 = new Date(points[points.length - 1].date).getTime();
    const tSpan = t1 - t0 || 1;
    const x = (p) => PAD.left + ((new Date(p.date).getTime() - t0) / tSpan) * (width - PAD.left - PAD.right);
    const y = (p) => PAD.top + (1 - (Number(p.value) - min) / span) * (H - PAD.top - PAD.bottom);
    return {
      min,
      max,
      line: points.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(p).toFixed(1)}`).join(" "),
      dots: points.map((p) => ({ id: p.id, cx: x(p), cy: y(p), label: `${p.value} kg · ${new Date(p.date).toLocaleDateString("es-UY")}` })),
    };
  }, [points, width]);

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  const diff = last && prev ? Number(last.value) - Number(prev.value) : 0;
  const Trend = diff > 0.05 ? TrendingUp : diff < -0.05 ? TrendingDown : Minus;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section className="weight-card" aria-label="Seguimiento de peso">
      <div className="weight-head">
        <div className="weight-title">
          <h3><Scale size={17} /> Seguimiento de peso</h3>
          <p>Un cambio brusco de peso puede ser una señal para consultar al veterinario.</p>
        </div>
        {last && (
          <div className="weight-now">
            <strong>{last.value} kg</strong>
            {prev && <span className={diff > 0.05 ? "up" : diff < -0.05 ? "down" : ""}><Trend size={13} /> {diff > 0 ? "+" : ""}{diff.toFixed(2)} kg</span>}
          </div>
        )}
      </div>
      <div className="weight-body">
        <div className="weight-visual" ref={wrapRef}>
          {points.length >= 2 ? (
            chart && (
              <div className="weight-chart">
                <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} role="img" aria-label={`Evolución del peso: de ${points[0].value} a ${last.value} kilos`}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={H - PAD.bottom} y2={H - PAD.bottom} className="axis" />
                  <text x={PAD.left - 6} y={PAD.top + 4} textAnchor="end">{chart.max}</text>
                  <text x={PAD.left - 6} y={H - PAD.bottom} textAnchor="end">{chart.min}</text>
                  <text x={PAD.left} y={H - 6} textAnchor="start">{shortDate(points[0].date)}</text>
                  <text x={width - PAD.right} y={H - 6} textAnchor="end">{shortDate(last.date)}</text>
                  <path d={chart.line} className="line" />
                  {chart.dots.map((d) => (
                    <circle key={d.id} cx={d.cx} cy={d.cy} r="3.5" className="dot"><title>{d.label}</title></circle>
                  ))}
                </svg>
              </div>
            )
          ) : (
            <p className="weight-empty">{points.length ? "Registrá otro peso para ver la evolución." : "Todavía no hay pesos registrados."}</p>
          )}
        </div>
        <form className="weight-form" onSubmit={add}>
          <label>Peso (kg)
            <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ej. 12,4" required />
          </label>
          <label>Fecha
            <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <button className="primary-button" type="submit"><Plus size={16} /> Registrar</button>
        </form>
      </div>
      {points.length > 0 && (
        <>
          <button type="button" className="weight-toggle" onClick={() => setShowList((v) => !v)} aria-expanded={showList}>
            {showList ? "Ocultar" : "Ver"} registros ({points.length})
            <ChevronDown size={15} className={showList ? "is-flipped" : ""} />
          </button>
          {showList && (
            <ul className="weight-list">
              {[...points].reverse().map((p) => (
                <li key={p.id}>
                  <span>{new Date(p.date).toLocaleDateString("es-UY")}</span>
                  <strong>{p.value} kg</strong>
                  <button type="button" onClick={() => remove(p.id)} aria-label={`Eliminar peso del ${new Date(p.date).toLocaleDateString("es-UY")}`}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
