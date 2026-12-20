import test from 'node:test';
import assert from 'node:assert/strict';
import { mardiDeLaSemaine } from '../supabase/functions/relances/repetition-participation-date.js';
import { creerNotificationPush } from '../supabase/functions/_shared/notification-content.js';
test('mardi de la semaine civile, y compris changement année et heure', () => {
  for (const [jour, mardi] of [['2026-12-21','2026-12-22'], ['2026-12-20','2026-12-15'], ['2026-12-31','2026-12-29'], ['2027-03-29','2027-03-30']]) assert.equal(mardiDeLaSemaine(jour), mardi);
});
test('le push robot contient une destination logique sans token', () => {
  assert.deepEqual(creerNotificationPush({title:'Participation',body:'Rappel',ouvrir_espace:true}), {title:'Participation',body:'Rappel',ouvrir_espace:true});
});
