import type { Kind } from "./instrumentFamily";

export default function InstrumentIcon({ kind }: { kind: Kind }) {
  const wind = kind === "flute" || kind === "clarinet";
  const guitar = kind === "guitar" || kind === "electricGuitar" || kind === "bass" || kind === "electricBass";
  return (
    <svg width="23" height="23" viewBox="0 0 28 28" fill="none" stroke="currentColor"
      strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "piano" ? <>
        <rect x="2.5" y="5" width="23" height="18" rx="2" />
        <path d="M8 16v7m6-7v7m6-7v7" />
        <path d="M8 6v9m6-9v9m6-9v9" strokeWidth="3.2" />
      </> : kind === "drums" ? <>
        <circle cx="14" cy="17" r="6" />
        <ellipse cx="7" cy="13" rx="3.2" ry="1.8" />
        <ellipse cx="21" cy="13" rx="3.2" ry="1.8" />
        <path d="M4 7.5h6M18 7.5h6M7 14.8V23M21 14.8V23M7 7.5v3.7M21 7.5v3.7" />
      </> : kind === "notes" ? <>
        <path d="M10 20V7l13-3v13M10 11l13-3" />
        <ellipse cx="7" cy="21" rx="3" ry="2.5" /><ellipse cx="20" cy="18" rx="3" ry="2.5" />
      </> : wind ? (
        <g transform="rotate(43 14 14)">
          {kind === "flute" ? <path d="M12 1h4v26h-4zM12 7h4m-4 17h4m-2-21v1" /> :
            <path d="M13 1h2l1 8v11l2.5 6h-9l2.5-6V9zm-1 7h4m-4 12h4" />}
          <path d="M14 10h.1M14 13h.1M14 16h.1M14 19h.1" strokeWidth="2" />
        </g>
      ) : (
        <g transform="rotate(40 14 14)">
          {guitar ? <>
            <path d="M13 10q-5-1-4 4c1 3-2 3-2 7 0 7 14 7 14 0 0-4-3-4-2-7q1-5-4-4" />
            <circle cx="14" cy="16" r="2" />
          </> : <>
            <path d="M13 10Q8 9 9 15q3 1 0 4c-4 8 14 8 10 0q-3-3 0-4 1-6-4-5" />
            <path d="M14 16v6m-2-4h4" />
            {kind === "cello" && <path d="M14 25v2" />}
          </>}
          <path d="M13 13V2h2v11m-3 8h4M12 4h4" />
        </g>
      )}
    </svg>
  );
}
