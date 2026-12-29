import { useEffect, useState } from 'preact/hooks';
import {
  etichettaPeriodo,
  periodoDi,
  riepilogoPeriodo,
  spostaPeriodo,
  type Periodo,
  type RiepilogoPeriodo,
  type TipoPeriodo,
} from '../lib/andamento';
import { formattaData, formattaNumero } from '../lib/formato';
import { leggiVociTraDate } from '../db/diario';
import { leggiImpostazioni } from '../db/impostazioni';
import { Freccia } from './Freccia';
import { GraficoKcal } from './GraficoKcal';
import { Nutrienti } from './Nutrienti';

interface Props {
  oggi: string;
  onApriGiorno: (data: string) => void;
}

/** Andamento settimanale o mensile: grafico delle kcal, medie e tabella. */
export function Andamento({ oggi, onApriGiorno }: Props) {
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDi('settimana', oggi));
  const [dati, setDati] = useState<{ riepilogo: RiepilogoPeriodo; obiettivo: number | null } | null>(null);
  const [selezionato, setSelezionato] = useState<string | null>(null);

  useEffect(() => {
    let attuale = true;
    void Promise.all([leggiVociTraDate(periodo.inizio, periodo.fine), leggiImpostazioni()]).then(([voci, impostazioni]) => {
      if (!attuale) return;
      setDati({ riepilogo: riepilogoPeriodo(voci, periodo, impostazioni.obiettivoKcal, oggi), obiettivo: impostazioni.obiettivoKcal });
    });
    setSelezionato(null);
    return () => {
      attuale = false;
    };
  }, [periodo, oggi]);

  function cambiaTipo(tipo: TipoPeriodo) {
    if (tipo !== periodo.tipo) setPeriodo(periodoDi(tipo, oggi));
  }

  const riepilogo = dati?.riepilogo;
  // Nel periodo in corso i giorni futuri non vanno mostrati come "senza dati"
  const giorni = riepilogo?.giorni.filter((g) => g.data <= oggi) ?? [];
  const oggiConDati = giorni.some((g) => g.inCorso && g.kcal !== null);
  // Se oggi ha già superato l'obiettivo la colonna è "oltre", non "in corso"
  const colonnaInCorso = giorni.some((g) => g.inCorso && g.kcal !== null && !g.oltreObiettivo);
  const giornoScelto = riepilogo?.giorni.find((g) => g.data === selezionato);

  return (
    <section class="andamento foglio" aria-label="Andamento">
      <div class="segmenti" role="group" aria-label="Periodo">
        {(['settimana', 'mese'] as const).map((tipo) => (
          <button key={tipo} type="button" aria-pressed={periodo.tipo === tipo} onClick={() => cambiaTipo(tipo)}>
            {tipo === 'settimana' ? 'Settimana' : 'Mese'}
          </button>
        ))}
      </div>

      <nav class="giorno" aria-label="Periodo precedente o successivo">
        <button type="button" class="pulsante-icona" aria-label="Periodo precedente" onClick={() => setPeriodo(spostaPeriodo(periodo, -1))}>
          <Freccia verso="indietro" />
        </button>
        <h2 class="giorno-titolo">{etichettaPeriodo(periodo)}</h2>
        <button
          type="button"
          class="pulsante-icona"
          aria-label="Periodo successivo"
          disabled={periodo.fine >= oggi}
          onClick={() => setPeriodo(spostaPeriodo(periodo, 1))}
        >
          <Freccia verso="avanti" />
        </button>
      </nav>

      {!riepilogo ? (
        <p class="nota">Caricamento…</p>
      ) : riepilogo.giorniConDati === 0 ? (
        <p class="nota">Nessun alimento registrato in questo periodo.</p>
      ) : (
        <>
          <GraficoKcal
            giorni={riepilogo.giorni}
            obiettivoKcal={dati.obiettivo}
            tipo={periodo.tipo}
            selezionato={selezionato}
            onSeleziona={setSelezionato}
          />
          {(dati.obiettivo !== null || colonnaInCorso) && (
            <p class="grafico-legenda">
              {dati.obiettivo !== null && (
                <>
                  <span>
                    <span class="chiave entro" aria-hidden="true" /> entro l’obiettivo
                  </span>
                  <span>
                    <span class="chiave oltre" aria-hidden="true" /> oltre l’obiettivo
                  </span>
                </>
              )}
              {colonnaInCorso && (
                <span>
                  <span class="chiave in-corso" aria-hidden="true" /> oggi, in corso
                </span>
              )}
            </p>
          )}
          <p class="grafico-dettaglio" role="status">
            {giornoScelto ? (
              <>
                <strong>{formattaData(giornoScelto.data)}</strong>:{' '}
                {giornoScelto.kcal === null ? 'nessun dato' : `${formattaNumero(giornoScelto.kcal)} kcal`}
                {giornoScelto.oltreObiettivo === true && ' · ▲ oltre l’obiettivo'}
                {giornoScelto.oltreObiettivo === false && ' · entro l’obiettivo'}
                {giornoScelto.inCorso && giornoScelto.kcal !== null && ' · giornata in corso'}{' '}
                <button type="button" class="collegamento" onClick={() => onApriGiorno(giornoScelto.data)}>
                  Apri nel diario
                </button>
              </>
            ) : (
              'Tocca una colonna per vedere il giorno.'
            )}
          </p>

          {riepilogo.media === null ? (
            <p class="nota">La giornata in corso non conta nelle medie: le vedrai da domani.</p>
          ) : (
            <>
              <div class="statistiche">
                <div class="statistica">
                  <span class="statistica-etichetta">Media giornaliera</span>
                  <span class="statistica-valore">{formattaNumero(riepilogo.media.kcal)} kcal</span>
                </div>
                {riepilogo.giorniEntroObiettivo !== null && (
                  <div class="statistica">
                    <span class="statistica-etichetta">Giorni entro l’obiettivo</span>
                    <span class="statistica-valore">
                      {riepilogo.giorniEntroObiettivo} su {riepilogo.giorniFiniti}
                    </span>
                  </div>
                )}
              </div>
              <Nutrienti valori={riepilogo.media} />
              <p class="nota">
                Media di {riepilogo.giorniFiniti} {riepilogo.giorniFiniti === 1 ? 'giorno' : 'giorni'} con alimenti
                registrati{oggiConDati && ', oggi escluso'}.
              </p>
            </>
          )}

          <details class="tabella-andamento">
            <summary>Mostra i valori in tabella</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Giorno</th>
                  <th scope="col">kcal</th>
                  {dati.obiettivo !== null && <th scope="col">Obiettivo</th>}
                </tr>
              </thead>
              <tbody>
                {giorni.map((g) => (
                  <tr key={g.data}>
                    <th scope="row">{formattaData(g.data)}</th>
                    <td>{g.kcal === null ? '—' : formattaNumero(g.kcal)}</td>
                    {dati.obiettivo !== null && (
                      <td>{g.oltreObiettivo ? '▲ oltre' : g.kcal === null ? '—' : g.inCorso ? 'in corso' : 'entro'}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
