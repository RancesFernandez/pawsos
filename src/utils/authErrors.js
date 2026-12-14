/** Traduce códigos de error de Firebase Auth/Firestore a mensajes claros en español. */
export function authErrorMessage(err) {
  const code = err?.code || "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "Email o contraseña incorrectos. Si no recordás tu contraseña, usá “¿Olvidaste tu contraseña?”.";
    case "auth/invalid-email":
      return "Revisá que el email esté escrito correctamente.";
    case "auth/email-already-in-use":
      return "Ese email ya tiene una cuenta. Probá iniciar sesión.";
    case "auth/weak-password":
      return "La contraseña debe tener al menos 6 caracteres.";
    case "auth/user-disabled":
      return "Esta cuenta fue deshabilitada. Escribinos para ayudarte.";
    case "auth/too-many-requests":
      return "Hubo demasiados intentos. Esperá unos minutos o restablecé tu contraseña.";
    case "auth/network-request-failed":
      return "No pudimos conectarnos. Revisá tu conexión a internet e intentá de nuevo.";
    case "auth/operation-not-allowed":
      return "Este método de acceso no está habilitado en Firebase (Authentication → Sign-in method).";
    case "auth/unauthorized-domain":
      return "Este dominio no está autorizado en Firebase (Authentication → Settings → Authorized domains).";
    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "La API key de Firebase no es válida. Revisá las variables VITE_FIREBASE_* del despliegue.";
    case "auth/configuration-not-found":
      return "Firebase Authentication no está activado en este proyecto. Activalo en la consola de Firebase.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "";
    case "auth/popup-blocked":
      return "El navegador bloqueó la ventana de Google. Permití las ventanas emergentes e intentá de nuevo.";
    case "auth/account-exists-with-different-credential":
      return "Ya existe una cuenta con ese email usando otro método. Entrá con email y contraseña.";
    case "auth/requires-recent-login":
      return "Por seguridad, volvé a iniciar sesión y repetí la acción.";
    default:
      return "No pudimos completar la acción. Intentá nuevamente en unos instantes.";
  }
}

/** Mensaje para errores de lectura/escritura de Firestore. */
export function firestoreErrorMessage(err) {
  const code = err?.code || "";
  if (code === "permission-denied")
    return "Firebase rechazó el acceso a tus datos. Faltan publicar las reglas de Firestore del proyecto (ver README, paso 3).";
  if (code === "unavailable" || code === "deadline-exceeded")
    return "No pudimos comunicarnos con Firebase. Revisá tu conexión e intentá de nuevo.";
  if (code === "unauthenticated")
    return "Tu sesión expiró. Cerrá sesión y volvé a entrar.";
  if (code === "resource-exhausted")
    return "Se alcanzó el límite diario gratuito de Firebase. Probá nuevamente más tarde.";
  if (code === "failed-precondition")
    return "Falta crear la base de datos Firestore en el proyecto (Firebase Console → Firestore Database).";
  return "No pudimos leer tus datos de Firebase. Tu copia local no fue modificada.";
}
