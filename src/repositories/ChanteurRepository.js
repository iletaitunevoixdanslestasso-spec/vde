import { BaseRepository } from "./BaseRepository";

export class ChanteurRepository extends BaseRepository {
    constructor(table) {
        super(table);
    }

    async findAllAndSaison(saisonId, orderBy = "created_at") {
        return this.supabase
            .from(this.table)
            .select(`
            id,
            nom,
            prenom,
            saison_chanteurs!left (
                saisons(nom),
                id,
                saison_id,
                deleted_at
            )
        `)
            .eq("saison_chanteurs.saison_id", saisonId)
            .is("deleted_at", null)
            .order(orderBy, { ascending: true });
    }


    /*
     * Profil chanteur
     */
    async findByToken(token) {

        return this.supabase.rpc(
            "get_mon_profil",
            {
                p_token: token
            }
        );
    }
    async updateByToken(token, data) {

        return this.supabase.rpc(
            "update_mon_profil",
            {
                p_token: token,
                p_nom: data.nom,
                p_prenom: data.prenom,
                p_email: data.email,
                p_groupe_id: data.groupe_id,
                p_pupitre_id: data.pupitre_id,
                p_telephone: data.telephone,
                p_rue: data.rue,
                p_ville: data.ville,
                p_date_naissance: data.date_naissance,
                p_code_postal: data.code_postal,
                p_droit_image: data.droit_image ?? null
            }
        );
    }
    async updateStopRelancePupitre(token, stopRelancePupitre) {

        return this.supabase.rpc(
            "update_stop_relance_pupitre",
            {
                p_token: token,
                p_stop_relance_pupitre: stopRelancePupitre
            }
        );
    }
    async updateStopRelanceDai(token, stopRelanceDai) {

        return this.supabase.rpc(
            "update_stop_relance_dai",
            {
                p_token: token,
                p_stop_relance_dai: stopRelanceDai
            }
        );
    }
    async updateStopRelanceConcert(token, stopRelanceConcert) {

        return this.supabase.rpc(
            "update_stop_relance_concert",
            {
                p_token: token,
                p_stop_relance_concert: stopRelanceConcert
            }
        );
    }
    async delete(id) {
        const { data, error } = await this.supabase
            .rpc("soft_delete_chanteur", {
                p_id: id
            });

        return { data, error };
    }

    async updateDroitImageWorkflow(chanteurId, workflow) {

        return this.supabase
            .from(this.table)
            .update({
                droit_image_workflow: workflow,
                updated_at: new Date().toISOString()
            })
            .eq("id", chanteurId)
            .select()
            .single();
    }
}