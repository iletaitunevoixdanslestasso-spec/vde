import { createSupabaseAdmin, validateChanteurToken } from '../_shared/chanteur.ts';
import { dateParis, anniversaireLe, semaineAnniversaire } from '../_shared/anniversaire-date.js';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info, x-push-robot-secret', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Cache-Control': 'no-store' };
const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });
async function idEnvoi(saison: string, id: string, date: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`anniversaire:${saison}:${id}:${date}`))).slice(0,16);
  bytes[6] = (bytes[6] & 15) | 80; bytes[8] = (bytes[8] & 63) | 128;
  const h = Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
  return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, {headers: cors});
  if (req.method !== 'POST') return reply({error:'Méthode non autorisée'},405);
  try {
    const body = await req.json();
    const admin = createSupabaseAdmin();
    const secret = Deno.env.get('PUSH_ROBOT_SECRET');
    const robot = !!secret && req.headers.get('x-push-robot-secret') === secret;
    let profil = null;
    let visibles: Set<string> | null = null;
    if (!robot) {
      const validation = await validateChanteurToken(admin, typeof body.token === 'string' ? body.token : '');
      if (!validation.chanteur) return reply({error:'Accès refusé'},403);
      profil = validation.chanteur;
      const {data, error} = await admin.rpc('get_trombinoscope', {p_token:body.token});
      if (error || !Array.isArray(data)) return reply({error:'Accès refusé'},403);
      visibles = new Set(data.map(c => c.id));
    }
    const {data:saisons,error:se} = await admin.from('saisons').select('id').eq('active',true).is('deleted_at',null).limit(2);
    if (se || saisons?.length !== 1) throw new Error('Saison active non unique');
    const saison = saisons[0].id;
    if (profil && profil.saison_id !== saison) return reply({error:'Saison inactive'},403);
    const date = dateParis();
    const semaine = semaineAnniversaire(date);
    const membres = new Map<string,{id:string,prenom:string,nom:string,date_naissance:string}>();
    for (let offset=0;;offset+=500) {
      const {data,error} = await admin.from('saison_chanteurs').select('chanteur_id,chanteurs!inner(id,prenom,nom,date_naissance)').eq('saison_id',saison).is('deleted_at',null).is('chanteurs.deleted_at',null).order('id').range(offset,offset+499);
      if (error) throw error;
      for (const row of data ?? []) {
        const c = row.chanteurs as unknown as {id:string,prenom:string,nom:string,date_naissance:string};
        if (c?.id) membres.set(c.id,c);
      }
      if (!data || data.length<500) break;
    }
    const tous = [...membres.values()];
    if (!robot) {
      const liste = tous.filter(c => visibles?.has(c.id) && semaine.dates.some(d => anniversaireLe(c.date_naissance,d))).map(({id,prenom,nom}) => ({id,prenom,nom}));
      const moi = membres.get(profil.id);
      return reply({date,mardi:semaine.mardi,estMardi:semaine.estMardi,personnel:anniversaireLe(moi?.date_naissance,date),liste});
    }
    const cibles = tous.filter(c => anniversaireLe(c.date_naissance,date));
    console.info("[anniversaires] robot", {date, simulation: body.simulation !== false, nombre: cibles.length});
    if (body.simulation !== false) return reply({simulation:true,date,nombre:cibles.length});
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const url = Deno.env.get('SUPABASE_URL')!;
    const resultats = [];
    for (const c of cibles) {
      try {
        const response = await fetch(`${url}/functions/v1/push-test`, {method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`,apikey:key,'x-push-robot-secret':secret!},body:JSON.stringify({cible:'selection',saison_id:saison,chanteur_ids:[c.id],simulation:false,confirmation:'ENVOYER_LA_SELECTION',envoi_id:await idEnvoi(saison,c.id,date),titre:'🎂 JOYEUX anniversaire !',message:`Toute la chorale te souhaite un très joyeux anniversaire, ${c.prenom || ''} !`})});
        const resultat = await response.json();
        const detail = {id:c.id,ok:response.ok && resultat.success === true,status:response.status, notification_id:resultat.notification_id, nombre_appareils:resultat.nombre_appareils, nombre_sans_abonnement:resultat.nombre_sans_abonnement, acceptes:resultat.acceptes, echecs:resultat.echecs, duplique:resultat.duplique, statut_push:resultat.statut_push, erreur:resultat.error};
        console.info("[anniversaires] push", detail);
        resultats.push(detail);
      } catch (error) { console.error("[anniversaires] push indisponible", error); resultats.push({id:c.id,ok:false}); }
    }
    return reply({date,resultats},resultats.some(r=>!r.ok)?502:200);
  } catch (error) { console.error('anniversaires',error); return reply({error:'Anniversaires indisponibles'},500); }
});
