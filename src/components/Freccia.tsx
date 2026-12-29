/** Freccia dei pulsanti per passare al giorno o al periodo precedente o successivo. */
export function Freccia({ verso }: { verso: 'indietro' | 'avanti' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={verso === 'indietro' ? 'm14.5 5-7 7 7 7' : 'm9.5 5 7 7-7 7'} />
    </svg>
  );
}
