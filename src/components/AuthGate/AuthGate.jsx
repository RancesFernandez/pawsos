import { useState } from "react";
import { PawPrint, Mail, LockKeyhole, Sparkles, Eye, EyeOff, TriangleAlert } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { auth, firebaseConfigured, googleProvider, missingFirebaseVars } from "../../firebase";
import { authErrorMessage } from "../../utils/authErrors";
import PawLoader from "../PawLoader";
import "./AuthGate.css";
export default function AuthGate({ onDemo }) {
  const [mode, setMode] = useState("login");
  const [resetSent, setResetSent] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResetSent(false);
    setBusy(true);
    try {
      if (!firebaseConfigured)
        throw Object.assign(new Error("not-configured"), { code: "app/not-configured" });
      const cleanEmail = email.trim();
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (name.trim())
          await updateProfile(cred.user, { displayName: name.trim() });
      } else await signInWithEmailAndPassword(auth, cleanEmail, password);
    } catch (err) {
      console.error("Error de autenticación", err?.code, err);
      setError(
        err.code === "app/not-configured"
          ? "Firebase no está configurado en este despliegue. Podés probar la demo mientras tanto."
          : authErrorMessage(err),
      );
    } finally {
      setBusy(false);
    }
  };
  const googleLogin = async () => {
    setError("");
    setResetSent(false);
    if (!firebaseConfigured) {
      setError("Firebase no está configurado en este despliegue.");
      return;
    }
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Error con Google", err?.code, err);
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const resetPassword = async () => {
    setError("");
    setResetSent(false);
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Escribí tu email en el campo de arriba y te enviamos el enlace para recuperar la contraseña.");
      return;
    }
    if (!firebaseConfigured) {
      setError("La recuperación de contraseña estará disponible cuando Firebase esté configurado.");
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSent(true);
    } catch (err) {
      // Por privacidad no revelamos si el email existe: solo informamos errores técnicos.
      if (err.code === "auth/user-not-found") setResetSent(true);
      else setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="auth-page">
      <div className="auth-art">
        <div className="auth-orbit orbit-one" />
        <div className="auth-orbit orbit-two" />
        <div className="auth-paw">
          <PawPrint size={42} />
        </div>
        <span className="auth-floating float-one">♡</span>
        <span className="auth-floating float-two">✦</span>
        <div className="auth-art-copy">
          <span>UN LUGAR PARA CADA HUELLITA</span>
          <h1>
            Su mundo,
            <br />
            lleno de amor.
          </h1>
          <p>
            Guardá sus recuerdos, cuidá su bienestar y ayudá a que siempre pueda
            volver a casa.
          </p>
        </div>
      </div>
      <section className="auth-panel">
        <div className="auth-brand">
          <span>
            <PawPrint size={20} />
          </span>
          <strong>
            huellita<span>.</span>
          </strong>
        </div>
        <div className="auth-form-wrap">
          {busy && <div className="auth-loading-overlay"><PawLoader compact message="Un momento, estamos preparando todo…" /></div>}
          <span className="auth-kicker">
            <Sparkles size={14} /> TU ESPACIO PELUDO
          </span>
          <h2>
            {mode === "login"
              ? "Qué lindo verte de nuevo"
              : "Empezá su historia"}
          </h2>
          <p>
            {mode === "login"
              ? "Entrá a tu espacio para seguir cuidando de quien más querés."
              : "Creá tu cuenta gratis y armá su ficha digital."}
          </p>
          <form onSubmit={submit}>
            {mode === "register" && (
              <label>
                Cómo te llamás
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tu nombre"
                  autoComplete="name"
                  required
                />
              </label>
            )}
            <label>
              <span>Email</span>
              <div className="auth-input">
                <Mail size={17} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vos@ejemplo.com"
                  autoComplete="email"
                  required
                />
              </div>
            </label>
            <label>
              <span>Contraseña</span>
              <div className="auth-input">
                <LockKeyhole size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  required
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>
            {mode === "login" && (
              <div className="auth-forgot-row">
                <button type="button" onClick={resetPassword} disabled={busy}>
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            )}
            {resetSent && (
              <div className="auth-success" role="status">
                Si hay una cuenta asociada a ese email, recibirás un enlace para crear una nueva contraseña. Revisá también spam.
              </div>
            )}
            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}
            <button className="auth-submit" disabled={busy}>
              {busy
                ? "Un momento…"
                : mode === "login"
                  ? "Iniciar sesión"
                  : "Crear cuenta"}
            </button>
          </form>
          <div className="auth-divider"><span>o</span></div>
          <button type="button" className="auth-google" onClick={googleLogin} disabled={busy}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.1 5.3-4.5 6.9l7.3 5.7c4.3-4 6.9-9.9 6.9-17z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.7c-2 1.4-4.7 2.3-8.6 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
            Continuar con Google
          </button>
          <div className="auth-switch">
            {mode === "login"
              ? "¿Todavía no tenés cuenta?"
              : "¿Ya tenés cuenta?"}{" "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
                setResetSent(false);
              }}
            >
              {mode === "login" ? "Registrate" : "Iniciá sesión"}
            </button>
          </div>
          <div className="auth-demo-note">
            <span>✧</span>
            <p>
              Las fichas QR públicas se pueden consultar sin iniciar sesión. El
              acceso es solo para administrar la información.
            </p>
          </div>
          {!firebaseConfigured && (
            <div className="auth-config-warning" role="alert">
              <TriangleAlert size={17} />
              <div>
                <strong>Firebase no está configurado</strong>
                <p>
                  Faltan estas variables de entorno: <code>{missingFirebaseVars.join(", ")}</code>.
                  Cargalas en el despliegue (Vercel → Settings → Environment Variables) y volvé a desplegar.
                </p>
              </div>
            </div>
          )}
          {!firebaseConfigured && (
            <button type="button" className="auth-demo" onClick={onDemo}>
              Explorar demo sin cuenta
            </button>
          )}
        </div>
        <footer>HECHO CON AMOR, PATITAS Y MUCHOS RECUERDOS</footer>
      </section>
    </main>
  );
}
