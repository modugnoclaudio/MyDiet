import { useEffect, useRef, useState } from 'preact/hooks';
import { superaObiettivo, totaliPerGiorno } from '../lib/andamento';
import { spostaGiorni } from '../lib/date';
import { etichettaGiorno, formattaNumero } from '../lib/formato';
import { giorniConVoci, leggiVociTraDate } from '../db/diario';
import { leggiImpostazioni } from '../db/impostazioni';
import { Andamento } from './Andamento';
import { AndamentoPeso } from './AndamentoPeso';

interface Props {
  oggi: string;
  onApriGiorno: (data: string) => void;
}

interface Giorno {
  data: string;
  kcal: number;
}

const GIORNI_INIZIALI = 7;
const GIORNI_IN_PIU = 30;

/** Totali delle date indicate, in ordine decrescente e tutte con almeno una voce. */
async function leggiTotali(date: readonly string[]): Promise<Giorno[]> {
  const ultima = date[0];
  const prima = date[date.length - 1];
  if (ultima === undefined || prima === undefined) return [];
  const totali = totaliPerGiorno(await leggiVociTraDate(prima, ultima));
  return date.map((data) => ({ data, kcal: Math.round(totali.get(data)?.kcal ?? 0) }));
}

/** Andamento delle kcal e del peso, ed elenco dei giorni con voci: prima i più recenti, gli altri su richiesta. */
export function Storico({ oggi, onApriGiorno }: Props) {
  const [date, setDate] = useState<string[]>([]);
  const [giorni, setGiorni] = useState<Giorno[] | null>(null);
  const [obiettivo, setObiettivo] = useState<number | null>(null);
  const elenco = useRef<HTMLUListElement>(null);
  /** posizione del primo giorno appena aggiunto, da mettere a fuoco */
  const [primoNuovo, setPrimoNuovo] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      const [tutte, impostazioni] = await Promise.all([giorniConVoci(), leggiImpostazioni()]);
      const totali = await leggiTotali(tutte.slice(0, GIORNI_INIZIALI));
      setObiettivo(impostazioni.obiettivoKcal);
      setDate(tutte);
      setGiorni(totali);
    })();
  }, []);

  // Il pulsante si sposta in fondo: chi usa la tastiera o un lettore di schermo riparte dal primo giorno aggiunto
  useEffect(() => {
    if (primoNuovo === null) return;
    elenco.current?.querySelectorAll('button')[primoNuovo]?.focus({ preventScroll: true });
  }, [primoNuovo]);

  async function mostraAltri(mostrati: readonly Giorno[]) {
    const altri = await leggiTotali(date.slice(mostrati.length, mostrati.length + GIORNI_IN_PIU));
    setGiorni([...mostrati, ...altri]);
    setPrimoNuovo(mostrati.length);
  }

  const ieri = spostaGiorni(oggi, -1);
  const inPiu = Math.min(GIORNI_IN_PIU, date.length - (giorni?.length ?? 0));
  return (
    <div class="storico">
      <header class="testata">
        <h1>Storico</h1>
      </header>
      <Andamento oggi={oggi} onApriGiorno={onApriGiorno} />
      <AndamentoPeso oggi={oggi} />
      <section class="foglio ultimo" aria-labelledby="titolo-giorni">
        <h2 class="titolo-sezione" id="titolo-giorni">Giorni registrati</h2>
        {giorni === null ? (
          <p class="nota">Caricamento…</p>
        ) : giorni.length === 0 ? (
          <p class="nota">Il diario è ancora vuoto.</p>
        ) : (
          <>
            <ul class="elenco" ref={elenco}>
              {giorni.map(({ data, kcal }) => {
                const oltre = superaObiettivo(kcal, obiettivo, data === oggi);
                return (
                  <li key={data}>
                    <button type="button" class="riga" onClick={() => onApriGiorno(data)}>
                      <span class="riga-nome">{etichettaGiorno(data, oggi, ieri)}</span>
                      {(oltre !== null || data === oggi) && (
                        <span class={`riga-dettaglio${oltre ? ' fuori-obiettivo' : ''}`}>
                          {oltre && <span aria-hidden="true">▲ </span>}
                          {oltre ? 'Oltre l’obiettivo' : oltre === false ? 'Entro l’obiettivo' : 'In corso'}
                        </span>
                      )}
                      <span class="riga-kcal">{formattaNumero(kcal)} kcal</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {inPiu > 0 && (
              <button type="button" class="pulsante-secondario mostra-altri" onClick={() => void mostraAltri(giorni)}>
                {inPiu === 1 ? 'Mostra un altro giorno' : `Mostra altri ${inPiu} giorni`}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
