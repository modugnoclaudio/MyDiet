import type { Alimento } from './tipi';

/** Testo in minuscolo, senza accenti né punteggiatura, con spazi singoli. */
export function normalizzaTesto(testo: string): string {
  return testo
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('it')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Parole che non distinguono un alimento ("petto di pollo"). Non "con" e "senza": "con pelle" ≠ "senza pelle". */
const PAROLE_IGNORATE = new Set('a ad al all alla alle allo ai agli d da dal dalla de dei del dell della delle degli di e ed i gli il in l la le lo o'.split(' '));

/**
 * Nomi di uso comune che le tabelle CREA chiamano in un altro modo: ognuno
 * corrisponde alle parole che devono comparire tutte nel nome dell'alimento.
 */
const SINONIMI: Readonly<Record<string, string>> = {
  anguria: 'cocomero',
  branzino: 'spigola',
  cachi: 'kaki',
  caco: 'kaki',
  cuscus: 'couscous',
  evo: 'extra vergine',
  extravergine: 'extra vergine',
  fusilli: 'pasta semola',
  insalata: 'lattuga',
  maizena: 'mais amido',
  manzo: 'bovino',
  nettarina: 'peschenoci',
  nocciolina: 'arachidi',
  nocepesca: 'peschenoci',
  penne: 'pasta semola',
  pescanoce: 'peschenoci',
  rigatoni: 'pasta semola',
  spaghetti: 'pasta semola',
  spremuta: 'arance succo',
  susina: 'prugne',
  uvetta: 'uva secca',
  yoghurt: 'yogurt',
  zucchini: 'zucchine',
  zucchino: 'zucchine',
};

/** Aggettivi come "cotto", "crudo", "secco", "fritto": si accordano nel genere oltre che nel numero. */
const AGGETTIVO = /(?:at|it|ut|ott|ess|ud|itt|ecc|resc)h?[aeio]$/;

/**
 * Altre forme di una parola italiana già normalizzata: singolare ↔ plurale
 * (mela ↔ mele, fungo ↔ funghi, arancia ↔ arance) e, per gli aggettivi,
 * maschile ↔ femminile. Comprende anche forme inesistenti: servono solo per
 * confrontarle con i nomi degli alimenti.
 */
export function formeParola(parola: string): string[] {
  if (parola.length < 3) return [];
  if (parola === 'uovo') return ['uova'];
  if (parola === 'uova') return ['uovo'];
  const sostituisci = (fine: string, nuove: string[]) => nuove.map((n) => parola.slice(0, -fine.length) + n);
  const forme: string[] = [];
  const regole: [string, string[]][] = [
    // -c- e -g-: il suono si conserva con h o i
    ['cie', ['cia', 'ce']],
    ['gie', ['gia', 'ge']],
    ['cia', ['cie', 'ce']],
    ['gia', ['gie', 'ge']],
    ['che', ['ca']],
    ['ghe', ['ga']],
    ['chi', ['co', 'ca', 'chio']],
    ['ghi', ['go', 'ga', 'ghio']],
    ['ca', ['che', 'chi']],
    ['ga', ['ghe', 'ghi']],
    ['co', ['chi', 'ci']],
    ['go', ['ghi', 'gi']],
    ['ce', ['ci', 'cia']],
    ['ge', ['gi', 'gia']],
    ['io', ['i', 'ii']],
    ['a', ['e', 'i']],
    ['o', ['i']],
    ['e', ['i', 'a']],
    ['i', ['o', 'e', 'a', 'io']],
  ];
  const regola = regole.find(([fine]) => parola.endsWith(fine));
  if (regola) forme.push(...sostituisci(regola[0], regola[1]));
  if (AGGETTIVO.test(parola)) {
    const radice = parola.replace(/h?[aeio]$/, '');
    const h = /[cg]$/.test(radice) ? 'h' : '';
    forme.push(`${radice}o`, `${radice}a`, `${radice}${h}i`, `${radice}${h}e`);
  }
  return [...new Set(forme)].filter((f) => f !== parola);
}

/** Una parola cercata, con le forme e i sinonimi da confrontare (calcolati una volta per ricerca). */
interface Termine {
  parola: string;
  forme: string[];
  sinonimi: string[][];
  /** sinonimi della parola che si sta ancora scrivendo ("branz" → branzino) */
  sinonimiParziali: string[][];
}

function creaTermine(parola: string): Termine {
  const forme = formeParola(parola);
  const gruppi = (chiavi: string[]) => chiavi.map((c) => SINONIMI[c]!.split(' '));
  const chiavi = Object.keys(SINONIMI);
  return {
    parola,
    forme,
    sinonimi: gruppi(chiavi.filter((c) => c === parola || forme.includes(c))),
    sinonimiParziali: parola.length < 4 ? [] : gruppi(chiavi.filter((c) => c.startsWith(parola))),
  };
}

/** 4 = parola intera, 3 = altra forma o sinonimo, 2 = inizio di parola, 1 = parte di parola, 0 = assente. */
function corrispondenza({ parola, forme, sinonimi, sinonimiParziali }: Termine, testo: string, paroleTesto: string[]): number {
  const tutte = (gruppo: string[]) => gruppo.every((p) => paroleTesto.includes(p));
  if (paroleTesto.includes(parola)) return 4;
  if (forme.some((f) => paroleTesto.includes(f)) || sinonimi.some(tutte)) return 3;
  if (paroleTesto.some((p) => p.startsWith(parola)) || sinonimiParziali.some(tutte)) return 2;
  return testo.includes(parola) ? 1 : 0;
}

interface Risultato {
  punti: number;
  /** falso se almeno una parola compare solo a metà di un'altra ("pera" in "imperatore") */
  preciso: boolean;
}

function valuta(alimento: Alimento, termini: Termine[]): Risultato | null {
  const nome = normalizzaTesto(alimento.nome);
  const testo = alimento.origine === 'personale' && alimento.marca ? `${nome} ${normalizzaTesto(alimento.marca)}` : nome;
  const paroleTesto = testo.split(' ');
  let punti = 0;
  let preciso = true;
  let iniziale = false;
  for (const termine of termini) {
    const livello = corrispondenza(termine, testo, paroleTesto);
    if (livello === 0) return null;
    if (livello === 1) preciso = false;
    punti += livello;
    iniziale ||= corrispondenza(termine, paroleTesto[0]!, [paroleTesto[0]!]) >= 2 || inizioSinonimo(termine, paroleTesto);
  }
  if (iniziale) punti += 2;
  if (alimento.origine === 'personale') punti += 1;
  return { punti, preciso };
}

/** Vero se il nome inizia con il sinonimo della parola ("spaghetti" → "Pasta di semola"). */
function inizioSinonimo({ sinonimi, sinonimiParziali }: Termine, paroleTesto: string[]): boolean {
  return [...sinonimi, ...sinonimiParziali].some((g) => g[0] === paroleTesto[0] && g.every((p) => paroleTesto.includes(p)));
}

/** Posizione tra gli alimenti di uso comune; `Infinity` per tutti gli altri. */
function ordineComune(alimento: Alimento): number {
  return (alimento.origine === 'base' ? alimento.ordineComune : undefined) ?? Infinity;
}

/**
 * Cerca tra gli alimenti: ogni parola cercata deve comparire nel nome
 * (o nella marca), anche al singolare o al plurale o con un sinonimo, senza
 * distinzione di maiuscole e accenti e ignorando articoli e preposizioni.
 * Ordine per pertinenza: parola intera > altra forma o sinonimo > inizio di
 * parola, con un bonus se il nome inizia con una parola cercata e per gli
 * alimenti personali; a parità, prima gli alimenti di uso comune, poi il nome
 * più corto. Le corrispondenze a metà parola si mostrano solo se non c'è altro.
 */
export function cercaAlimenti<T extends Alimento>(alimenti: readonly T[], ricerca: string, limite = 50): T[] {
  const tutte = normalizzaTesto(ricerca).split(' ').filter(Boolean);
  const significative = tutte.filter((p) => !PAROLE_IGNORATE.has(p));
  const termini = (significative.length > 0 ? significative : tutte).map(creaTermine);
  if (termini.length === 0) return [];
  const trovati: ({ alimento: T } & Risultato)[] = [];
  for (const alimento of alimenti) {
    const risultato = valuta(alimento, termini);
    if (risultato) trovati.push({ alimento, ...risultato });
  }
  const precisi = trovati.filter((t) => t.preciso);
  return (precisi.length > 0 ? precisi : trovati)
    .sort(
      (a, b) =>
        b.punti - a.punti ||
        confronta(ordineComune(a.alimento), ordineComune(b.alimento)) ||
        a.alimento.nome.length - b.alimento.nome.length ||
        a.alimento.nome.localeCompare(b.alimento.nome, 'it'),
    )
    .slice(0, limite)
    .map((t) => t.alimento);
}

/** Come `a - b`, ma valida anche con due `Infinity`. */
function confronta(a: number, b: number): number {
  return a === b ? 0 : a < b ? -1 : 1;
}
