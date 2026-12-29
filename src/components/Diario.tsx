import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { spostaGiorni } from '../lib/date';
import { etichettaGiorno, formattaData, formattaNumero } from '../lib/formato';
import { PASTI, type Impostazioni, type Pasto, type Pesata, type VoceDiario } from '../lib/tipi';
import { leggiVociDelGiorno } from '../db/diario';
import { leggiImpostazioni } from '../db/impostazioni';
import { leggiPesata } from '../db/peso';
import { AggiungiVoce } from './AggiungiVoce';
import { Freccia } from './Freccia';
import { ModificaPeso } from './ModificaPeso';
import { ModificaVoce } from './ModificaVoce';
import { RiepilogoGiorno } from './RiepilogoGiorno';
import { SalvaPastoPreferito } from './SalvaPastoPreferito';
import { SezionePasto } from './SezionePasto';

interface Props {
  data: string;
  oggi: string;
  onCambiaData: (data: string) => void;
}

/** Diario di un giorno: riepilogo, pasti e navigazione tra i giorni. */
export function Diario({ data, oggi, onCambiaData }: Props) {
  const [voci, setVoci] = useState<VoceDiario[] | null>(null);
  const [impostazioni, setImpostazioni] = useState<Impostazioni | null>(null);
  const [aggiungiA, setAggiungiA] = useState<Pasto | null>(null);
  const [inModifica, setInModifica] = useState<VoceDiario | null>(null);
  const [daSalvare, setDaSalvare] = useState<{ pasto: Pasto; voci: VoceDiario[] } | null>(null);
  const [messaggio, setMessaggio] = useState('');
  const [pesata, setPesata] = useState<Pesata | undefined>(undefined);
  const [modificaPeso, setModificaPeso] = useState(false);
  const sceltaData = useRef<HTMLInputElement>(null);
  const titolo = etichettaGiorno(data, oggi, spostaGiorni(oggi, -1));

  const richiesta = useRef(0);
  const carica = useCallback(async () => {
    const questa = ++richiesta.current;
    const [vociGiorno, impostazioniSalvate, pesataGiorno] = await Promise.all([
      leggiVociDelGiorno(data),
      leggiImpostazioni(),
      leggiPesata(data),
    ]);
    // Nel frattempo è stato scelto un altro giorno: questi dati non servono più.
    if (questa !== richiesta.current) return;
    setVoci(vociGiorno);
    setImpostazioni(impostazioniSalvate);
    setPesata(pesataGiorno);
  }, [data]);

  useEffect(() => {
    // Le voci del giorno prima restano finché non arrivano le nuove: la pagina non lampeggia.
    void carica();
  }, [carica]);

  const chiudiAggiungi = useCallback(() => setAggiungiA(null), []);
  const chiudiModifica = useCallback(() => setInModifica(null), []);
  const chiudiSalvataggio = useCallback(() => setDaSalvare(null), []);
  const chiudiPeso = useCallback(() => setModificaPeso(false), []);

  useEffect(() => setMessaggio(''), [data]);

  return (
    <div class="diario">
      <header class="testata">
        <nav class="giorno" aria-label="Giorno">
          <button type="button" class="pulsante-icona" aria-label="Giorno precedente" onClick={() => onCambiaData(spostaGiorni(data, -1))}>
            <Freccia verso="indietro" />
          </button>
          <div class="giorno-titolo">
            <h1>{titolo}</h1>
            <button
              type="button"
              class="giorno-data"
              onClick={() => {
                const campo = sceltaData.current;
                if (!campo) return;
                if (typeof campo.showPicker === 'function') campo.showPicker();
                else campo.focus();
              }}
            >
              {titolo === 'Oggi' || titolo === 'Ieri' ? formattaData(data) : 'Cambia data'}
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 5h16v15H4zM8 3v4M16 3v4M4 10h16" />
              </svg>
            </button>
            <input
              ref={sceltaData}
              type="date"
              class="visivamente-nascosto"
              aria-label="Scegli la data"
              tabIndex={-1}
              value={data}
              max={oggi}
              onChange={(e) => e.currentTarget.value && onCambiaData(e.currentTarget.value)}
            />
          </div>
          <button
            type="button"
            class="pulsante-icona"
            aria-label="Giorno successivo"
            disabled={data >= oggi}
            onClick={() => onCambiaData(spostaGiorni(data, 1))}
          >
            <Freccia verso="avanti" />
          </button>
        </nav>
        {data !== oggi && (
          <button type="button" class="collegamento torna-oggi" onClick={() => onCambiaData(oggi)}>
            Torna a oggi
          </button>
        )}

        {voci === null || impostazioni === null ? (
          <p class="nota">Caricamento…</p>
        ) : (
          <RiepilogoGiorno voci={voci} obiettivoKcal={impostazioni.obiettivoKcal} passato={data < oggi} />
        )}
        {messaggio && (
          <p class="conferma" role="status">
            {messaggio}
          </p>
        )}
      </header>

      {voci !== null && (
        <>
          <div class="pasti">
            {PASTI.map((pasto) => (
              <SezionePasto
                key={pasto}
                pasto={pasto}
                voci={voci.filter((voce) => voce.pasto === pasto)}
                onAggiungi={(p) => {
                  setMessaggio('');
                  setAggiungiA(p);
                }}
                onModifica={setInModifica}
                onSalvaPreferito={(p, v) => setDaSalvare({ pasto: p, voci: v })}
              />
            ))}
          </div>
          <section class="peso-giorno foglio ultimo" aria-label="Peso">
            <button type="button" class="riga" onClick={() => setModificaPeso(true)}>
              <span class="riga-nome">Peso</span>
              <span class="riga-kcal">{pesata ? `${formattaNumero(pesata.kg, 2)} kg` : 'Registra il peso'}</span>
            </button>
          </section>
        </>
      )}

      {aggiungiA && (
        <AggiungiVoce
          data={data}
          pasto={aggiungiA}
          voci={voci ?? []}
          onChiudi={chiudiAggiungi}
          onCambiate={() => void carica()}
        />
      )}
      {daSalvare && (
        <SalvaPastoPreferito
          pasto={daSalvare.pasto}
          voci={daSalvare.voci}
          onChiudi={chiudiSalvataggio}
          onSalvato={(nome) => {
            setDaSalvare(null);
            setMessaggio(`Pasto preferito “${nome}” salvato.`);
          }}
        />
      )}
      {modificaPeso && (
        <ModificaPeso
          data={data}
          kg={pesata?.kg}
          onChiudi={chiudiPeso}
          onCambiato={() => {
            setModificaPeso(false);
            void carica();
          }}
        />
      )}
      {inModifica && (
        <ModificaVoce
          voce={inModifica}
          vociDelGiorno={voci ?? []}
          onChiudi={chiudiModifica}
          onModificata={() => {
            setInModifica(null);
            void carica();
          }}
        />
      )}
    </div>
  );
}
