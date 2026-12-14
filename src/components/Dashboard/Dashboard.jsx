import { useMemo, useState } from "react";
import {
  ArrowRight,
  Cake,
  CalendarDays,
  Heart,
  HeartPulse,
  PawPrint,
  QrCode,
  Sparkles,
  Utensils,
  Footprints,
  Plus,
  Clock3,
  ChevronRight,
  BellRing,
  CircleCheck,
  Circle,
  X,
} from "lucide-react";
import PetAvatar from "../PetAvatar/PetAvatar";
import StatCard from "../StatCard/StatCard";
import { getAgeLabel, formatDate } from "../../utils/pet";
import { getReminders, daysLabel, weightEntries } from "../../utils/reminders";
import "./Dashboard.css";

const DIARY_TYPES = ["walk", "food", "health", "memory"];

export default function Dashboard({ pet, entries, onNavigate }) {
  const age = getAgeLabel(pet.birthDate);
  const [hideGuide, setHideGuide] = useState(() => {
    try { return localStorage.getItem("huellita-guide-hidden") === "1"; } catch { return false; }
  });
  const diaryEntries = useMemo(() => entries.filter((e) => DIARY_TYPES.includes(e.type)), [entries]);
  const reminders = useMemo(() => getReminders(pet, entries).filter((r) => r.kind !== "birthday").slice(0, 4), [pet, entries]);
  const latestWeight = useMemo(() => weightEntries(entries).at(-1), [entries]);
  const steps = [
    { done: Boolean(pet.name?.trim()), label: "Poné nombre y datos básicos", go: "profile" },
    { done: Boolean(pet.photo), label: "Agregá una foto", go: "profile" },
    { done: Boolean((pet.phone || pet.whatsapp || "").trim()), label: "Cargá un teléfono de contacto para el QR", go: "profile" },
    { done: diaryEntries.length > 0, label: "Guardá su primer recuerdo", go: "diary" },
    { done: entries.some((e) => e.type === "vaccine" || e.type === "vet"), label: "Registrá una vacuna o control", go: "health" },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const hideGuideForever = () => {
    setHideGuide(true);
    try { localStorage.setItem("huellita-guide-hidden", "1"); } catch {}
  };
  const recent = useMemo(
    () =>
      [...diaryEntries]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 3),
    [diaryEntries],
  );
  const iconMap = {
    walk: Footprints,
    food: Utensils,
    health: HeartPulse,
    memory: Sparkles,
  };
  const daysToBirthday = useMemo(() => {
    if (!pet.birthDate) return null;
    const birth = new Date(`${pet.birthDate}T12:00:00`);
    const today = new Date();
    let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if (next < new Date(today.getFullYear(), today.getMonth(), today.getDate()))
      next.setFullYear(next.getFullYear() + 1);
    return Math.ceil(
      (next -
        new Date(today.getFullYear(), today.getMonth(), today.getDate())) /
        86400000,
    );
  }, [pet.birthDate]);

  return (
    <section className="dashboard-page">
      <div className="welcome-banner">
        <div className="welcome-copy">
          <span className="welcome-kicker">
            <Sparkles size={13} /> UN LUGAR HECHO CON AMOR
          </span>
          <h2>¡Qué lindo verte por acá!</h2>
          <p>
            Un día más para llenar de momentos la vida de{" "}
            {pet.name || "tu compañero"}.
          </p>
          <button
            className="welcome-button"
            onClick={() => onNavigate("diary")}
          >
            Guardar un recuerdo <ArrowRight size={15} />
          </button>
        </div>
        <div className="welcome-art">
          <div className="sun-shape" />
          <div className="art-paw">🐾</div>
          <div className="art-heart">♥</div>
          <div className="art-sparkle">✦</div>
        </div>
        <span className="banner-deco deco-one">✦</span>
        <span className="banner-deco deco-two">✧</span>
      </div>
      {doneCount < steps.length && !hideGuide && (
        <section className="guide-card" aria-label="Primeros pasos">
          <div className="guide-head">
            <div>
              <strong>Primeros pasos · {doneCount} de {steps.length}</strong>
              <div className="guide-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={doneCount}>
                <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
              </div>
            </div>
            <button type="button" className="guide-close" onClick={hideGuideForever} aria-label="Ocultar guía"><X size={16} /></button>
          </div>
          <ul>
            {steps.map((step) => (
              <li key={step.label} className={step.done ? "is-done" : ""}>
                {step.done ? <CircleCheck size={18} /> : <Circle size={18} />}
                {step.done ? <span>{step.label}</span> : <button type="button" onClick={() => onNavigate(step.go)}>{step.label} <ChevronRight size={14} /></button>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {reminders.length > 0 && (
        <section className="reminders-card" aria-label="Recordatorios">
          <div className="reminders-title"><BellRing size={18} /> <strong>Para no olvidar</strong></div>
          <ul>
            {reminders.map((r) => (
              <li key={r.id} className={r.daysLeft < 0 ? "is-overdue" : r.daysLeft <= 7 ? "is-soon" : ""}>
                <span>{r.title}<small>{r.label}</small></span>
                <em>{daysLabel(r.daysLeft)}</em>
              </li>
            ))}
          </ul>
          <button type="button" className="subtle-link" onClick={() => onNavigate("health")}>Ver salud <ArrowRight size={14} /></button>
        </section>
      )}
      <div className="section-heading">
        <div>
          <h2>El mundo de {pet.name || "tu mascota"}</h2>
          <p>Todo lo importante, en un mismo lugar.</p>
        </div>
        <button className="subtle-link" onClick={() => onNavigate("profile")}>
          Ver ficha completa <ArrowRight size={14} />
        </button>
      </div>
      <div className="dashboard-columns">
        <div className="pet-overview card-panel">
          <div className="panel-heading">
            <div>
              <h3>Mi compañero de aventuras</h3>
              <p>Una ficha que crece con ustedes.</p>
            </div>
            <button
              className="round-arrow"
              onClick={() => onNavigate("profile")}
              aria-label="Editar perfil"
            >
              <ArrowRight size={16} />
            </button>
          </div>
          <div className="pet-overview-main">
            <PetAvatar pet={pet} size="large" />
            <div className="pet-overview-copy">
              <h3>
                {pet.name || "Mi mascota"} <span>♥</span>
              </h3>
              <p>{[pet.breed, pet.species].filter(Boolean).join(" · ")}</p>
              <div className="pet-tags">
                <span>
                  <PawPrint size={12} />
                  {pet.sex || "Sin dato"}
                </span>
                <span>
                  <HeartPulse size={12} />
                  {pet.weight ? `${pet.weight} kg` : "Peso pendiente"}
                </span>
              </div>
            </div>
          </div>
          <div className="pet-mini-bio">
            {pet.bio ||
              pet.temperament ||
              "Cada mascota tiene una historia única. Agregá una pequeña presentación para compartir lo que la hace especial."}
          </div>
          <button
            className="panel-bottom-link"
            onClick={() => onNavigate("profile")}
          >
            Completar su historia <ChevronRight size={15} />
          </button>
        </div>
        <div className="quick-actions card-panel">
          <div className="panel-heading">
            <div>
              <h3>Accesos rápidos</h3>
              <p>Un poquito de cuidado cada día.</p>
            </div>
            <span className="quick-sparkle">
              <Sparkles size={16} />
            </span>
          </div>
          <button className="quick-action" onClick={() => onNavigate("qr")}>
            <span className="quick-icon green">
              <QrCode size={17} />
            </span>
            <span>
              <strong>Su placa QR</strong>
              <small>Que siempre pueda volver a casa</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button className="quick-action" onClick={() => onNavigate("diary")}>
            <span className="quick-icon orange">
              <BookIcon size={17} />
            </span>
            <span>
              <strong>Guardar un recuerdo</strong>
              <small>Un momento para no olvidar</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button
            className="quick-action"
            onClick={() => onNavigate("profile")}
          >
            <span className="quick-icon lilac">
              <HeartPulse size={17} />
            </span>
            <span>
              <strong>Actualizar sus cuidados</strong>
              <small>Rutina, alergias y veterinaria</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <div className="stats-grid">
        <StatCard
          icon={Cake}
          label="Edad actual"
          value={age}
          note="SU ETAPA"
          tone="green"
        />
        <StatCard
          icon={Heart}
          label="Peso registrado"
          value={latestWeight ? `${latestWeight.value} kg` : pet.weight ? `${pet.weight} kg` : "Sin dato"}
          note="BIENESTAR"
          tone="orange"
        />
        <StatCard
          icon={CalendarDays}
          label="Próximo cumple"
          value={
            daysToBirthday === null
              ? "Sin fecha"
              : daysToBirthday === 0
                ? "¡Hoy!"
                : `${daysToBirthday} días`
          }
          note="PARA CELEBRAR"
          tone="lilac"
        />
        <StatCard
          icon={BookIcon}
          label="Recuerdos guardados"
          value={diaryEntries.length}
          note="TU HISTORIA"
          tone="blue"
        />
      </div>
      <div className="recent-panel card-panel">
        <div className="panel-heading">
          <div>
            <h3>Huellitas recientes</h3>
            <p>Los últimos momentos que guardaste.</p>
          </div>
          <button className="subtle-link" onClick={() => onNavigate("diary")}>
            Ver diario <ArrowRight size={14} />
          </button>
        </div>
        {recent.length ? (
          <div className="recent-list">
            {recent.map((entry) => {
              const Icon = iconMap[entry.type] || Sparkles;
              return (
                <div className="recent-item" key={entry.id}>
                  <span className={`recent-icon recent-${entry.type}`}>
                    <Icon size={16} />
                  </span>
                  <div>
                    <strong>{entry.title}</strong>
                    <small>{entry.note || "Un recuerdo para guardar."}</small>
                  </div>
                  <span className="recent-date">
                    <Clock3 size={12} />
                    {formatDate(entry.date)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="recent-empty">
            <p>Tu historia está por empezar.</p>
            <button className="subtle-link" onClick={() => onNavigate("diary")}>
              <Plus size={14} /> Guardar primer recuerdo
            </button>
          </div>
        )}
      </div>
      <div className="tiny-footer">
        <PawPrint size={13} /> Hecho con amor, para quienes nos hacen mejores
        personas. <Heart size={12} fill="currentColor" />
      </div>
    </section>
  );
}
function BookIcon(props) {
  return (
    <span className="book-icon-wrap">
      <Utensils size={0} />
      <Sparkles {...props} />
    </span>
  );
}
