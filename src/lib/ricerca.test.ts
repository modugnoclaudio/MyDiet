import { describe, expect, it } from 'vitest';
import { cercaAlimenti, formeParola, normalizzaTesto } from './ricerca';
import type { Alimento } from './tipi';

const valori = { kcal: 0, carboidrati: 0, proteine: 0, grassi: 0 };
function base(id: string, nome: string): Alimento {
  return { id, origine: 'base', nome, categoria: 'Frutta', valori };
}
function personale(id: string, nome: string, marca?: string): Alimento {
  return { id, origine: 'personale', nome, ...(marca ? { marca } : {}), valori };
}

const alimenti: Alimento[] = [
  base('b1', 'Mele, fresche, con buccia'),
  base('b2', 'Melanzane, crude'),
  base('b3', 'Caffè, infuso'),
  base('b4', 'Pomodori, maturi, freschi'),
  base('b5', 'Succo di mela'),
  personale('p1', 'Yogurt greco', 'Marca A'),
  personale('p2', 'Yogurt greco', 'Marca B'),
];

describe('normalizzaTesto', () => {
  it('toglie accenti, maiuscole e punteggiatura', () => {
    expect(normalizzaTesto('  Caffè, INFUSO! ')).toBe('caffe infuso');
    expect(normalizzaTesto("Pasta all'uovo")).toBe('pasta all uovo');
  });
});

describe('formeParola', () => {
  it.each([
    ['mela', 'mele'],
    ['mele', 'mela'],
    ['pomodoro', 'pomodori'],
    ['limoni', 'limone'],
    ['fungo', 'funghi'],
    ['funghi', 'fungo'],
    ['asparago', 'asparagi'],
    ['pesca', 'pesche'],
    ['acciughe', 'acciuga'],
    ['arancia', 'arance'],
    ['arance', 'arancia'],
    ['ciliegie', 'ciliege'],
    ['finocchio', 'finocchi'],
    ['finocchi', 'finocchio'],
    ['uovo', 'uova'],
    ['uova', 'uovo'],
    ['cotta', 'cotto'],
    ['secchi', 'secche'],
  ])('%s → %s', (parola, forma) => {
    expect(formeParola(parola)).toContain(forma);
  });

  it('non confonde pesca e pesce', () => {
    expect(formeParola('pesca')).not.toContain('pesce');
    expect(formeParola('pesca')).not.toContain('pesci');
  });

  it('non cambia le parole troppo corte e non ripete la parola', () => {
    expect(formeParola('te')).toEqual([]);
    expect(formeParola('cotto')).not.toContain('cotto');
  });
});

describe('cercaAlimenti', () => {
  it('senza testo non restituisce nulla', () => {
    expect(cercaAlimenti(alimenti, '   ')).toEqual([]);
  });

  it('ignora maiuscole e accenti', () => {
    expect(cercaAlimenti(alimenti, 'CAFFE').map((a) => a.id)).toEqual(['b3']);
  });

  it('richiede che tutte le parole siano presenti, in qualsiasi ordine', () => {
    expect(cercaAlimenti(alimenti, 'freschi pomodori').map((a) => a.id)).toEqual(['b4']);
    expect(cercaAlimenti(alimenti, 'pomodori crude')).toEqual([]);
  });

  it('mette prima i nomi che iniziano con la ricerca, a parità i più corti', () => {
    expect(cercaAlimenti(alimenti, 'mel').map((a) => a.id)).toEqual(['b2', 'b1', 'b5']);
  });

  it('trova il plurale cercando il singolare, prima delle parole che iniziano allo stesso modo', () => {
    expect(cercaAlimenti(alimenti, 'mela').map((a) => a.id)).toEqual(['b1', 'b5', 'b2']);
  });

  it('ignora articoli e preposizioni, ma non "con" e "senza"', () => {
    expect(cercaAlimenti(alimenti, 'succo della mela').map((a) => a.id)).toEqual(['b5']);
    expect(cercaAlimenti(alimenti, 'mele senza buccia')).toEqual([]);
    expect(cercaAlimenti(alimenti, 'di').map((a) => a.id)).toEqual(['b5']);
  });

  it('mostra le corrispondenze a metà parola solo se non c’è altro', () => {
    const elenco = [base('x1', 'Mele, imperatore'), base('x2', 'Pere, fresche')];
    expect(cercaAlimenti(elenco, 'pera').map((a) => a.id)).toEqual(['x2']);
    expect(cercaAlimenti(elenco, 'perator').map((a) => a.id)).toEqual(['x1']);
  });

  it('a parità di pertinenza mette prima gli alimenti di uso comune, nel loro ordine', () => {
    const comune = (id: string, nome: string, ordineComune: number): Alimento => ({ ...base(id, nome), ordineComune } as Alimento);
    const elenco = [base('c', 'Latte di capra'), comune('s', 'Latte di vacca, scremato', 2), comune('i', 'Latte di vacca, pastorizzato, intero', 1)];
    expect(cercaAlimenti(elenco, 'latte').map((a) => a.id)).toEqual(['i', 's', 'c']);
  });

  it('riconosce i sinonimi, anche al plurale e mentre si scrivono', () => {
    const elenco = [base('s', 'Spigola'), base('p', 'Prugne, fresche'), base('o', 'Olio di oliva'), base('e', 'Olio di oliva extra vergine')];
    expect(cercaAlimenti(elenco, 'branz').map((a) => a.id)).toEqual(['s']);
    expect(cercaAlimenti(elenco, 'susine').map((a) => a.id)).toEqual(['p']);
    expect(cercaAlimenti(elenco, 'olio evo').map((a) => a.id)).toEqual(['e']);
  });

  it('cerca anche nella marca degli alimenti personali', () => {
    expect(cercaAlimenti(alimenti, 'yogurt marca b').map((a) => a.id)).toEqual(['p2']);
    expect(cercaAlimenti(alimenti, 'yogurt').map((a) => a.id)).toEqual(['p1', 'p2']);
  });

  it('limita il numero di risultati', () => {
    expect(cercaAlimenti(alimenti, 'e', 2)).toHaveLength(2);
  });
});
