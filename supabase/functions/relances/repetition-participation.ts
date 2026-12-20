import { createSupabaseAdmin } from "../_shared/chanteur.ts";
import { mardiDeLaSemaine } from "./repetition-participation-date.js";

type Inscription = { id: string; chanteur_id: string };

export async function relanceRepetitionParticipation(
  supabase: ReturnType<typeof createSupabaseAdmin>, saisonId: string,
  inscriptions: Inscription[], aujourdHui: string, simulation = false,
) {
  const mardi = mardiDeLaSemaine(aujourdHui);
  // Fenêtre UTC élargie, puis contrôle de la date civile à Paris (été/hiver).
  const { data: repetitions, error } = await supabase.from("repetitions")
    .select("id,date").eq("saison_id", saisonId).is("deleted_at", null)
    .gte("date", `${mardi}T00:00:00+02:00`)
    .lt("date", `${mardi}T23:00:00Z`);
  if (error) throw error;
  const ids = (repetitions ?? []).filter(r => new Date(r.date).toLocaleDateString("sv-SE", {
    timeZone: "Europe/Paris",
  }) === mardi).map(r => r.id);
  if (!ids.length) return { statut: "aucune_repetition", mardi };
  const destinataires = new Set<string>();
  for (const inscription of inscriptions) {
    const { data: reponses, error: erreurReponses } = await supabase.from("repetition_chanteurs")
      .select("repetition_id,participe").eq("saison_chanteur_id", inscription.id)
      .in("repetition_id", ids).is("deleted_at", null);
    if (erreurReponses) throw erreurReponses;
    if (ids.every(id => reponses?.some(r => r.repetition_id === id && typeof r.participe === "boolean"))) continue;

    const { data: acces, error: erreurAcces } =
      await supabase.from("acces")
        .select("id, token")
        .eq("saison_chanteur_id", inscription.id)
        .eq("actif", true)
        .is("deleted_at", null)
        .not("token", "is", null)
        .limit(1);

    if (erreurAcces) throw erreurAcces;

    if (acces?.length) {

      console.log("[RELANCE PARTICIPATION]", {
        chanteur_id: inscription.chanteur_id,
        saison_chanteur_id: inscription.id,
        acces_id: acces[0].id,
        token_suffix: acces[0].token?.slice(-8)
      });

      destinataires.add(inscription.chanteur_id);

    } else {

      console.warn("[RELANCE] Aucun accès actif", {
        chanteur_id: inscription.chanteur_id
      });

    }


  }
  if (!destinataires.size) return { statut: "aucun_destinataire", mardi };
  const secret = Deno.env.get("PUSH_ROBOT_SECRET");
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !url || !key) throw new Error("Configuration Push robot manquante");
  const response = await fetch(`${url}/functions/v1/push-test`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, apikey: key, "x-push-robot-secret": secret },
    body: JSON.stringify({
      cible: "selection", saison_id: saisonId, chanteur_ids: [...destinataires],
      simulation, confirmation: "ENVOYER_LA_SELECTION",
      titre: "Participation à la répétition",
      message: "Pense à renseigner ta participation à la répétition de mardi."
    }),
  });
  const resultat = await response.json();
  if (!response.ok) throw new Error(`Push robot : HTTP ${response.status}`);
  return { statut: simulation ? "simulation" : "traite", mardi, ...resultat };
}
