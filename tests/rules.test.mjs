// Pruebas de las reglas de Firestore. Ejecutar con:  npm run test:rules
// (requiere Java; el emulador se descarga la primera vez).
import { readFileSync } from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs, updateDoc } from "firebase/firestore";

const env = await initializeTestEnvironment({
  projectId: "demo-huellita",
  firestore: { rules: readFileSync("firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 },
});
const ana = env.authenticatedContext("ana").firestore();
const beto = env.authenticatedContext("beto").firestore();
const anon = env.unauthenticatedContext().firestore();
let passed = 0;
const ok = async (name, p) => { await p; passed++; console.log("✓", name); };

// Datos privados
await ok("dueña lee/escribe sus mascotas", assertSucceeds(setDoc(doc(ana, "users/ana/pets/p1"), { name: "Luna" })));
await ok("otra persona no lee datos ajenos", assertFails(getDoc(doc(beto, "users/ana/pets/p1"))));
await ok("anónimo no lee datos privados", assertFails(getDoc(doc(anon, "users/ana/pets/p1"))));
await ok("dueña guarda entradas", assertSucceeds(setDoc(doc(ana, "users/ana/entries/e1"), { title: "Paseo" })));

// Ficha pública
await ok("dueña publica ficha", assertSucceeds(setDoc(doc(ana, "publicPets/p1"), { ownerUid: "ana", name: "Luna" })));
await ok("anónimo lee ficha por id (QR)", assertSucceeds(getDoc(doc(anon, "publicPets/p1"))));
await ok("anónimo no lista fichas", assertFails(getDocs(collection(anon, "publicPets"))));
await ok("otra persona no modifica la ficha", assertFails(setDoc(doc(beto, "publicPets/p1"), { ownerUid: "beto", name: "X" })));
await ok("no se puede crear ficha a nombre ajeno", assertFails(setDoc(doc(beto, "publicPets/p2"), { ownerUid: "ana" })));
await ok("borrar ficha inexistente no falla", assertSucceeds(deleteDoc(doc(ana, "publicPets/no-existe"))));

// Ranking
await ok("crear perfil con 10 puntos", assertSucceeds(setDoc(doc(ana, "leaderboardProfiles/ana"), { uid: "ana", points: 10 })));
await ok("sumar 10 puntos", assertSucceeds(setDoc(doc(ana, "leaderboardProfiles/ana"), { uid: "ana", points: 20 })));
await ok("no se puede saltar a 9999 puntos", assertFails(setDoc(doc(ana, "leaderboardProfiles/ana"), { uid: "ana", points: 9999 })));
await ok("no se editan puntos ajenos", assertFails(setDoc(doc(beto, "leaderboardProfiles/ana"), { uid: "ana", points: 0 })));
await ok("usuarios autenticados leen el ranking", assertSucceeds(getDocs(collection(beto, "leaderboardProfiles"))));
await ok("anónimo no lee el ranking", assertFails(getDocs(collection(anon, "leaderboardProfiles"))));

// Avisos de mascotas perdidas
await ok("publicar aviso", assertSucceeds(setDoc(doc(ana, "lostPetAlerts/a1"), { ownerUid: "ana", status: "searching", name: "Luna", details: "x" })));
await ok("otra persona no cierra el aviso", assertFails(updateDoc(doc(beto, "lostPetAlerts/a1"), { status: "found" })));
await ok("dueña cierra su aviso", assertSucceeds(updateDoc(doc(ana, "lostPetAlerts/a1"), { status: "found", resolvedAt: "x", resolvedBy: "ana" })));
await ok("no se cambia el contenido del aviso", assertFails(updateDoc(doc(ana, "lostPetAlerts/a1"), { name: "Otro" })));

// Comunidad
await ok("publicar huellita con id uid_entry", assertSucceeds(setDoc(doc(ana, "sharedPaws/ana_e1"), { ownerUid: "ana", title: "Hola" })));
await ok("no se publica con el id de otra persona", assertFails(setDoc(doc(beto, "sharedPaws/ana_e2"), { ownerUid: "beto", title: "Hola" })));
await ok("reaccionar con el propio uid", assertSucceeds(setDoc(doc(beto, "sharedPaws/ana_e1/reactions/beto"), { uid: "beto", emoji: "🐾" })));
await ok("no reaccionar como otra persona", assertFails(setDoc(doc(beto, "sharedPaws/ana_e1/reactions/ana"), { uid: "ana", emoji: "🐾" })));

// Todo lo demás cerrado
await ok("colecciones desconocidas cerradas", assertFails(setDoc(doc(ana, "otra/x"), { a: 1 })));

console.log(`\n${passed} pruebas OK`);
await env.cleanup();
