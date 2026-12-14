import { ChevronLeft, ChevronRight } from "lucide-react";
import "./Pagination.css";

export default function Pagination({ page, pageSize, total, onChange, label = "elementos" }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return <nav className="pagination" aria-label="Paginación">
    <span className="pagination-summary">{start}–{end} de {total} {label}</span>
    <div className="pagination-controls">
      <button type="button" onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft size={16}/><span>Anterior</span></button>
      <span className="pagination-page">Página {page} de {pages}</span>
      <button type="button" onClick={() => onChange(Math.min(pages, page + 1))} disabled={page >= pages} aria-label="Página siguiente"><span>Siguiente</span><ChevronRight size={16}/></button>
    </div>
  </nav>;
}
