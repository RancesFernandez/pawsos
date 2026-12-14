import { Component } from "react";
import { PawPrint } from "lucide-react";

/** Evita la pantalla en blanco ante un error inesperado y ofrece una salida clara. */
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("Error inesperado en la interfaz", error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="data-error-page" role="alert">
        <div className="data-error-card">
          <div className="data-error-icon"><PawPrint size={25} /></div>
          <h1>Algo no salió como esperábamos</h1>
          <p>Tus datos están a salvo. Probá recargar la página; si el problema sigue, volvé a iniciar sesión.</p>
          <div className="data-error-actions">
            <button type="button" className="primary-button" onClick={() => window.location.reload()}>
              Recargar
            </button>
          </div>
        </div>
      </main>
    );
  }
}
