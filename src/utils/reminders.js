const DAY = 86400000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const parseDay = (value) => {
  if (!value) return null;
  const d = new Date(String(value).length <= 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(d.getTime()) ? null : startOfDay(d);
};

export const healthKinds = {
  vaccine: { label: "Vacuna", type: "vaccine" },
  checkup: { label: "Control veterinario", type: "vet" },
  deworm: { label: "Desparasitación", type: "vet" },
  flea: { label: "Antipulgas", type: "vet" },
  vet: { label: "Visita veterinaria", type: "vet" },
};

export const kindLabel = (entry) =>
  healthKinds[entry.subtype]?.label || (entry.type === "vaccine" ? "Vacuna" : "Visita veterinaria");

const normalize = (text = "") =>
  String(text).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");

export const seriesKeyOf = (entry) => `${entry.subtype || entry.type}::${normalize(entry.title)}`;

export const isHealthEntry = (entry) => entry.type === "vaccine" || entry.type === "vet";

/**
 * Agrupa los registros de salud en "series": todas las aplicaciones de la misma
 * vacuna (o del mismo control, desparasitación, etc.) quedan juntas.
 * No requiere migrar datos: los registros viejos con el mismo tipo y nombre se unen solos.
 */
export function groupHealthSeries(entries) {
  const map = new Map();
  entries.filter(isHealthEntry).forEach((entry) => {
    const key = seriesKeyOf(entry);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(entry);
  });
  const today = startOfDay(new Date());
  return [...map.entries()]
    .map(([key, items]) => {
      const sorted = [...items].sort((a, b) => new Date(b.date) - new Date(a.date));
      const latest = sorted[0];
      const due = parseDay(latest.nextDate);
      return {
        key,
        title: String(latest.title || "").trim(),
        type: latest.type,
        subtype: latest.subtype,
        label: kindLabel(latest),
        items: sorted,
        latest,
        due,
        daysLeft: due ? Math.round((due - today) / DAY) : null,
      };
    })
    .sort((a, b) => {
      const aOver = a.daysLeft !== null && a.daysLeft < 0;
      const bOver = b.daysLeft !== null && b.daysLeft < 0;
      if (aOver !== bOver) return aOver ? -1 : 1;
      return new Date(b.latest.date) - new Date(a.latest.date);
    });
}

/**
 * Próximas fechas importantes: refuerzos de vacunas, controles y cumpleaños.
 * Solo la aplicación más reciente de cada serie genera recordatorio, así que al
 * registrar una nueva aplicación el recordatorio anterior se renueva solo.
 */
export function getReminders(pet, entries, horizonDays = 60) {
  const today = startOfDay(new Date());
  const items = [];

  groupHealthSeries(entries).forEach((series) => {
    if (!series.due) return;
    items.push({
      id: `rec-${series.latest.id}`,
      seriesKey: series.key,
      kind: series.type,
      title: series.title,
      label: series.label,
      due: series.due,
    });
  });

  // La fecha de vacuna de la ficha se considera cumplida si ya se registró una vacuna desde esa fecha.
  const profileDue = parseDay(pet?.nextVaccineDate);
  if (profileDue) {
    const covered = entries.some((e) => e.type === "vaccine" && parseDay(e.date) >= profileDue);
    if (!covered) items.push({ id: "profile-vaccine", kind: "vaccine", title: "Próxima vacuna", label: "Vacuna", due: profileDue, fromProfile: true });
  }

  const birth = parseDay(pet?.birthDate);
  if (birth) {
    let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if (next < today) next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
    const turns = next.getFullYear() - birth.getFullYear();
    items.push({ id: "birthday", kind: "birthday", title: `Cumpleaños${turns > 0 ? ` n.º ${turns}` : ""}`, label: "Para celebrar", due: next });
  }

  return items
    .map((item) => ({ ...item, daysLeft: Math.round((item.due - today) / DAY) }))
    .filter((item) => item.daysLeft <= horizonDays)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

/** Sugiere la próxima fecha repitiendo el intervalo que tuvo la aplicación anterior. */
export function suggestNextDate(latest, newDate) {
  const prevDate = parseDay(latest?.date);
  const prevNext = parseDay(latest?.nextDate);
  if (!prevDate || !prevNext || !newDate) return "";
  const gap = Math.round((prevNext - prevDate) / DAY);
  if (gap <= 0) return "";
  const base = parseDay(newDate);
  if (!base) return "";
  const out = new Date(base.getTime() + gap * DAY);
  return `${out.getFullYear()}-${String(out.getMonth() + 1).padStart(2, "0")}-${String(out.getDate()).padStart(2, "0")}`;
}

export function daysLabel(days) {
  if (days < -1) return `Venció hace ${-days} días`;
  if (days === -1) return "Venció ayer";
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  return `En ${days} días`;
}

export const weightEntries = (entries) =>
  entries
    .filter((e) => e.type === "weight" && Number.isFinite(Number(e.value)))
    .sort((a, b) => new Date(a.date) - new Date(b.date));
