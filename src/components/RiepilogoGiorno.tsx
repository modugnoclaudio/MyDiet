import { formattaNumero } from '../lib/formato';
import { avanzamentoObiettivo } from '../lib/obiettivo';
import type { ValoriNutrizionali } from '../lib/tipi';
import { BarraObiettivo } from './BarraObiettivo';
import { Nutrienti } from './Nutrienti';

interface Props {
  totale: ValoriNutrizionali;
  obiettivoKcal: number | null;
  /** il giorno è già finito: "Restavano" invece di "Restano" */
  passato: boolean;
}

/** Totale del giorno: kcal che restano, barra dell'obiettivo e macronutrienti. */
export function RiepilogoGiorno({ totale, obiettivoKcal, passato }: Props) {
  // Si calcola sulle kcal arrotondate che vengono mostrate, così mangiate + restanti = obiettivo.
  const kcal = Math.round(totale.kcal);
  const avanzamento = avanzamentoObiettivo(kcal, obiettivoKcal);

  return (
    <section class={`riepilogo${avanzamento?.superato ? ' superato' : ''}`} aria-label="Totale del giorno">
      {avanzamento && obiettivoKcal !== null ? (
        <>
          <p class="kcal-in-evidenza">
            {avanzamento.superato && <span aria-hidden="true">▲ </span>}
            {avanzamento.superato ? 'Superato di' : passato ? 'Restavano' : 'Restano'}{' '}
            <strong>{formattaNumero(avanzamento.superato ? avanzamento.eccedenza : avanzamento.rimanenti)}</strong> kcal
          </p>
          <BarraObiettivo kcal={kcal} obiettivoKcal={obiettivoKcal} avanzamento={avanzamento} />
        </>
      ) : (
        <>
          <p class="kcal-in-evidenza">
            <strong>{formattaNumero(kcal)}</strong> kcal
          </p>
          <p class="nota">Imposta un obiettivo nelle Impostazioni per vedere quante kcal restano.</p>
        </>
      )}
      <Nutrienti valori={totale} />
    </section>
  );
}
