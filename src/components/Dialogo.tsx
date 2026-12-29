import { createContext, type ComponentChildren, type RefObject } from 'preact';
import { useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'preact/hooks';

interface Contesto {
  finestra: RefObject<HTMLDialogElement>;
  /** azioni del tasto Indietro registrate dai passaggi interni; vale l'ultima */
  indietro: { current: (() => void)[] };
}

const ContestoDialogo = createContext<Contesto | null>(null);

/** Mette il cursore nel primo campo utile; una quantità già scritta viene selezionata, così basta digitare per sostituirla. */
function attivaPrimoCampo(finestra: HTMLDialogElement | null) {
  const campo = finestra?.querySelector<HTMLElement>('[autofocus], .dialogo-corpo :is(input, select, button)');
  campo?.focus();
  if (campo instanceof HTMLInputElement) campo.select();
}

interface Props {
  titolo: string;
  onChiudi: () => void;
  children: ComponentChildren;
  /** barra sempre visibile in fondo alla finestra */
  piede?: ComponentChildren;
}

/**
 * Finestra in sovrimpressione. È un `<dialog>` nativo: il browser tiene il focus
 * al suo interno e la chiude con Esc e con il tasto Indietro di Android. Si
 * chiude anche con la × o toccando fuori.
 */
export function Dialogo({ titolo, onChiudi, children, piede }: Props) {
  const finestra = useRef<HTMLDialogElement>(null);
  const indietro = useRef<(() => void)[]>([]);
  const pressioneFuori = useRef(false);
  const aperta = useRef(false);
  const contesto = useMemo(() => ({ finestra, indietro }), []);

  useLayoutEffect(() => {
    const elemento = finestra.current!;
    aperta.current = true;
    elemento.showModal();
    attivaPrimoCampo(elemento);
    return () => {
      aperta.current = false;
      // Restituisce il focus al pulsante che ha aperto la finestra.
      elemento.close();
    };
  }, []);

  return (
    <ContestoDialogo.Provider value={contesto}>
      <dialog
        class="dialogo"
        aria-label={titolo}
        ref={finestra}
        onCancel={(e) => {
          if (e.target !== e.currentTarget) return;
          // Esc o Indietro: la finestra si toglie dal componente che la mostra, oppure si torna al passaggio precedente.
          e.preventDefault();
          (indietro.current.at(-1) ?? onChiudi)();
        }}
        // Il browser può chiuderla comunque (es. due Indietro di fila senza toccare nulla).
        onClose={() => aperta.current && onChiudi()}
        // Si chiude solo se il tocco inizia e finisce fuori: selezionare il testo di un campo uscendo dal bordo non basta.
        onPointerDown={(e) => (pressioneFuori.current = e.target === e.currentTarget)}
        onClick={(e) => e.target === e.currentTarget && pressioneFuori.current && onChiudi()}
      >
        <header class="dialogo-testata">
          <h1>{titolo}</h1>
          <button type="button" class="dialogo-chiudi" aria-label="Chiudi" onClick={onChiudi}>
            ×
          </button>
        </header>
        <div class="dialogo-corpo">{children}</div>
        {piede && <footer class="dialogo-piede">{piede}</footer>}
      </dialog>
    </ContestoDialogo.Provider>
  );
}

interface PropsPasso {
  /** torna al passaggio precedente (Esc o Indietro); se assente, si chiude la finestra */
  onIndietro?: () => void;
  children: ComponentChildren;
}

/**
 * Un passaggio dentro una `Dialogo` (es. ricerca → quantità): quando compare
 * riporta in cima la finestra e attiva il primo campo. Dare una `key` diversa a
 * ogni passaggio.
 */
export function PassoDialogo({ onIndietro, children }: PropsPasso) {
  const contesto = useContext(ContestoDialogo);
  const azione = useRef(onIndietro);
  azione.current = onIndietro;
  const conIndietro = onIndietro !== undefined;

  useEffect(() => {
    contesto?.finestra.current?.querySelector('.dialogo-corpo')?.scrollTo(0, 0);
    attivaPrimoCampo(contesto?.finestra.current ?? null);
  }, [contesto]);

  useEffect(() => {
    if (!contesto || !conIndietro) return;
    const azioni = contesto.indietro;
    const torna = () => azione.current?.();
    azioni.current.push(torna);
    return () => {
      azioni.current = azioni.current.filter((a) => a !== torna);
    };
  }, [contesto, conIndietro]);

  return <>{children}</>;
}
