import { formattaNumero } from '../lib/formato';
import { segmentiBarra, type AvanzamentoObiettivo } from '../lib/obiettivo';
import { PASTI } from '../lib/tipi';

interface Props {
  /** kcal del giorno, già arrotondate come vengono mostrate */
  kcal: number;
  /** kcal di ciascun pasto, nell'ordine di `PASTI`: una parte della barra per ognuno */
  kcalPasti: readonly number[];
  obiettivoKcal: number;
  avanzamento: AvanzamentoObiettivo;
}

/** Barra delle kcal del giorno rispetto all'obiettivo, divisa per pasto (stessi toni delle fasce del diario). */
export function BarraObiettivo({ kcal, kcalPasti, obiettivoKcal, avanzamento }: Props) {
  const larghezze = segmentiBarra(kcalPasti, obiettivoKcal);
  return (
    <>
      <div
        class="barra"
        role="progressbar"
        aria-label="Kcal rispetto all'obiettivo"
        aria-valuemin={0}
        aria-valuemax={obiettivoKcal}
        aria-valuenow={kcal}
        aria-valuetext={`${formattaNumero(kcal)} di ${formattaNumero(obiettivoKcal)} kcal`}
      >
        {larghezze.map(
          (larghezza, i) =>
            larghezza > 0 && <div key={PASTI[i]} class={`barra-pasto barra-pasto-${i + 1}`} style={{ width: `${larghezza}%` }} />,
        )}
      </div>
      <p class="obiettivo-testo">
        <span>
          {formattaNumero(kcal)} di {formattaNumero(obiettivoKcal)} kcal
        </span>
        <span>{formattaNumero(avanzamento.percentuale)}%</span>
      </p>
    </>
  );
}
