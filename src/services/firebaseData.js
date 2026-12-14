import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  orderBy,
  limit,
  runTransaction,
  addDoc,
  updateDoc,
  serverTimestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { firestoreErrorMessage } from "../utils/authErrors";
export { firestoreErrorMessage };

const publicFields = (pet, uid) => ({
  id: pet.id,
  ownerUid: uid,
  name: pet.name || "",
  species: pet.species || "",
  speciesOther: pet.speciesOther || "",
  animalType: pet.animalType || "Mascota doméstica",
  animalTypeOther: pet.animalTypeOther || "",
  breed: pet.breed || "",
  birthDate: pet.birthDate || "",
  sex: pet.sex || "",
  weight: pet.weight || "",
  color: pet.color || "",
  photo: pet.photo || "",
  temperament: pet.temperament || "",
  bio: pet.bio || "",
  reward: pet.reward || '',
  microchip: pet.microchip || "",
  lost: Boolean(pet.lost),
  lostSince: pet.lost ? pet.lostSince || "" : "",
  lostMessage: pet.lost ? pet.lostMessage || "" : "",
  ownerName: pet.ownerName || "",
  phone: pet.phone || "",
  whatsapp: pet.whatsapp || "",
  city: pet.city || "",
  allergies: pet.allergies || "",
  conditions: pet.conditions || "",
  medication: pet.medication || "",
  fears: pet.fears || "",
  emergencyNotes: pet.emergencyNotes || "",
  food: pet.food || "",
  foodAmount: pet.foodAmount || "",
  foodSchedule: pet.foodSchedule || "",
  walkNotes: pet.walkNotes || "",
  vetName: pet.vetName || "",
  vetPhone: pet.vetPhone || "",
  updatedAt: new Date().toISOString(),
});
export async function loadUserData(uid) {
  const petsSnap = await getDocs(collection(db, "users", uid, "pets"));
  const entriesSnap = await getDocs(collection(db, "users", uid, "entries"));
  let pets = petsSnap.docs.map((d) => ({ ...d.data(), id: d.data().id || d.id }));
  // Migración transparente: las cuentas antiguas guardaban su mascota en el documento "main".
  const legacyDoc = petsSnap.docs.find((d) => d.id === "main");
  if (legacyDoc) {
    const legacyData = legacyDoc.data();
    const legacyId = legacyData.id && legacyData.id !== "main" ? legacyData.id : crypto.randomUUID();
    const alreadyMigrated = petsSnap.docs.some((d) => d.id === legacyId && d.id !== "main");
    if (!alreadyMigrated) {
      const migrated = { ...legacyData, id: legacyId };
      await setDoc(doc(db, "users", uid, "pets", legacyId), migrated);
      if (!pets.some((p) => p.id === legacyId)) pets.push(migrated);
    }
    await deleteDoc(doc(db, "users", uid, "pets", "main"));
    pets = pets.filter((p) => p.id !== "main");
  }
  syncedEntries.set(
    uid,
    new Map(entriesSnap.docs.map((d) => [d.id, stable({ ...d.data() })])),
  );
  return {
    pets,
    pet: pets[0] || null,
    entries: entriesSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}
export async function savePet(uid, pet, user) {
  const full = {
    ...pet,
    ownerUid: uid,
    id: pet.id && pet.id !== "luna-demo" ? pet.id : crypto.randomUUID(),
  };
  await setDoc(doc(db, "users", uid, "pets", full.id), full);
  await setDoc(doc(db, "publicPets", full.id), publicFields(full, uid));
  // Actualizar los datos visibles del ranking sin perder nunca los puntos.
  // La transacción evita que una edición de mascota pise una actualización
  // concurrente del puntaje de cuidado.
  const leaderboardRef = doc(db, "leaderboardProfiles", uid);
  await runTransaction(db, async (transaction) => {
    const leaderboardSnap = await transaction.get(leaderboardRef);
    const existing = leaderboardSnap.exists() ? leaderboardSnap.data() : {};
    transaction.set(
      leaderboardRef,
      {
        uid,
        displayName:
          user?.displayName || user?.email?.split("@")[0] || "Amante de mascotas",
        points: Number.isFinite(Number(existing.points))
          ? Number(existing.points)
          : 0,
        species:
          full.species === "Otro"
            ? full.speciesOther || "Otra especie"
            : full.species || "Otra",
        animalType:
          full.animalType === "Otro"
            ? full.animalTypeOther || "Otro tipo"
            : full.animalType || "Mascota doméstica",
        petName: full.name || "Mi mascota",
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );
  });
  return full;
}
// Última versión sincronizada por cuenta: permite escribir solo lo que cambió
// (ahorra cuota gratuita de Firestore y evita reescribir todo el diario).
const syncedEntries = new Map();
const stable = (value) => JSON.stringify(value, Object.keys(value).sort());
export async function saveEntries(uid, entries) {
  let known = syncedEntries.get(uid);
  if (!known) {
    const current = await getDocs(collection(db, "users", uid, "entries"));
    known = new Map(current.docs.map((d) => [d.id, stable({ ...d.data() })]));
  }
  const next = new Map();
  const writes = [];
  entries.forEach(({ id, ...data }) => {
    const key = stable(data);
    next.set(id, key);
    if (known.get(id) !== key) writes.push({ type: "set", id, data });
  });
  known.forEach((_, id) => {
    if (!next.has(id)) writes.push({ type: "delete", id });
  });
  // Lotes de hasta 400 operaciones (el límite de Firestore es 500).
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db);
    writes.slice(i, i + 400).forEach((op) => {
      const ref = doc(db, "users", uid, "entries", op.id);
      if (op.type === "set") batch.set(ref, op.data);
      else batch.delete(ref);
    });
    await batch.commit();
  }
  syncedEntries.set(uid, next);
}
export function resetEntriesCache(uid) {
  if (uid) syncedEntries.delete(uid);
  else syncedEntries.clear();
}
export async function getPublicPet(id) {
  const snap = await getDoc(doc(db, "publicPets", id));
  return snap.exists() ? snap.data() : null;
}
export async function loadLeaderboard() {
  const q = query(
    collection(db, "leaderboardProfiles"),
    orderBy("points", "desc"),
    limit(100),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}
/** Suma puntos de forma atómica y devuelve el total vigente (seguro entre varios dispositivos). */
export async function updateLeaderboard(uid, amount, pet, user) {
  const ref = doc(db, "leaderboardProfiles", uid);
  const profile = {
    uid,
    displayName:
      user?.displayName || user?.email?.split("@")[0] || "Amante de mascotas",
    species:
      pet.species === "Otro"
        ? pet.speciesOther || "Otra especie"
        : pet.species || "Otra",
    animalType:
      pet.animalType === "Otro"
        ? pet.animalTypeOther || "Otro tipo"
        : pet.animalType || "Mascota doméstica",
    petName: pet.name || "Mi mascota",
    updatedAt: new Date().toISOString(),
  };
  return runTransaction(db, async (transaction) => {
    const snap = await transaction.get(ref);
    const current = snap.exists() ? Number(snap.data().points) || 0 : 0;
    const total = current + amount;
    transaction.set(ref, { ...profile, points: total }, { merge: true });
    return total;
  });
}

// Avisos públicos de mascotas perdidas en la sección Comunidad.
export async function loadLostPetAlerts() {
  const q = query(collection(db, "lostPetAlerts"), orderBy("createdAt", "desc"), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function createLostPetAlert(uid, alert) {
  const ref = await addDoc(collection(db, "lostPetAlerts"), {
    ...alert, ownerUid: uid, status: "searching", createdAt: new Date().toISOString(),
    createdAtServer: serverTimestamp(),
  });
  return { ...alert, id: ref.id, ownerUid: uid, status: "searching", createdAt: new Date().toISOString() };
}
export async function resolveLostPetAlert(alertId, uid) {
  await updateDoc(doc(db, "lostPetAlerts", alertId), { status: "found", resolvedAt: new Date().toISOString(), resolvedBy: uid });
}


// Publicación voluntaria de un recuerdo: solo se copian los campos elegidos a la comunidad.
export async function publishDiaryEntry(uid, entry, pet, user) {
  const postId = `${uid}_${String(entry.id).replaceAll("/", "_")}`;
  const post = {
    ownerUid: uid,
    entryId: String(entry.id),
    authorName: user?.displayName || user?.email?.split("@")[0] || "Amante de mascotas",
    petName: pet?.name || "Mi mascota",
    petPhoto: pet?.photo || "",
    type: entry.type || "memory",
    title: String(entry.title || "Un recuerdo").slice(0, 120),
    note: String(entry.note || "").slice(0, 1000),
    photo: entry.photo || "",
    entryDate: entry.date || new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, "sharedPaws", postId), post);
  return postId;
}
export async function unpublishDiaryEntry(uid, entryId) {
  const postId = `${uid}_${String(entryId).replaceAll("/", "_")}`;
  await deleteDoc(doc(db, "sharedPaws", postId));
}
export async function loadSharedPaws() {
  const q = query(collection(db, "sharedPaws"), orderBy("createdAt", "desc"), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function loadMySharedEntryIds(uid) {
  const q = query(collection(db, "sharedPaws"), where("ownerUid", "==", uid));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data().entryId);
}
export async function loadPostReactions(postIds) {
  return Promise.all(postIds.map(async (postId) => {
    const snap = await getDocs(collection(db, "sharedPaws", postId, "reactions"));
    return [postId, snap.docs.map((d) => ({ uid: d.id, ...d.data() }))];
  }));
}
export async function setPostReaction(postId, uid, emoji) {
  const ref = doc(db, "sharedPaws", postId, "reactions", uid);
  if (!emoji) return deleteDoc(ref);
  await setDoc(ref, { uid, emoji, updatedAt: new Date().toISOString() });
}

/** Puntos actuales de una cuenta. */
export async function loadPoints(uid) {
  const snap = await getDoc(doc(db, "leaderboardProfiles", uid));
  return snap.exists() ? Number(snap.data().points || 0) : 0;
}

/** Reúne todos los datos de la cuenta para descargarlos (portabilidad). */
export async function exportUserData(uid) {
  const [pets, entries, shared, alerts] = await Promise.all([
    getDocs(collection(db, "users", uid, "pets")),
    getDocs(collection(db, "users", uid, "entries")),
    getDocs(query(collection(db, "sharedPaws"), where("ownerUid", "==", uid))),
    getDocs(query(collection(db, "lostPetAlerts"), where("ownerUid", "==", uid))),
  ]);
  const points = await loadPoints(uid).catch(() => 0);
  return {
    exportedAt: new Date().toISOString(),
    points,
    pets: pets.docs.map((d) => ({ id: d.id, ...d.data() })),
    entries: entries.docs.map((d) => ({ id: d.id, ...d.data() })),
    sharedPosts: shared.docs.map((d) => ({ id: d.id, ...d.data() })),
    lostPetAlerts: alerts.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

/** Borra todo lo que la cuenta guardó en Firestore (no borra el usuario de Auth). */
export async function deleteAllUserData(uid) {
  const [pets, entries, shared, alerts] = await Promise.all([
    getDocs(collection(db, "users", uid, "pets")),
    getDocs(collection(db, "users", uid, "entries")),
    getDocs(query(collection(db, "sharedPaws"), where("ownerUid", "==", uid))),
    getDocs(query(collection(db, "lostPetAlerts"), where("ownerUid", "==", uid))),
  ]);
  const refs = [
    ...pets.docs.map((d) => d.ref),
    ...pets.docs.map((d) => doc(db, "publicPets", d.id)),
    ...entries.docs.map((d) => d.ref),
    ...shared.docs.map((d) => d.ref),
    ...alerts.docs.map((d) => d.ref),
    doc(db, "leaderboardProfiles", uid),
  ];
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
  resetEntriesCache(uid);
}

/** Cambia el modo "perdida" publicando o retirando el aviso en la ficha pública. */
export async function setPetLostMode(petId, lost, message = "") {
  await updateDoc(doc(db, "publicPets", petId), {
    lost: Boolean(lost),
    lostSince: lost ? new Date().toISOString() : "",
    lostMessage: lost ? String(message).slice(0, 300) : "",
    updatedAt: new Date().toISOString(),
  });
}
