import type { ComponentChildren } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';

interface Props {
  titolo: string;
  /** cosa succede confermando */
  children: ComponentChildren;
  /** testo del pulsante che conferma, es. "Elimina" */
  azione: string;
  /** scritta nella linguetta sopra il titolo, es. il pasto */
  linguetta?: string;
  /** colore della linguetta: la posizione del pasto nel diario (1–4) */
  fascia?: number;
  onConferma: () => void | Promise<void>;
  onAnnulla: () => void;
}

/**
 * Domanda prima di un'azione che non si può annullare. È un `<dialog>` nativo:
 * parte con il focus su "Annulla" e si chiude anche con Esc, con Indietro o
 * toccando fuori, senza eliminare nulla.
 */
export function Conferma({ titolo, children, azione, linguetta, fascia = 1, onConferma, onAnnulla }: Props) {
  const finestra = useRef<HTMLDialogElement>(null);
  const annulla = useRef<HTMLButtonElement>(null);
  const aperta = useRef(false);
  const inCorso = useRef(false);
  const id = useId();

  useLayoutEffect(() => {
    const elemento = finestra.current!;
    aperta.current = true;
    elemento.showModal();
    // Con i caratteri molto grandi "Annulla" può essere più in basso: il titolo resta in vista.
    annulla.current?.focus({ preventScroll: true });
    return () => {
      aperta.current = false;
      elemento.close();
    };
  }, []);

  async function conferma() {
    // Un doppio tocco non ripete l'azione.
    if (inCorso.current) return;
    inCorso.current = true;
    try {
      await onConferma();
    } finally {
      inCorso.current = false;
    }
  }

  return (
    <dialog
      class={`dialogo conferma-azione fascia-${fascia}`}
      role="alertdialog"
      aria-labelledby={`${id}-titolo`}
      aria-describedby={`${id}-testo`}
      ref={finestra}
      onCancel={(e) => {
        e.preventDefault();
        onAnnulla();
      }}
      onClose={() => aperta.current && onAnnulla()}
      onClick={(e) => e.target === e.currentTarget && onAnnulla()}
    >
      {linguetta && <p class="conferma-linguetta">{linguetta}</p>}
      <div class="dialogo-corpo">
        <h1 id={`${id}-titolo`}>{titolo}</h1>
        <div class="conferma-testo" id={`${id}-testo`}>
          {children}
        </div>
        <div class="azioni">
          <button type="button" class="pulsante-secondario" ref={annulla} onClick={onAnnulla}>
            Annulla
          </button>
          <button type="button" class="pulsante-elimina" onClick={() => void conferma()}>
            {azione}
          </button>
        </div>
      </div>
    </dialog>
  );
}
