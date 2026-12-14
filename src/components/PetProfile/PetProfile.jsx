import { useEffect, useState } from "react";
import {
  Save,
  ShieldCheck,
  Heart,
  Stethoscope,
  Utensils,
  Phone,
  MapPin,
  PawPrint,
  Info,
} from "lucide-react";
import PetAvatar from "../PetAvatar/PetAvatar";
import "./PetProfile.css";

const sections = [
  {
    id: "basic",
    title: "Sobre mi mascota",
    subtitle: "Lo que la hace única",
    icon: PawPrint,
  },
  {
    id: "contact",
    title: "Su familia",
    subtitle: "Cómo encontrarte",
    icon: Phone,
  },
  {
    id: "health",
    title: "Salud y cuidados",
    subtitle: "Información importante",
    icon: Stethoscope,
  },
  {
    id: "routine",
    title: "Su rutina",
    subtitle: "Pequeños detalles que ayudan",
    icon: Utensils,
  },
];

const fields = {
  basic: [
    ["name", "Nombre", "text"],
    [
      "species",
      "Especie",
      "select",
      [
        "Perro",
        "Gato",
        "Conejo",
        "Ave",
        "Pez",
        "Reptil",
        "Roedor",
        "Hurón",
        "Caballo",
        "Otro",
      ],
    ],
    [
      "animalType",
      "Tipo de animal",
      "select",
      [
        "Mascota doméstica",
        "Animal de asistencia",
        "Animal de granja",
        "Animal exótico",
        "Fauna silvestre rescatada",
        "Otro",
      ],
    ],
    ["breed", "Raza", "text"],
    ["birthDate", "Fecha de nacimiento", "date"],
    ["sex", "Sexo", "select", ["Hembra", "Macho", "No especificado"]],
    ["weight", "Peso (kg)", "number"],
    ["color", "Color y señas particulares", "text"],
    ["microchip", "N.º de microchip", "text"],
    ["temperament", "Personalidad", "text"],
    ["bio", "Una pequeña presentación", "textarea"],
    ["reward", "Recompensa (opcional)", "text"],
  ],
  contact: [
    ["ownerName", "Nombre de contacto", "text"],
    ["phone", "Teléfono de contacto", "tel"],
    ["whatsapp", "WhatsApp (con código de país)", "tel"],
    ["email", "Email", "email"],
    ["city", "Ciudad / zona", "text"],
    ["vetName", "Veterinaria de confianza", "text"],
    ["vetPhone", "Teléfono de la veterinaria", "tel"],
  ],
  health: [
    ["vaccines", "Vacunas al día", "select", ["Sí", "No", "No estoy seguro/a"]],
    ["nextVaccineDate", "Próxima vacuna / refuerzo", "date"],
    ["lastVetVisit", "Última visita veterinaria", "date"],
    [
      "sterilized",
      "¿Está castrada/o?",
      "select",
      ["Sí", "No", "No aplica", "No estoy seguro/a"],
    ],
    ["allergies", "Alergias", "text"],
    ["conditions", "Condiciones médicas importantes", "textarea"],
    ["medication", "Medicamentos y dosis", "textarea"],
    ["fears", "Miedos o cosas que evitar", "textarea"],
    ["emergencyNotes", "Qué hacer en una emergencia", "textarea"],
  ],
  routine: [
    ["food", "Alimento habitual", "text"],
    ["foodAmount", "Porción por comida", "text"],
    ["foodSchedule", "Horarios de comida", "text"],
    ["walkNotes", "Paseos y actividad", "textarea"],
  ],
};

export default function PetProfile({
  pet,
  pets = [],
  onSwitchPet,
  onAddPet,
  setPet,
  onNavigate,
}) {
  const [draft, setDraft] = useState(pet);
  useEffect(() => {
    setDraft(pet);
    setSaved(false);
    setSection("basic");
  }, [pet.id]);
  const [saved, setSaved] = useState(false);
  const [section, setSection] = useState("basic");

  const change = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };
  const save = (event) => {
    event.preventDefault();
    setPet({ ...draft, updatedAt: new Date().toISOString() });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2800);
  };

  // The progress reflects the whole useful profile, not just the three
  // essential fields. "Recompensa" is intentionally excluded because it is optional.
  const completionFields = Object.values(fields)
    .flat()
    .filter(([key]) => key !== "reward")
    .map(([key]) => key);
  if (draft.species === "Otro") completionFields.push("speciesOther");
  if (draft.animalType === "Otro") completionFields.push("animalTypeOther");
  const completedFields = completionFields.filter((key) =>
    String(draft[key] ?? "").trim(),
  ).length;
  const completion = Math.round(
    (completedFields / Math.max(completionFields.length, 1)) * 100,
  );

  return (
    <section className="profile-page">
      <div className="pet-switcher card-panel">
        <div className="pet-switcher-copy">
          <span className="section-kicker">MIS MASCOTAS</span>
          <strong>Cada huellita tiene su propio espacio</strong>
          <small>Cambiá de mascota para consultar o editar su ficha.</small>
        </div>
        <div className="pet-switcher-controls">
          <label
            className="pet-switcher-select-label"
            htmlFor="pet-profile-select"
          >
            Mascota activa
          </label>
          <select
            id="pet-profile-select"
            value={pet.id || ""}
            onChange={(e) => onSwitchPet?.(e.target.value)}
          >
            {pets.map((item, index) => (
              <option key={item.id || index} value={item.id}>
                {item.name || "Mascota sin nombre"}
              </option>
            ))}
          </select>
          <button type="button" className="secondary-button" onClick={onAddPet}>
            <PawPrint size={16} /> Agregar mascota
          </button>
        </div>
      </div>
      <div className="profile-hero">
        <PetAvatar
          pet={draft}
          size="large"
          editable
          onPhotoChange={(photo) => change("photo", photo)}
        />
        <div className="profile-hero-copy">
          <span className="section-kicker">ESTA ES MI HISTORIA</span>
          <h2>Conocé mejor a {draft.name || "tu mascota"}</h2>
          <p>
            Cuanto más nos contás, mejor podemos cuidar de ella. Los campos son
            opcionales.
          </p>
          <button className="profile-qr-link" onClick={() => onNavigate("qr")}>
            <ShieldCheck size={15} /> Ver su ficha de emergencia
          </button>
        </div>
        <div className="profile-completion">
          <span>Tu ficha</span>
          <strong>{completion}%</strong>
          <div>
            <i
              style={{
                width: `${completion}%`,
              }}
            />
          </div>
          <small>
            {completedFields} de {completionFields.length} datos completados
          </small>
        </div>
      </div>
      <div className="profile-layout">
        <aside className="profile-section-nav">
          {sections.map(({ id, title, subtitle, icon: Icon }) => (
            <button
              key={id}
              className={section === id ? "chosen" : ""}
              onClick={() => setSection(id)}
            >
              <Icon size={18} />
              <span>
                <strong>{title}</strong>
                <small>{subtitle}</small>
              </span>
            </button>
          ))}
        </aside>
        <form className="profile-form" onSubmit={save}>
          {sections
            .filter((item) => item.id === section)
            .map(({ id, title, subtitle, icon: Icon }) => (
              <div key={id}>
                <div className="profile-form-heading">
                  <span className="profile-form-icon">
                    <Icon size={19} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{subtitle}</p>
                  </div>
                </div>
                <div className="profile-fields">
                  {fields[id].map(([key, label, type, options]) => (
                    <label
                      key={key}
                      className={type === "textarea" ? "field-wide" : ""}
                    >
                      {label}
                      {type === "select" ? (
                        <select
                          value={draft[key] || ""}
                          onChange={(e) => change(key, e.target.value)}
                        >
                          <option value="">Elegí una opción…</option>
                          {options.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      ) : type === "textarea" ? (
                        <textarea
                          rows={3}
                          value={draft[key] || ""}
                          onChange={(e) => change(key, e.target.value)}
                          placeholder={
                            key === "bio"
                              ? "Contanos un poquito más..."
                              : `Ingresá ${label.toLowerCase()} (opcional)`
                          }
                        />
                      ) : (
                        <input
                          type={type}
                          min={type === "number" ? 0 : undefined}
                          step={type === "number" ? "0.1" : undefined}
                          value={draft[key] || ""}
                          onChange={(e) => change(key, e.target.value)}
                          placeholder={
                            key === "reward"
                              ? "Ej. $1.000 o una recompensa simbólica"
                              : label
                          }
                        />
                      )}
                      {type === "select" && draft[key] === "Otro" && (
                        <input
                          aria-label={`${label}: especificar`}
                          value={draft[key + "Other"] || ""}
                          onChange={(e) =>
                            change(key + "Other", e.target.value)
                          }
                          placeholder={`¿Cuál es la ${label.toLowerCase()}?`}
                          required
                        />
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          <div className="profile-form-footer">
            <span>
              <Info size={14} /> Podés dejar en blanco lo que prefieras.
            </span>
            <button className="primary-button" type="submit">
              <Save size={16} />
              {saved ? "¡Guardado!" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
