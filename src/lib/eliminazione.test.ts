import { describe, expect, it } from 'vitest';
import { descriviEliminazioneVoce } from './eliminazione';
import type { Pasto, VoceDiario } from './tipi';

function voce(id: string, pasto: Pasto, grammi: number): VoceDiario {
  return {
    id,
    data: '2026-12-29',
    pasto,
    grammi,
    alimento: { id: 'a1', nome: 'Alimento di prova', valori: { kcal: 200, carboidrati: 20, proteine: 10, grassi: 8 } },
  };
}

describe('descriviEliminazioneVoce', () => {
  it('dice quanto si toglie, da quale pasto e il nuovo totale', () => {
    const daEliminare = voce('v1', 'colazione', 150);
    expect(descriviEliminazioneVoce(daEliminare, [daEliminare, voce('v2', 'pranzo', 600)])).toBe(
      'Togli 150 g dalla colazione: il totale del giorno diventa 1.200 kcal.',
    );
  });

  it('usa l’unità con cui la voce è stata inserita', () => {
    const uova = { ...voce('v1', 'cena', 100), misura: { quantita: 2, unita: { nome: 'uovo', grammi: 50 } } };
    expect(descriviEliminazioneVoce(uova, [uova])).toBe('Togli 2 uova dalla cena: il totale del giorno diventa 0 kcal.');
  });

  it('usa la preposizione giusta per ogni pasto', () => {
    expect(descriviEliminazioneVoce(voce('v1', 'pranzo', 10), [])).toContain('10 g dal pranzo');
    expect(descriviEliminazioneVoce(voce('v1', 'spuntino', 10), [])).toContain('10 g dallo spuntino');
  });
});
