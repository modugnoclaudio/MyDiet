import { useEffect, useState } from 'preact/hooks';

interface Props {
  ricerca: string;
  trovati: number;
  /** numero di risultati oltre il quale la ricerca si ferma */
  massimo: number;
}

const ATTESA = 800;

/** Avviso visibile se non si trova nulla e, per i lettori di schermo, numero di risultati quando si smette di scrivere. */
export function EsitoRicerca({ ricerca, trovati, massimo }: Props) {
  const [annuncio, setAnnuncio] = useState('');
  const attiva = ricerca.trim() !== '';

  useEffect(() => {
    if (!attiva) {
      setAnnuncio('');
      return;
    }
    const testo =
      trovati === 0
        ? 'Nessun alimento trovato.'
        : trovati === 1
          ? '1 alimento trovato.'
          : `${trovati >= massimo ? 'Almeno ' : ''}${trovati} alimenti trovati.`;
    const timer = setTimeout(() => setAnnuncio(testo), ATTESA);
    return () => clearTimeout(timer);
  }, [ricerca, attiva, trovati, massimo]);

  return (
    <>
      {attiva && trovati === 0 && (
        <p class="nota" aria-hidden="true">
          Nessun alimento trovato.
        </p>
      )}
      <p class="visivamente-nascosto" role="status">
        {annuncio}
      </p>
    </>
  );
}
