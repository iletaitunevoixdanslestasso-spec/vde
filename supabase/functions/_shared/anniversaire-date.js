export const dateParis = (date = new Date()) => date.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
export function decaler(date, jours) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}
export function anniversaireLe(naissance, date) {
  return typeof naissance === 'string' && /^\d{4}-\d{2}-\d{2}/.test(naissance) && naissance.slice(5, 10) === date.slice(5, 10);
}
export function semaineAnniversaire(date) {
  const jour = new Date(`${date}T12:00:00Z`).getUTCDay();
  const mardi = decaler(date, -((jour + 5) % 7));
  return { mardi, estMardi: jour === 2, dates: Array.from({length: 7}, (_, i) => decaler(mardi, i - 6)) };
}
