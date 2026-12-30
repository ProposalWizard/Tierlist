"use client";

/** The main menu's sheet (Load, Credits, Choose a save to replace): a tap outside or ✕ closes it. Styles: mainMenu.css. */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="mm-sheet-back" onClick={onClose} role="dialog" aria-modal aria-label={title}>
      <div className="mm-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="mm-sheet-head">
          <div className="mm-display mm-sheet-title">{title}</div>
          <button type="button" className="mm-x" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="mm-sheet-body">{children}</div>
      </div>
    </div>
  );
}
