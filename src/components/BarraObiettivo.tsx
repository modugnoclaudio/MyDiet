import { formattaNumero } from '../lib/formato';
import type { AvanzamentoObiettivo } from '../lib/obiettivo';

interface Props {
  /** kcal del giorno, già arrotondate come vengono mostrate */
  kcal: number;
  obiettivoKcal: number;
  avanzamento: AvanzamentoObiettivo;
}

/** Barra di avanzamento delle kcal del giorno rispetto all'obiettivo. */
export function BarraObiettivo({ kcal, obiettivoKcal, avanzamento }: Props) {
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
        <div class="barra-riempimento" style={{ width: `${avanzamento.percentualeBarra}%` }} />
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
