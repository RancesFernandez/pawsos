import { useCallback, useEffect, useRef, useState } from "react";
import { Heart, X, LogOut, RefreshCw } from "lucide-react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { emptyPet, starterEntries } from "./data/initialData";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { auth, firebaseConfigured, firebaseProjectId } from "./firebase";
import {
  loadUserData,
  savePet as savePetRemote,
  saveEntries as saveEntriesRemote,
  getPublicPet,
  updateLeaderboard,
  publishDiaryEntry,
  unpublishDiaryEntry,
  loadMySharedEntryIds,
  loadPoints,
  resetEntriesCache,
  firestoreErrorMessage,
} from "./services/firebaseData";
import { useToast } from "./components/Toast/Toast";
import Account from "./components/Account/Account";
import { Analytics } from "@vercel/analytics/react";
import Sidebar from "./components/Sidebar/Sidebar";
import Topbar from "./components/Topbar/Topbar";
import Dashboard from "./components/Dashboard/Dashboard";
import PetProfile from "./components/PetProfile/PetProfile";
import QRCard from "./components/QRCard/QRCard";
import Diary from "./components/Diary/Diary";
import PublicPet from "./components/PublicPet/PublicPet";
import AuthGate from "./components/AuthGate/AuthGate";
import Leaderboard from "./components/Leaderboard/Leaderboard";
import SharedPaws from "./components/SharedPaws/SharedPaws";
import HealthRecords from "./components/HealthRecords/HealthRecords";
import ImagePreview from "./components/ImagePreview/ImagePreview";
import PawLoader from "./components/PawLoader";

import "./App.css";

const pageMeta = {
  home: {
    title: "Tu lugar feliz",
    subtitle: "Un poquito de amor, organizado en un solo lugar.",
  },
  profile: {
    title: "Su ficha personal",
    subtitle: "Todo lo que hace única a tu mascota.",
  },
  qr: {
    title: "Su placa QR",
    subtitle: "Una forma sencilla de ayudarla a volver a casa.",
  },
  diary: {
    title: "Diario de huellitas",
    subtitle: "Guardá los momentos que hacen su historia.",
  },
  health: {
    title: "Salud y veterinaria",
    subtitle: "Vacunas, controles y cuidados importantes en un solo lugar.",
  },
  ranking: {
    title: "Club de Buenas Huellas",
    subtitle: "Cada gesto de cuidado suma.",
  },
  community: {
    title: "Huellitas compartidas",
    subtitle: "Recuerdos elegidos para compartir amor con la comunidad.",
  },
  account: {
    title: "Mi cuenta",
    subtitle: "Tu perfil, tu privacidad y tus datos.",
  },
};
export default function App() {
  const { toast } = useToast();
  const [pet, setPetLocal] = useLocalStorage("huellita-pet-v1", emptyPet);
  const [pets, setPetsLocal] = useLocalStorage("huellita-pets-v1", []);
  const [activePetId, setActivePetId] = useLocalStorage("huellita-active-pet-v1", "");
  const [entries, setEntriesLocal] = useLocalStorage(
    "huellita-entries-v1",
    starterEntries,
  );

  const [active, setActive] = useState(() => {
    const route = window.location.hash.replace(/^#\//, "").split("/")[0];
    return Object.prototype.hasOwnProperty.call(pageMeta, route)
      ? route
      : "home";
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [dataReady, setDataReady] = useState(false);
  const [dataLoadError, setDataLoadError] = useState("");
  const [dataLoadCode, setDataLoadCode] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const activePetRef = useRef(activePetId);
  activePetRef.current = activePetId;
  const [authReady, setAuthReady] = useState(!firebaseConfigured);
  const [demo, setDemo] = useState(!firebaseConfigured);
  const [publicProfile, setPublicProfile] = useState(() =>
    window.location.hash.startsWith("#/pet/"),
  );
  const [publicPet, setPublicPet] = useState(null);
  const [publicLoading, setPublicLoading] = useState(() =>
    window.location.hash.startsWith("#/pet/"),
  );
  const [points, setPoints] = useLocalStorage("huellita-care-points-v1", 0);
  const [sharedEntryIds, setSharedEntryIds] = useState([]);
  const hydrate = useCallback(async (current) => {
    setDataReady(false);
    setDataLoadError("");
    setDataLoadCode("");
    try {
      const data = await loadUserData(current.uid);
      const loadedPets = data.pets?.length ? data.pets : data.pet ? [data.pet] : [];
      setPetsLocal(loadedPets);
      const selected =
        loadedPets.find((p) => p.id === activePetRef.current) || loadedPets[0] || { ...emptyPet };
      setActivePetId(selected.id || "");
      setPetLocal(selected);
      setEntriesLocal(
        data.entries.map((entry) =>
          entry.petId || !selected.id ? entry : { ...entry, petId: selected.id },
        ),
      );
      // Lo secundario (comunidad y puntos) nunca debe impedir entrar a la app.
      const [sharedIds, remotePoints] = await Promise.all([
        loadMySharedEntryIds(current.uid).catch((err) => {
          console.warn("No se pudieron consultar las publicaciones compartidas", err);
          return [];
        }),
        loadPoints(current.uid).catch((err) => {
          console.warn("No se pudieron leer los puntos", err);
          return 0;
        }),
      ]);
      setSharedEntryIds(sharedIds);
      setPoints(remotePoints);
      setDataReady(true);
    } catch (e) {
      console.error("No se pudo cargar el perfil de Firebase", e);
      // Se conserva la copia local y se bloquean las escrituras hasta una lectura exitosa:
      // así un fallback vacío nunca puede borrar datos en la nube.
      setDataLoadCode(e?.code || "");
      setDataLoadError(firestoreErrorMessage(e));
    }
  }, []);
  useEffect(() => {
    if (!firebaseConfigured) return;
    return onAuthStateChanged(auth, (current) => {
      setUser(current);
      setAuthReady(true);
      if (!current) {
        setDataReady(false);
        setDataLoadError("");
        resetEntriesCache();
        return;
      }
      setDemo(false);
      hydrate(current);
    });
  }, [hydrate]);
  useEffect(() => {
    document.title =
      active === "home" ? "Huellita · El mundo de tu mejor amigo" : `${pageMeta[active]?.title || "Huellita"} · Huellita`;
  }, [active]);
  useEffect(() => {
    const syncRoute = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#/pet/")) return;
      const route = hash.replace(/^#\//, "").split("/")[0];
      setActive(
        Object.prototype.hasOwnProperty.call(pageMeta, route) ? route : "home",
      );
    };
    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, []);
  useEffect(() => {
    const sync = async () => {
      const match = window.location.hash.match(/^#\/pet\/(.+)$/);
      setPublicProfile(Boolean(match));
      if (match) {
        setPublicLoading(true);
        try {
          if (firebaseConfigured) {
            const remote = await getPublicPet(decodeURIComponent(match[1]));
            setPublicPet(remote);
          } else if (decodeURIComponent(match[1]) === pet.id) setPublicPet(pet);
          else setPublicPet(null);
        } catch (e) {
          console.error(e);
          setPublicPet(null);
        } finally {
          setPublicLoading(false);
        }
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [pet.id]);
  const setPet = async (next) => {
    const normalized = { ...next, id: next.id || crypto.randomUUID() };
    setPetLocal(normalized);
    setActivePetId(normalized.id);
    setPetsLocal((current) => {
      const list = current.length ? current : (pet.id ? [pet] : []);
      const exists = list.some((item) => item.id === normalized.id);
      return exists ? list.map((item) => item.id === normalized.id ? normalized : item) : [...list, normalized];
    });
    if (user && firebaseConfigured) {
      try {
        const saved = await savePetRemote(user.uid, normalized, user);
        setPetLocal(saved);
        setPetsLocal((current) => current.map((item) => item.id === saved.id ? saved : item));
      } catch (e) {
        console.error("Error guardando mascota en Firebase", e);
        toast("No se pudo guardar en Firebase. Tus cambios siguen en este dispositivo; reintentá en unos instantes.", "error");
        return;
      }
    }
    toast(user && firebaseConfigured ? "Ficha guardada ✓" : "Ficha guardada en este dispositivo ✓");
  };
  const switchPet = (id) => {
    const chosen = pets.find((item) => item.id === id);
    if (!chosen) return;
    setPetLocal(chosen);
    setActivePetId(chosen.id);
  };
  const addPet = () => {
    const fresh = { ...emptyPet, id: crypto.randomUUID?.() || String(Date.now()), name: "" };
    setPetsLocal((current) => {
      const list = current.length ? current : (pet.id || pet.name ? [{ ...pet, id: pet.id || crypto.randomUUID() }] : []);
      return [...list, fresh];
    });
    setPetLocal(fresh);
    setActivePetId(fresh.id);
    navigate("profile");
  };
  const setEntries = (updater) =>
    setEntriesLocal((current) => {
      const next = typeof updater === "function" ? updater(current) : updater;
      return next.map((entry) => entry.petId || !pet.id ? entry : { ...entry, petId: pet.id });
    });
  const syncErrorShown = useRef(false);
  useEffect(() => {
    if (!(user && firebaseConfigured && dataReady)) return;
    // Pequeño retraso para agrupar cambios seguidos en una sola escritura.
    const timer = window.setTimeout(() => {
      saveEntriesRemote(user.uid, entries)
        .then(() => { syncErrorShown.current = false; })
        .catch((e) => {
          console.error("Error guardando diario", e);
          if (!syncErrorShown.current) {
            syncErrorShown.current = true;
            toast("No pudimos sincronizar el diario con Firebase. Reintentaremos en el próximo cambio.", "error");
          }
        });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [entries, user, dataReady]);
  const saveDiaryEntry = async (entry, shareWithCommunity = false) => {
    const petEntry = { ...entry, petId: pet.id || "" };
    const nextEntries = [petEntry, ...entries];
    // In a real account, points are awarded only after Firestore confirms the save.
    if (user && firebaseConfigured) {
      await saveEntriesRemote(user.uid, nextEntries);
      if (shareWithCommunity) {
        await publishDiaryEntry(user.uid, petEntry, pet, user);
        setSharedEntryIds((current) =>
          current.includes(entry.id) ? current : [...current, entry.id],
        );
      }
    } else if (shareWithCommunity) {
      toast("Para compartir con la comunidad necesitás una cuenta. El recuerdo se guardó en tu diario.", "info");
    }
    setEntriesLocal(nextEntries);
    await awardPoints(10);
  };
  const deleteDiaryEntry = async (entryId) => {
    if (user && firebaseConfigured && sharedEntryIds.includes(entryId)) {
      // Primero retiramos la publicación pública; si falla, conservamos el recuerdo.
      await unpublishDiaryEntry(user.uid, entryId);
    }
    const nextEntries = entries.filter((entry) => entry.id !== entryId);
    if (user && firebaseConfigured)
      await saveEntriesRemote(user.uid, nextEntries);
    setEntriesLocal(nextEntries);
    setSharedEntryIds((current) => current.filter((id) => id !== entryId));
  };
  const toggleSharedEntry = async (entry) => {
    if (!user || !firebaseConfigured) {
      toast("Para compartir con la comunidad, iniciá sesión con tu cuenta.", "info");
      return;
    }
    const isShared = sharedEntryIds.includes(entry.id);
    try {
      if (isShared) await unpublishDiaryEntry(user.uid, entry.id);
      else await publishDiaryEntry(user.uid, { ...entry, petId: entry.petId || pet.id || "" }, pet, user);
      setSharedEntryIds((current) =>
        isShared
          ? current.filter((id) => id !== entry.id)
          : [...current, entry.id],
      );
    } catch (error) {
      console.error("No se pudo actualizar la publicación comunitaria", error);
      toast(
        isShared ? "No pudimos retirar la publicación." : "No pudimos compartir el recuerdo.",
        "error",
      );
      return;
    }
    toast(isShared ? "Retiramos el recuerdo de la comunidad." : "¡Recuerdo compartido con la comunidad! 🐾");
  };
  const awardPoints = async (amount) => {
    if (user && firebaseConfigured) {
      setPoints((current) => current + amount);
      try {
        // La suma es atómica en el servidor; se muestra el total real devuelto.
        setPoints(await updateLeaderboard(user.uid, amount, pet, user));
      } catch (e) {
        console.error("No se pudieron actualizar los puntos", e);
      }
    } else setPoints((current) => current + amount);
  };
  const navigate = (page) => {
    const safePage = Object.prototype.hasOwnProperty.call(pageMeta, page)
      ? page
      : "home";
    setActive(safePage);
    setMobileNavOpen(false);
    const nextHash = safePage === "home" ? "" : `#/${safePage}`;
    if (window.location.hash !== nextHash) window.location.hash = nextHash;
  };
  const handleLogout = async () => {
    if (!firebaseConfigured || !auth) {
      setDemo(false);
      return;
    }
    try {
      await signOut(auth);
      resetEntriesCache();
      setMobileNavOpen(false);
      navigate("home");
    } catch (error) {
      console.error("No se pudo cerrar la sesión", error);
      toast("No se pudo cerrar la sesión. Intentá nuevamente.", "error");
    }
  };

  const addMemory = () => {
    setActive("diary");
    setMobileNavOpen(false);
    window.setTimeout(
      () => document.querySelector(".diary-toolbar .primary-button")?.click(),
      80,
    );
  };
  const meta = pageMeta[active] || pageMeta.home;
  const currentPets = pets.length ? pets : (pet.id || pet.name ? [{ ...pet, id: pet.id || "legacy-pet" }] : []);
  const petEntries = entries.filter((entry) => entry.petId ? entry.petId === pet.id : currentPets.length <= 1);
  if (publicProfile) {
    if (publicLoading)
      return <PawLoader message="Buscando la ficha de tu mascota…" />;
    return publicPet ? (
      <>
        <PublicPet
          pet={publicPet}
          onBack={() => {
            window.location.hash = "";
            setPublicProfile(false);
            setActive("home");
          }}
        />
        <ImagePreview />
      </>
    ) : (
      <main className="public-missing">
        <h1>No encontramos esta ficha</h1>
        <p>
          El QR puede ser de una demo antigua o la ficha todavía no se publicó.
        </p>
        <a href={window.location.pathname}>Volver a Huellita</a>
      </main>
    );
  }
  if (firebaseConfigured && !authReady)
    return <PawLoader message="Preparando tu espacio…" />;
  if (firebaseConfigured && !user)
    return <AuthGate onDemo={() => setDemo(true)} />;
  if (firebaseConfigured && user && dataLoadError)
    return (
      <main className="data-error-page" role="alert">
        <div className="data-error-card">
          <div className="data-error-icon">
            <Heart size={25} />
          </div>
          <h1>No pudimos cargar tus datos</h1>
          <p>{dataLoadError}</p>
          <p className="data-error-note">
            Por seguridad, la aplicación no va a guardar una ficha vacía ni a
            sincronizar cambios hasta que Firebase vuelva a responder.
          </p>
          {dataLoadCode && (
            <p className="data-error-code">
              Código técnico: <code>{dataLoadCode}</code>
              {firebaseProjectId && <> · Proyecto: <code>{firebaseProjectId}</code></>}
            </p>
          )}
          <div className="data-error-actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => hydrate(user)}
            >
              <RefreshCw size={16} /> Reintentar
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={handleLogout}
            >
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </div>
      </main>
    );
  if (firebaseConfigured && user && !dataReady)
    return <PawLoader message="Cargando tus huellitas y recuerdos…" />;
  if (!user && !demo) return <AuthGate onDemo={() => setDemo(true)} />;
  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido" onClick={(e) => { e.preventDefault(); document.getElementById("contenido")?.focus(); }}>Saltar al contenido</a>
      <Sidebar active={active} onNavigate={navigate} pet={pet} pets={currentPets} onSwitchPet={switchPet} onAddPet={addPet} user={user} />
      {mobileNavOpen && (
        <div
          className="mobile-nav-overlay"
          onClick={() => setMobileNavOpen(false)}
        >
          <button
            className="mobile-nav-close"
            aria-label="Cerrar menú"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={20} />
          </button>
          <Sidebar active={active} onNavigate={navigate} pet={pet} pets={currentPets} onSwitchPet={switchPet} onAddPet={addPet} user={user} />
        </div>
      )}
      <main className="main-content" id="contenido" tabIndex={-1}>
        <Topbar
          title={meta.title}
          subtitle={meta.subtitle}
          onAdd={addMemory}
          onMobileMenu={() => setMobileNavOpen(true)}
          pet={pet}
          pets={currentPets}
          onSwitchPet={switchPet}
          onAddPet={addPet}
        />
        <div className="session-strip">
          <span>
            {firebaseConfigured
              ? "Sesión sincronizada con Firebase"
              : "Modo demostración · los datos se guardan en este navegador"}
          </span>
          {(user || demo) && (
            <button
              className="logout-button"
              onClick={handleLogout}
              type="button"
              aria-label={user ? "Cerrar sesión" : "Salir de la demo"}
              title={user ? "Cerrar sesión" : "Salir de la demo"}
            >
              <LogOut size={16} strokeWidth={2.2} />
              <span>{user ? "Cerrar sesión" : "Salir de la demo"}</span>
            </button>
          )}
        </div>
        {active === "home" && (
          <Dashboard pet={pet} entries={petEntries} onNavigate={navigate} />
        )}
        {active === "profile" && (
          <PetProfile pet={pet} pets={currentPets} onSwitchPet={switchPet} onAddPet={addPet} setPet={setPet} onNavigate={navigate} />
        )}
        {active === "qr" && <QRCard pet={pet} setPet={setPet} onNavigate={navigate} />}
        {active === "diary" && (
          <Diary
            pet={pet}
            entries={petEntries}
            setEntries={setEntries}
            onSaveEntry={saveDiaryEntry}
            onDeleteEntry={deleteDiaryEntry}
            sharedEntryIds={sharedEntryIds}
            onToggleShare={toggleSharedEntry}
          />
        )}
        {active === "community" && (
          <SharedPaws
            user={user}
            firebaseConfigured={Boolean(user && firebaseConfigured)}
          />
        )}
        {active === "health" && (
          <HealthRecords entries={petEntries} setEntries={setEntries} pet={pet} />
        )}
        {active === "account" && (
          <Account
            user={user}
            pet={pet}
            pets={currentPets}
            entries={entries}
            points={points}
            onLogout={handleLogout}
            onWiped={() => { setPetsLocal([]); setPetLocal({ ...emptyPet }); setEntriesLocal([]); setPoints(0); }}
          />
        )}
        {active === "ranking" && (
          <Leaderboard
            entries={petEntries}
            pet={pet}
            user={{ ...user, uid: user?.uid, points }}
          />
        )}
        <footer className="app-footer">
          <span>
            HUELLITA <Heart size={10} fill="currentColor" /> HECHO CON AMOR
          </span>
          <span>Una demo que crece con vos y tu mejor amigo.</span>
        </footer>
      </main>
      <ImagePreview />
      <Analytics />
    </div>
  );
}
