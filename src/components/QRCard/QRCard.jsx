import { useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import {
  Download,
  ExternalLink,
  ShieldCheck,
  Copy,
  Check,
  Link2,
  Printer,
  Siren,
  Share2,
} from "lucide-react";
import PetAvatar from "../PetAvatar/PetAvatar";
import { useToast } from "../Toast/Toast";
import "./QRCard.css";

export default function QRCard({ pet, setPet, onNavigate }) {
  const qrRef = useRef(null);
  const { toast, confirm } = useToast();
  const [lostNote, setLostNote] = useState(pet.lostMessage || "");
  const [savingLost, setSavingLost] = useState(false);
  const profileUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}#/pet/${pet.id}`
      : `https://tu-dominio.com/#/pet/${pet.id}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      toast("¡Enlace copiado! Ya podés compartirlo.");
    } catch {
      window.prompt("Copiá el enlace de tu ficha:", profileUrl);
    }
  };
  const shareWhatsApp = () =>
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`Ficha de ${pet.name || "mi mascota"}: ${profileUrl}`)}`,
      "_blank",
      "noopener",
    );
  const toggleLost = async () => {
    if (!pet.id) {
      toast("Primero guardá la ficha de tu mascota.", "info");
      return;
    }
    const goingLost = !pet.lost;
    const ok = await confirm({
      title: goingLost ? `¿Activar el modo “perdida” para ${pet.name || "tu mascota"}?` : "¿Ya volvió a casa?",
      message: goingLost
        ? "Quien escanee su QR verá un aviso destacado para contactarte cuanto antes."
        : "Quitaremos el aviso destacado de su ficha pública.",
      confirmLabel: goingLost ? "Activar modo perdida" : "Sí, volvió a casa",
      danger: goingLost,
    });
    if (!ok) return;
    setSavingLost(true);
    try {
      await setPet({
        ...pet,
        lost: goingLost,
        lostSince: goingLost ? new Date().toISOString() : "",
        lostMessage: goingLost ? lostNote.trim().slice(0, 300) : "",
      });
      if (!goingLost) setLostNote("");
    } finally {
      setSavingLost(false);
    }
  };
  const downloadQR = () => {
    const canvas = qrRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `qr-${(pet.name || "mascota").toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };
  const printCard = () => window.print();

  return (
    <section className="qr-page">
      <div className="qr-intro">
        <div>
          <span className="section-kicker">
            UNA HUELLITA QUE PUEDE HACER LA DIFERENCIA
          </span>
          <h2>
            Su placa, su historia. <span>♡</span>
          </h2>
          <p>
            Un código, toda la información importante. Si alguien encuentra a{" "}
            {pet.name || "tu mascota"}, podrá ayudarte a reunirlos.
          </p>
        </div>
        <div className="qr-shield">
          <ShieldCheck size={35} />
        </div>
      </div>
      <div className="qr-layout">
        <div className="qr-preview-column">
          <div className="qr-preview">
            <div className="qr-card-top">
              <span className="mini-brand">
                <span>♥</span> huellita.
              </span>
              <span className="safe-pill">
                <ShieldCheck size={12} /> FICHA SEGURA
              </span>
            </div>

            <div className="qr-pet-info">
              <PetAvatar pet={pet} size="medium" />
              <div>
                <h3>{pet.name || "Mi mascota"}</h3>
                <p>{[pet.breed, pet.species].filter(Boolean).join(" · ")}</p>

                {pet.phone?.trim() && (
                  <p className="qr-contact-phone">Tel. {pet.phone}</p>
                )}

                <span>MI FAMILIA ME ESTÁ BUSCANDO</span>
              </div>
            </div>

            <div className="qr-code-frame" ref={qrRef}>
              <QRCodeCanvas
                value={profileUrl}
                size={178}
                level="H"
                includeMargin
                bgColor="#fffefa"
                fgColor="#294b3b"
                imageSettings={{
                  src: "/favicon.svg",
                  height: 26,
                  width: 26,
                  excavate: true,
                }}
              />
            </div>
            {pet.reward?.trim() && (
              <div className="qr-reward">
                <strong>♥ Recompensa</strong>
                <span>{pet.reward}</span>
              </div>
            )}
            <div className="qr-scan-copy">
              <strong>¿Me encontraste?</strong>
              <span>
                Escaneá el código para ver cómo ayudarme a volver a casa.
              </span>
            </div>
            <div className="qr-card-footer">
              <PawMark /> <span>GRACIAS POR CUIDARME</span>
              <PawMark />
            </div>
          </div>
          <p className="qr-preview-note">
            Vista previa de la placa digital. El QR abre el perfil de emergencia
            de esta mascota.
          </p>
        </div>
        <div className="qr-actions-column">
          <div className="qr-action-card">
            <span className="action-card-icon">
              <Download size={19} />
            </span>
            <h3>Descargá tu código QR</h3>
            <p>
              Guardalo como imagen para imprimirlo en una placa, tarjeta o
              accesorio.
            </p>
            <button className="primary-button full-button" onClick={downloadQR}>
              <Download size={16} /> Descargar QR en PNG
            </button>
          </div>
          <div className="qr-action-card">
            <span className="action-card-icon action-orange">
              <Link2 size={19} />
            </span>
            <h3>Compartí su ficha</h3>
            <p>
              Mandale el enlace a familiares, cuidadores o a su veterinaria de
              confianza.
            </p>
            <button className="secondary-button full-button" onClick={copyLink}>
              <Copy size={15} /> Copiar enlace de la ficha
            </button>
            <button className="secondary-button full-button" onClick={shareWhatsApp}>
              <Share2 size={15} /> Enviar por WhatsApp
            </button>
            <button
              className="text-link-button"
              onClick={() => onNavigate("profile")}
            >
              Completar o editar datos <ExternalLink size={13} />
            </button>
          </div>
          <div className={`qr-action-card lost-mode-card${pet.lost ? " is-lost" : ""}`}>
            <span className="action-card-icon action-orange">
              <Siren size={19} />
            </span>
            <h3>{pet.lost ? "Modo perdida activado" : "Modo perdida"}</h3>
            <p>
              {pet.lost
                ? "Su ficha pública muestra un aviso destacado a quien escanee el QR."
                : "Si se pierde, activalo: su ficha mostrará un aviso destacado a quien la encuentre."}
            </p>
            {!pet.lost && (
              <label className="lost-mode-note">
                Mensaje opcional para quien la encuentre
                <textarea
                  rows="2"
                  maxLength={300}
                  value={lostNote}
                  onChange={(e) => setLostNote(e.target.value)}
                  placeholder="Ej. Se asusta con los ruidos, por favor llamame."
                />
              </label>
            )}
            <button
              className={pet.lost ? "secondary-button full-button" : "danger-button full-button"}
              onClick={toggleLost}
              disabled={savingLost}
            >
              {savingLost ? "Guardando…" : pet.lost ? "Ya volvió a casa" : "Activar modo perdida"}
            </button>
          </div>
          <div className="qr-safety-note">
            <ShieldCheck size={19} />
            <div>
              <strong>Vos decidís qué compartir</strong>
              <p>
                Esta demo guarda la información en tu navegador. Antes de
                publicar, conectaremos una base de datos y controles de
                privacidad para que el QR funcione en otros dispositivos.
              </p>
            </div>
          </div>
          <button className="print-button" onClick={printCard}>
            <Printer size={15} /> Imprimir vista de la placa
          </button>
        </div>
      </div>
    </section>
  );
}

function PawMark() {
  return <span className="paw-mark">✦</span>;
}
