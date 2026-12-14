import { ChevronDown, PawPrint, Plus } from "lucide-react";
import "./PetSwitcher.css";

export default function PetSwitcher({ pet, pets = [], onSwitchPet, onAddPet, compact = false }) {
  const options = pets.length ? pets : (pet?.id || pet?.name ? [{ ...pet, id: pet.id || "legacy-pet" }] : []);
  return (
    <div className={`global-pet-switcher ${compact ? "is-compact" : ""}`}>
      <span className="global-pet-avatar" aria-hidden="true">
        {pet?.photo ? <img src={pet.photo} alt="" /> : <PawPrint size={18} />}
      </span>
      <label className="global-pet-select-wrap">
        <span className="global-pet-caption">MASCOTA ACTIVA</span>
        <select aria-label="Cambiar mascota activa" value={pet?.id || ""} onChange={(event) => onSwitchPet?.(event.target.value)} disabled={options.length < 2}>
          {options.map((item, index) => <option key={item.id || index} value={item.id}>{item.name?.trim() || "Mascota sin nombre"}</option>)}
        </select>
        {options.length > 1 && <ChevronDown className="global-pet-chevron" size={14} aria-hidden="true" />}
      </label>
      <button type="button" className="global-pet-add" onClick={onAddPet} title="Agregar otra mascota" aria-label="Agregar otra mascota">
        <Plus size={17} />
      </button>
    </div>
  );
}
