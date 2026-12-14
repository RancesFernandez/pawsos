import { useState } from "react";
import {
  UserRound, Mail, KeyRound, Download, Trash2, ShieldCheck, Lock, Globe, LogOut, Save,
} from "lucide-react";
import {
  EmailAuthProvider, GoogleAuthProvider, deleteUser, reauthenticateWithCredential,
  reauthenticateWithPopup, sendPasswordResetEmail, updateProfile,
} from "firebase/auth";
import { auth, firebaseConfigured, googleProvider } from "../../firebase";
import { deleteAllUserData, exportUserData, resetEntriesCache } from "../../services/firebaseData";
import { authErrorMessage } from "../../utils/authErrors";
import { useToast } from "../Toast/Toast";
import "./Account.css";

const download = (filename, data) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export default function Account({ user, pet, pets, entries, points, onLogout, onWiped }) {
  const { toast, confirm } = useToast();
  const [name, setName] = useState(user?.displayName || "");
  const [busy, setBusy] = useState("");
  const [password, setPassword] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const real = Boolean(user && firebaseConfigured);
  const usesPassword = user?.providerData?.some((p) => p.providerId === "password");

  const saveName = async (e) => {
    e.preventDefault();
    if (!real || !name.trim()) return;
    setBusy("name");
    try {
      await updateProfile(auth.currentUser, { displayName: name.trim() });
      toast("Nombre actualizado. Se verá en tus próximas publicaciones.");
    } catch (err) {
      toast(authErrorMessage(err), "error");
    } finally { setBusy(""); }
  };
  const sendReset = async () => {
    setBusy("reset");
    try {
      await sendPasswordResetEmail(auth, user.email);
      toast(`Te enviamos un enlace a ${user.email}.`);
    } catch (err) { toast(authErrorMessage(err), "error"); }
    finally { setBusy(""); }
  };
  const exportData = async () => {
    setBusy("export");
    try {
      const data = real
        ? await exportUserData(user.uid)
        : { exportedAt: new Date().toISOString(), points, pets, entries };
      download(`huellita-mis-datos-${new Date().toISOString().slice(0, 10)}.json`, data);
      toast("Descargamos una copia de tus datos.");
    } catch (err) {
      console.error(err);
      toast("No pudimos reunir tus datos. Intentá de nuevo.", "error");
    } finally { setBusy(""); }
  };
  const deleteAccount = async (e) => {
    e.preventDefault();
    const ok = await confirm({
      title: "¿Eliminar tu cuenta para siempre?",
      message: "Se borrarán tus mascotas, el diario, las publicaciones, los avisos y las fichas QR. Esta acción no se puede deshacer.",
      confirmLabel: "Sí, eliminar todo",
      danger: true,
    });
    if (!ok) return;
    setBusy("delete");
    try {
      // Reautenticación obligatoria: Firebase exige un inicio de sesión reciente para borrar la cuenta.
      if (usesPassword) {
        await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(user.email, password));
      } else {
        await reauthenticateWithPopup(auth.currentUser, googleProvider);
      }
      await deleteAllUserData(user.uid);
      await deleteUser(auth.currentUser);
      resetEntriesCache();
      onWiped?.();
      toast("Tu cuenta y tus datos fueron eliminados.", "info", 7000);
    } catch (err) {
      console.error("No se pudo eliminar la cuenta", err);
      toast(authErrorMessage(err) || "No se pudo eliminar la cuenta.", "error");
    } finally { setBusy(""); }
  };
  const clearDemo = async () => {
    const ok = await confirm({
      title: "¿Borrar los datos de este navegador?",
      message: "Se eliminará la información de la demo guardada en este dispositivo.",
      confirmLabel: "Borrar", danger: true,
    });
    if (!ok) return;
    Object.keys(localStorage).filter((k) => k.startsWith("huellita-")).forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <section className="account-page">
      <div className="account-grid">
        <article className="account-card">
          <h3><UserRound size={18} /> Tu perfil</h3>
          {real ? (
            <form onSubmit={saveName}>
              <label>Cómo te llamamos
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Tu nombre" />
              </label>
              <p className="account-meta"><Mail size={14} /> {user.email}</p>
              <button className="primary-button" disabled={busy === "name" || !name.trim()}><Save size={15} /> Guardar nombre</button>
            </form>
          ) : (
            <p className="account-note">Estás en modo demostración: tus datos viven solo en este navegador. Creá una cuenta para sincronizarlos y usar la comunidad.</p>
          )}
          <dl className="account-stats">
            <div><dt>Mascotas</dt><dd>{pets.length || (pet?.name ? 1 : 0)}</dd></div>
            <div><dt>Recuerdos</dt><dd>{entries.filter((e) => ["walk", "food", "health", "memory"].includes(e.type)).length}</dd></div>
            <div><dt>Puntos</dt><dd>{points}</dd></div>
          </dl>
        </article>

        <article className="account-card">
          <h3><Lock size={18} /> Seguridad</h3>
          {real && usesPassword && (
            <button className="secondary-button" onClick={sendReset} disabled={busy === "reset"}><KeyRound size={15} /> Cambiar contraseña por email</button>
          )}
          {real && !usesPassword && <p className="account-note"><Globe size={14} /> Iniciaste sesión con Google; tu contraseña se gestiona desde tu cuenta de Google.</p>}
          <button className="secondary-button" onClick={onLogout}><LogOut size={15} /> {real ? "Cerrar sesión" : "Salir de la demo"}</button>
        </article>

        <article className="account-card account-wide">
          <h3><ShieldCheck size={18} /> Tu privacidad, clara y simple</h3>
          <ul className="privacy-list">
            <li><strong>Privado:</strong> tu diario, el historial de salud y el peso solo los ves vos.</li>
            <li><strong>Público con el QR:</strong> la ficha de cada mascota (nombre, foto, contacto, alertas de salud) puede verla quien tenga el enlace o escanee la placa. Editá qué datos cargás en la ficha.</li>
            <li><strong>Para la comunidad:</strong> solo lo que elijas publicar en “Huellitas compartidas” o en un aviso de mascota perdida.</li>
            <li><strong>Tuyo siempre:</strong> podés descargar todos tus datos o eliminarlos cuando quieras.</li>
          </ul>
          <div className="account-actions">
            <button className="secondary-button" onClick={exportData} disabled={busy === "export"}><Download size={15} /> {busy === "export" ? "Preparando…" : "Descargar mis datos (JSON)"}</button>
          </div>
        </article>

        <article className="account-card account-wide account-danger">
          <h3><Trash2 size={18} /> Zona delicada</h3>
          {real ? (
            !showDelete ? (
              <>
                <p className="account-note">Eliminar tu cuenta borra todas tus mascotas, recuerdos, publicaciones y fichas QR de forma permanente.</p>
                <button className="danger-button" onClick={() => setShowDelete(true)}>Eliminar mi cuenta…</button>
              </>
            ) : (
              <form onSubmit={deleteAccount}>
                {usesPassword ? (
                  <label>Confirmá tu contraseña para continuar
                    <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </label>
                ) : <p className="account-note">Te pediremos confirmar con Google.</p>}
                <div className="account-actions">
                  <button type="button" className="secondary-button" onClick={() => { setShowDelete(false); setPassword(""); }}>Cancelar</button>
                  <button className="danger-button" disabled={busy === "delete"}>{busy === "delete" ? "Eliminando…" : "Eliminar definitivamente"}</button>
                </div>
              </form>
            )
          ) : (
            <>
              <p className="account-note">Borrá la información de la demo guardada en este navegador.</p>
              <button className="danger-button" onClick={clearDemo}>Borrar datos del navegador</button>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
