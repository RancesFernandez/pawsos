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

/**
 * Próximas fechas importantes: refuerzos de vacunas, controles y cumpleaños.
 * Devuelve vencidos y próximos 60 días, ordenados por fecha.
 */
export function getReminders(pet, entries, horizonDays = 60) {
  const today = startOfDay(new Date());
  const items = [];
  const records = entries.filter((e) => e.type === "vaccine" || e.type === "vet");

  records.forEach((record) => {
    const due = parseDay(record.nextDate);
    if (!due) return;
    // Si ya hay otro registro igual posterior a la fecha prevista, se considera cumplido.
    const done = records.some(
      (other) =>
        other.id !== record.id &&
        other.title?.trim().toLowerCase() === record.title?.trim().toLowerCase() &&
        parseDay(other.date) >= due,
    );
    if (done) return;
    items.push({ id: `rec-${record.id}`, kind: record.type, title: record.title, label: kindLabel(record), due });
  });

  const profileDue = parseDay(pet?.nextVaccineDate);
  if (profileDue) items.push({ id: "profile-vaccine", kind: "vaccine", title: "Próxima vacuna", label: "Vacuna", due: profileDue });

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
