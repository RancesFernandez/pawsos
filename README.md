# Huellita 🐾

Ficha digital con placa QR, diario, salud, peso, comunidad y avisos de mascotas perdidas. React + Vite + Firebase (Auth y Firestore).

## 1. Puesta en marcha

```bash
npm install
cp .env.example .env.local     # completá con los datos de tu proyecto Firebase
npm run dev
```

Sin variables de Firebase la app funciona en **modo demo** (datos solo en el navegador) y la pantalla de acceso lo avisa.

## 2. Firebase Console (una sola vez)

1. **Authentication → Sign-in method**: activá *Correo electrónico/contraseña* (y *Google* si querés ese botón).
2. **Authentication → Settings → Authorized domains**: agregá tu dominio de producción (p. ej. `tuapp.vercel.app`).
3. **Firestore Database**: creá la base si no existe.
4. Copiá la configuración web a `.env.local` **y a las variables de entorno de Vercel**, y volvé a desplegar.

## 3. Reglas de Firestore (lo que arregla el “no me deja entrar”)

Si la base quedó en *modo de prueba*, esas reglas **vencen a los 30 días** y todas las lecturas pasan a ser rechazadas: la sesión se inicia bien, pero la app no puede leer tus datos y no te deja pasar. Publicá las reglas de este repo:

```bash
npx firebase login
npx firebase use --add          # elegí tu proyecto
npm run deploy:rules
```

O copiá el contenido de `firestore.rules` en *Firestore Database → Reglas* y pulsá **Publicar**.

Resumen de lo que permiten: cada persona accede solo a lo suyo (`users/{uid}/…`); la ficha QR (`publicPets/{id}`) se lee por enlace pero no se puede listar; comunidad, ranking y avisos solo para usuarios con sesión; puntos con tope de subida; reacciones solo con el propio uid.

Para probarlas: `npm run test:rules` (requiere Java).

## 4. Diagnóstico rápido

| Qué ves | Causa probable |
|---|---|
| “Firebase no está configurado” | Faltan variables `VITE_FIREBASE_*` en el despliegue |
| “Email o contraseña incorrectos” | Credenciales mal, o la cuenta no existe |
| “Este método de acceso no está habilitado” | Falta activar el proveedor en Authentication |
| “Este dominio no está autorizado” | Agregar el dominio en *Authorized domains* |
| “No pudimos cargar tus datos” + `permission-denied` | Reglas de Firestore vencidas o sin publicar (paso 3) |
| Misma pantalla + `failed-precondition` | Falta crear Firestore |

La pantalla de error de datos muestra el código técnico y el proyecto al que se está conectando.

## 5. Novedades de esta versión

- Acceso: mensajes de error claros, ver/ocultar contraseña, entrar con Google, recuperación de contraseña, y la app ya no se bloquea si falla algo secundario (ranking/puntos).
- Reintento de carga sin recargar la página y diagnóstico en pantalla.
- Avisos y confirmaciones propias (adiós a `alert()`), pantalla de error global.
- Recordatorios de vacunas/controles vencidos y próximos, guía de primeros pasos.
- Seguimiento de peso con gráfico; tipos de salud: vacuna, control, desparasitación, antipulgas.
- **Modo perdida**: la ficha pública muestra un aviso destacado; compartir por WhatsApp.
- **Mi cuenta**: editar nombre, cambiar contraseña, descargar todos tus datos (JSON) y eliminar la cuenta.
- Sincronización más eficiente (solo se escribe lo que cambió) y puntos atómicos entre dispositivos.
- Corregido: error al compartir un recuerdo desde el diario (`petEntry` indefinido).
- PWA básica (manifest), metadatos SEO/Open Graph, enlace “saltar al contenido”.
