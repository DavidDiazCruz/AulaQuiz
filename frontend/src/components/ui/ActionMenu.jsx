import { useEffect, useRef, useState } from 'react';

/** Menú desplegable ligero (sin depender del JavaScript de Bootstrap). */
export default function ActionMenu({ items, label = 'Más acciones' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <div className="position-relative" ref={ref}>
      <button type="button" className="btn btn-light btn-sm" aria-haspopup="menu" aria-expanded={open}
        aria-label={label} onClick={() => setOpen((o) => !o)}>
        <i className="bi bi-three-dots" />
      </button>
      {open && (
        <div className="dropdown-menu show" role="menu" style={{ right: 0, left: 'auto', top: '110%', minWidth: 200 }}>
          {items.filter(Boolean).map((item) => (
            <button key={item.label} type="button" role="menuitem"
              className={`dropdown-item ${item.danger ? 'text-danger' : ''}`}
              onClick={() => { setOpen(false); item.onClick(); }}>
              <i className={`bi ${item.icon} me-2`} />{item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
