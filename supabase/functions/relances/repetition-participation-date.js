// Calcul sur une date civile, indépendant du fuseau du serveur.
export function mardiDeLaSemaine(date) {
  const jour = new Date(`${date}T12:00:00Z`);
  jour.setUTCDate(jour.getUTCDate() - ((jour.getUTCDay() + 6) % 7) + 1);
  return jour.toISOString().slice(0, 10);
}
