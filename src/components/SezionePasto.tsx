import { nomeCompleto } from '../lib/alimenti';
import { totaleVoci, valoriVoce } from '../lib/diario';
import { formattaNumero } from '../lib/formato';
import { ETICHETTE_PASTI, PASTI, type Pasto, type VoceDiario } from '../lib/tipi';
import { descriviMisura } from '../lib/unita';

interface Props {
  pasto: Pasto;
  voci: VoceDiario[];
  onAggiungi: (pasto: Pasto) => void;
  onModifica: (voce: VoceDiario) => void;
  onSalvaPreferito: (pasto: Pasto, voci: VoceDiario[]) => void;
}

/** Voci di un pasto con il relativo totale; un pasto vuoto occupa una sola riga, tutta da toccare. */
export function SezionePasto({ pasto, voci, onAggiungi, onModifica, onSalvaPreferito }: Props) {
  const etichetta = ETICHETTE_PASTI[pasto];
  const vuoto = voci.length === 0;

  return (
    <section class={`pasto fascia-${PASTI.indexOf(pasto) + 1}${vuoto ? ' vuoto' : ''}`} aria-label={etichetta}>
      <header class="pasto-testata">
        <h2>{etichetta}</h2>
        {!vuoto && (
          <>
            <button
              type="button"
              class="pasto-azione salva-preferito"
              aria-label={`Salva ${etichetta.toLowerCase()} come pasto preferito`}
              onClick={() => onSalvaPreferito(pasto, voci)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m12 4 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z" />
              </svg>
            </button>
            <span class="pasto-kcal">{formattaNumero(totaleVoci(voci).kcal)} kcal</span>
          </>
        )}
        <button
          type="button"
          class="pasto-azione aggiungi"
          aria-label={`Aggiungi a ${etichetta.toLowerCase()}`}
          onClick={() => onAggiungi(pasto)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 6v12M6 12h12" />
          </svg>
        </button>
      </header>
      {!vuoto && (
        <ul class="elenco">
          {voci.map((voce) => (
            <li key={voce.id}>
              <button type="button" class="riga" onClick={() => onModifica(voce)}>
                <span class="riga-nome">
                  {nomeCompleto(voce.alimento)}{' '}
                  <span class="riga-dettaglio">
                    {voce.misura
                      ? `${descriviMisura(voce.misura.quantita, voce.misura.unita, formattaNumero)} · ${formattaNumero(voce.grammi, 1)} g`
                      : `${formattaNumero(voce.grammi, 1)} g`}
                  </span>
                </span>
                <span class="riga-kcal">{formattaNumero(valoriVoce(voce).kcal)} kcal</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
