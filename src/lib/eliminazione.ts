import { totaleVoci } from './diario';
import { formattaNumero } from './formato';
import type { Pasto, VoceDiario } from './tipi';
import { descriviMisura } from './unita';

const DAL_PASTO: Readonly<Record<Pasto, string>> = {
  colazione: 'dalla colazione',
  pranzo: 'dal pranzo',
  cena: 'dalla cena',
  spuntino: 'dallo spuntino',
};

/** Cosa succede eliminando una voce: quanto si toglie, da quale pasto e il nuovo totale del giorno. */
export function descriviEliminazioneVoce(voce: VoceDiario, vociDelGiorno: readonly VoceDiario[]): string {
  const quantita = voce.misura
    ? descriviMisura(voce.misura.quantita, voce.misura.unita, formattaNumero)
    : `${formattaNumero(voce.grammi, 1)} g`;
  const totale = totaleVoci(vociDelGiorno.filter((altra) => altra.id !== voce.id)).kcal;
  return `Togli ${quantita} ${DAL_PASTO[voce.pasto]}: il totale del giorno diventa ${formattaNumero(totale)} kcal.`;
}
