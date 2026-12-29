import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { ALIMENTI_BASE, FONTE_ALIMENTI_BASE } from '../data/alimentiBase';
import { nomeCompleto } from '../lib/alimenti';
import { spostaGiorni } from '../lib/date';
import { creaVoce, totaleVoci } from '../lib/diario';
import { formattaNumero } from '../lib/formato';
import { cercaAlimenti } from '../lib/ricerca';
import { usatiSpesso, vociDaElementi } from '../lib/preferiti';
import { ETICHETTE_PASTI, type Alimento, type AlimentoPersonale, type Pasto, type PastoPreferito, type Unita, type VoceDiario } from '../lib/tipi';
import { descriviMisura, leggiQuantita, unitaDisponibili, unitaIniziale } from '../lib/unita';
import { valoriPerGrammi } from '../lib/valori';
import { elencaAlimentiPersonali } from '../db/alimenti';
import { aggiungiVoci, eliminaVoci, leggiVociTraDate } from '../db/diario';
import { elencaPastiPreferiti } from '../db/pastiPreferiti';
import { leggiUnitaPersonali, salvaUnitaPersonali } from '../db/unita';
import { CampoQuantita } from './CampoQuantita';
import { Dialogo, PassoDialogo } from './Dialogo';
import { Errori } from './Errori';
import { GestioneUnita } from './GestioneUnita';
import { ModuloAlimento } from './ModuloAlimento';
import { Nutrienti } from './Nutrienti';
import { RigaAlimento } from './RigaAlimento';

interface Props {
  data: string;
  pasto: Pasto;
  /** voci già presenti nel giorno, per il totale del pasto */
  voci: readonly VoceDiario[];
  onChiudi: () => void;
  /** le voci del giorno sono cambiate (inserimento o annullamento); la finestra resta aperta */
  onCambiate: () => void;
}

/** Ricerca e inserimento nel diario di uno o più alimenti di seguito, con la possibilità di annullare l'ultimo. */
export function AggiungiVoce({ data, pasto: pastoIniziale, voci, onChiudi, onCambiate }: Props) {
  const [personali, setPersonali] = useState<AlimentoPersonale[]>([]);
  const [ricerca, setRicerca] = useState('');
  const [selezionato, setSelezionato] = useState<Alimento | null>(null);
  const [creazione, setCreazione] = useState(false);
  const [quantita, setQuantita] = useState('');
  const [unitaPersonali, setUnitaPersonali] = useState<Unita[]>([]);
  const [unita, setUnita] = useState<Unita | null>(null);
  const [pasto, setPasto] = useState(pastoIniziale);
  const [errori, setErrori] = useState<string[]>([]);
  /** messaggio sull'ultima operazione, mostrato in fondo alla finestra */
  const [esito, setEsito] = useState('');
  /** id delle voci dell'ultimo inserimento */
  const [annullabili, setAnnullabili] = useState<string[]>([]);
  const occupato = useRef(false);

  const [pastiPreferiti, setPastiPreferiti] = useState<PastoPreferito[]>([]);
  const [vociRecenti, setVociRecenti] = useState<VoceDiario[]>([]);

  useEffect(() => {
    void elencaAlimentiPersonali().then(setPersonali);
    void elencaPastiPreferiti().then(setPastiPreferiti);
    void leggiVociTraDate(spostaGiorni(data, -59), data).then(setVociRecenti);
  }, [data]);

  const perId = useMemo(() => new Map<string, Alimento>([...ALIMENTI_BASE, ...personali].map((a) => [a.id, a])), [personali]);
  const frequenti = useMemo(
    () =>
      usatiSpesso(vociRecenti, pasto, data)
        .map((u) => ({ ...u, alimento: perId.get(u.alimentoId) }))
        .filter((u): u is typeof u & { alimento: Alimento } => u.alimento !== undefined),
    [vociRecenti, pasto, data, perId],
  );

  /** Inserisce nel diario e torna alla ricerca, pronta per l'alimento successivo. */
  async function inserisci(nome: string, azione: () => Promise<VoceDiario[]>) {
    // La finestra resta aperta: un doppio tocco non deve inserire due volte.
    if (occupato.current) return;
    occupato.current = true;
    setTimeout(() => (occupato.current = false), 500);
    try {
      const nuove = await azione();
      setAnnullabili(nuove.map((voce) => voce.id));
      setEsito(`✓ ${nome}`);
      setErrori([]);
      setRicerca('');
      setSelezionato(null);
      onCambiate();
    } catch {
      setErrori(['Non è stato possibile salvare. Riprova.']);
    }
  }

  async function annulla() {
    try {
      await eliminaVoci(annullabili);
      setAnnullabili([]);
      setEsito('Inserimento annullato');
      setErrori([]);
      onCambiate();
    } catch {
      setErrori(['Non è stato possibile annullare. Riprova.']);
    }
  }

  function tornaAllaRicerca() {
    setSelezionato(null);
    setErrori([]);
  }

  const risultati = useMemo(
    () => (ricerca.trim() ? cercaAlimenti<Alimento>([...personali, ...ALIMENTI_BASE], ricerca, 40) : personali),
    [ricerca, personali],
  );

  /** Passa all'inserimento della quantità, eventualmente precompilata (es. dall'ultima volta). */
  function scegli(alimento: Alimento, precompilata?: Pick<VoceDiario, 'grammi' | 'misura'>) {
    setSelezionato(alimento);
    setErrori([]);
    setUnitaPersonali([]);
    const testo = (n: number) => String(n).replace('.', ',');
    if (precompilata) {
      setQuantita(testo(precompilata.misura ? precompilata.misura.quantita : precompilata.grammi));
      setUnita(precompilata.misura?.unita ?? null);
    } else {
      setQuantita('');
      setUnita(unitaIniziale(unitaDisponibili(alimento, []), [], alimento));
    }
    void leggiUnitaPersonali(alimento.id).then((personali) => {
      setUnitaPersonali(personali);
      if (!precompilata) setUnita(unitaIniziale(unitaDisponibili(alimento, personali), personali, alimento));
    });
  }

  const opzioniUnita = useMemo(
    () => (selezionato ? unitaDisponibili(selezionato, unitaPersonali) : []),
    [selezionato, unitaPersonali],
  );

  async function cambiaUnitaPersonali(nuove: Unita[]) {
    if (!selezionato) return;
    const salvate = await salvaUnitaPersonali(selezionato.id, nuove);
    setUnitaPersonali(salvate);
    const aggiunta = salvate.find((u) => !unitaPersonali.some((p) => p.nome === u.nome));
    if (aggiunta) setUnita(aggiunta);
    else if (unita && !unitaDisponibili(selezionato, salvate).some((u) => u.nome === unita.nome)) setUnita(null);
  }

  function aggiungi(evento: Event) {
    evento.preventDefault();
    if (!selezionato) return;
    const letta = leggiQuantita(quantita, unita);
    if (letta.errori) {
      setErrori(letta.errori);
      return;
    }
    const voce = creaVoce(selezionato, data, pasto, letta.grammi, letta.misura);
    void inserisci(nomeCompleto(selezionato), () => aggiungiVoci([voce]));
  }

  const titolo = `Aggiungi a ${ETICHETTE_PASTI[pasto].toLowerCase()}`;

  if (creazione) {
    return (
      <Dialogo titolo="Nuovo alimento" onChiudi={onChiudi}>
        <PassoDialogo key="nuovo" onIndietro={() => setCreazione(false)}>
          <ModuloAlimento
            iniziale={{ nome: ricerca.trim() }}
            onAnnulla={() => setCreazione(false)}
            onSalvato={(alimento) => {
              setPersonali([...personali, alimento]);
              setCreazione(false);
              scegli(alimento);
            }}
          />
        </PassoDialogo>
      </Dialogo>
    );
  }

  if (selezionato) {
    const letta = leggiQuantita(quantita, unita);
    const anteprima = letta.errori ? undefined : valoriPerGrammi(selezionato.valori, letta.grammi);
    return (
      <Dialogo titolo={titolo} onChiudi={onChiudi}>
        <PassoDialogo key="quantita" onIndietro={tornaAllaRicerca}>
          <form class="modulo" onSubmit={aggiungi} noValidate>
            <p class="scelto">
              <strong>{nomeCompleto(selezionato)}</strong>
              <br />
              <span class="nota">{formattaNumero(selezionato.valori.kcal)} kcal per 100 g</span>
            </p>
            <CampoQuantita
              quantita={quantita}
              unita={unita}
              opzioni={opzioniUnita}
              pasto={pasto}
              onQuantita={setQuantita}
              onUnita={setUnita}
              onPasto={setPasto}
            />
            {anteprima && !letta.errori && (
              <div class="anteprima">
                <p>
                  <strong>{formattaNumero(anteprima.kcal)} kcal</strong>
                  {letta.misura && (
                    <span class="nota">
                      {' '}
                      · {descriviMisura(letta.misura.quantita, letta.misura.unita, formattaNumero)} ={' '}
                      {formattaNumero(letta.grammi, 1)} g
                    </span>
                  )}
                </p>
                <Nutrienti valori={anteprima} />
              </div>
            )}
            <Errori errori={errori} />
            <div class="azioni fisse">
              <button type="button" class="pulsante-secondario" onClick={tornaAllaRicerca}>
                Indietro
              </button>
              <button type="submit" class="pulsante">
                Aggiungi
              </button>
            </div>
            <GestioneUnita
              unita={unitaPersonali}
              onCambia={cambiaUnitaPersonali}
              descrizione={
                selezionato.origine === 'base' && selezionato.porzione !== undefined
                  ? `Nel menu Unità trovi la porzione standard CREA (${formattaNumero(selezionato.porzione, 1)} g), un valore medio di riferimento. Qui puoi aggiungere le tue unità, per esempio il peso di un pezzo che hai pesato.`
                  : 'Le tue unità per questo alimento, per esempio vasetto = 125 g.'
              }
            />
          </form>
        </PassoDialogo>
      </Dialogo>
    );
  }

  const delPasto = voci.filter((voce) => voce.pasto === pasto);
  return (
    <Dialogo
      titolo={titolo}
      onChiudi={onChiudi}
      piede={
        <>
          <div class="esito">
            <p class="esito-testo" role="status">
              {esito}
            </p>
            <p class="esito-totale">
              {ETICHETTE_PASTI[pasto]}: {formattaNumero(totaleVoci(delPasto).kcal)} kcal
            </p>
          </div>
          {annullabili.length > 0 && (
            <button type="button" class="pulsante-secondario" onClick={() => void annulla()}>
              Annulla
            </button>
          )}
          <button type="button" class="pulsante" onClick={onChiudi}>
            Fine
          </button>
        </>
      }
    >
      <PassoDialogo key="ricerca">
        <input
          type="search"
          class="ricerca"
          placeholder="Es. mela, pasta, yogurt…"
          aria-label="Cerca un alimento"
          value={ricerca}
          autofocus
          onInput={(e) => setRicerca(e.currentTarget.value)}
        />
        <Errori errori={errori} />
        {!ricerca.trim() && pastiPreferiti.length > 0 && (
          <>
            <h3 class="sottotitolo">Pasti preferiti</h3>
            <ul class="elenco">
              {pastiPreferiti.map((preferito) => (
                <li key={preferito.id}>
                  <button
                    type="button"
                    class="riga"
                    onClick={() =>
                      void inserisci(preferito.nome, () =>
                        aggiungiVoci(vociDaElementi(preferito.elementi, data, pasto, (id) => perId.get(id))),
                      )
                    }
                  >
                    <span class="riga-nome">{preferito.nome}</span>
                    <span class="riga-dettaglio">
                      {preferito.elementi.length === 1 ? '1 alimento' : `${preferito.elementi.length} alimenti`} · tocca per
                      aggiungere
                    </span>
                    <span class="riga-kcal">{formattaNumero(totaleVoci(preferito.elementi).kcal)} kcal</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {!ricerca.trim() && frequenti.length > 0 && (
          <>
            <h3 class="sottotitolo">Usati spesso · tocca per aggiungere</h3>
            <ul class="elenco">
              {frequenti.map(({ alimento, ultima }) => (
                <li key={alimento.id} class="riga-con-azione">
                  <button
                    type="button"
                    class="riga"
                    onClick={() =>
                      void inserisci(nomeCompleto(alimento), () =>
                        aggiungiVoci([creaVoce(alimento, data, pasto, ultima.grammi, ultima.misura)]),
                      )
                    }
                  >
                    <span class="riga-nome">{nomeCompleto(alimento)}</span>
                    <span class="riga-dettaglio">
                      {ultima.misura
                        ? `${descriviMisura(ultima.misura.quantita, ultima.misura.unita, formattaNumero)} · ${formattaNumero(ultima.grammi, 1)} g`
                        : `${formattaNumero(ultima.grammi, 1)} g`}
                    </span>
                    <span class="riga-kcal">{formattaNumero(valoriPerGrammi(alimento.valori, ultima.grammi).kcal)} kcal</span>
                  </button>
                  <button
                    type="button"
                    class="pulsante-icona piccolo"
                    aria-label={`Cambia quantità di ${nomeCompleto(alimento)}`}
                    onClick={() => scegli(alimento, ultima)}
                  >
                    ✎
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {!ricerca.trim() && personali.length > 0 && <h3 class="sottotitolo">I tuoi alimenti</h3>}
        {ricerca.trim() && risultati.length === 0 && <p class="nota">Nessun alimento trovato.</p>}
        <ul class="elenco risultati">
          {risultati.map((alimento) => (
            <li key={alimento.id}>
              <RigaAlimento alimento={alimento} onScegli={(a) => scegli(a)} />
            </li>
          ))}
        </ul>
        <button type="button" class="pulsante-secondario" onClick={() => setCreazione(true)}>
          + Crea un nuovo alimento{ricerca.trim() ? ` “${ricerca.trim()}”` : ''}
        </button>
        <p class="fonte">{FONTE_ALIMENTI_BASE}</p>
      </PassoDialogo>
    </Dialogo>
  );
}
