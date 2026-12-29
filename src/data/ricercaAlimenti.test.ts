import { describe, expect, it } from 'vitest';
import { cercaAlimenti } from '../lib/ricerca';
import dati from './alimenti-crea.json';
import { ALIMENTI_BASE } from './alimentiBase';
import { CODICI_COMUNI } from './alimentiComuni';

const cerca = (testo: string) => cercaAlimenti(ALIMENTI_BASE, testo, 40).map((a) => a.nome);

describe('CODICI_COMUNI', () => {
  it('contiene solo codici CREA esistenti, senza ripetizioni', () => {
    const codici = new Set(dati.alimenti.map((a) => a.codice));
    expect(CODICI_COMUNI.filter((c) => !codici.has(c))).toEqual([]);
    expect(new Set(CODICI_COMUNI).size).toBe(CODICI_COMUNI.length);
  });
});

describe('ricerca negli alimenti di base', () => {
  it.each([
    // singolari di nomi che nelle tabelle CREA sono al plurale
    ['mela', 'Mele, fresche, con buccia'],
    ['pera', 'Pere, fresche, senza buccia'],
    ['banana', 'Banane, fresche'],
    ['arancia', 'Arance, fresche'],
    ['pesca', 'Pesche, fresche, con buccia'],
    ['fragola', 'Fragole, fresche'],
    ['limone', 'Limoni, freschi'],
    ['ciliegia', 'Ciliege, fresche'],
    ['ciliegie', 'Ciliege, fresche'],
    ['fico', 'Fichi, freschi'],
    ['pomodoro', 'Pomodori, da insalata, freschi'],
    ['carota', 'Carote, crude'],
    ['zucchina', 'Zucchine, crude'],
    ['patata', 'Patate, crude'],
    ['cipolla', 'Cipolle, crude'],
    ['peperone', 'Peperoni, crudi'],
    ['melanzana', 'Melanzane, crude'],
    ['fungo', 'Funghi coltivati, prataioli, crudi'],
    ['broccoli', 'Broccolo a testa, crudo'],
    ['fagiolo', 'Fagioli, Cannellini in scatola, scolati'],
    ['noce', 'Noci, secche'],
    ['mandorla', 'Mandorle dolci, secche'],
    ['uovo', 'Uova di gallina, intero'],
    // e viceversa
    ['cozze', 'Cozza o mitilo'],
    ['vongole', 'Vongola'],
    ['alici', 'Acciuga o alice'],
    // prima gli alimenti comuni
    ['uova', 'Uova di gallina, intero'],
    ['latte', 'Latte di vacca, pastorizzato, intero'],
    ['mele', 'Mele, fresche, con buccia'],
    ['olio', 'Olio di oliva extra vergine'],
    ['pasta', 'Pasta di semola'],
    ['pane', 'Pane bianco'],
    ['pollo', 'Pollo, petto, crudo'],
    // più parole, sinonimi e modi di dire
    ['petto di pollo', 'Pollo, petto, crudo'],
    ['latte scremato', 'Latte di vacca, pastorizzato, scremato'],
    ['uovo sodo', 'Uova di gallina, intero, cotto, alla coque o sodo'],
    ['uova strapazzate', 'Uova di gallina, intero, cotto, a frittata o strapazzato'],
    ['pane integrale', 'Pane di tipo integrale'],
    ['olio evo', 'Olio di oliva extra vergine'],
    ['olio extravergine', 'Olio di oliva extra vergine'],
    ['succo di arancia', 'Arance succo, fresco'],
    ['spaghetti', 'Pasta di semola'],
    ['anguria', 'Cocomero, fresco'],
    ['branzino', 'Spigola'],
    ['susine', 'Prugne, fresche'],
    ['insalata', 'Lattuga, fresca'],
  ])('"%s" trova per primo "%s"', (testo, atteso) => {
    expect(cerca(testo)[0]).toBe(atteso);
  });

  it('distingue la pesca dal pesce', () => {
    expect(cerca('pesca').some((n) => /pesce/i.test(n))).toBe(false);
    expect(cerca('pesce').some((n) => /pesche/i.test(n))).toBe(false);
  });

  it('trova ogni alimento cercando il suo nome completo', () => {
    const mancanti = ALIMENTI_BASE.filter((a) => !cercaAlimenti(ALIMENTI_BASE, a.nome).includes(a));
    expect(mancanti.map((a) => a.nome)).toEqual([]);
  });

  it('trova qualcosa per ogni prefisso mentre si scrive una parola comune', () => {
    for (const parola of ['banana', 'arancia', 'zucchina', 'uovo', 'spaghetti', 'patata']) {
      for (let n = parola === 'spaghetti' ? 4 : 2; n <= parola.length; n++) {
        expect(cerca(parola.slice(0, n)), parola.slice(0, n)).not.toEqual([]);
      }
    }
  });
});
