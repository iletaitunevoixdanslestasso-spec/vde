import { ChanteurService } from "../services/ChanteurService";
import { AccesController } from "./AccesController";
import { BaseController } from "./BaseController";

export class ChanteurController extends BaseController {

    constructor(service) {
        super(service);
        this.accesController = new AccesController();
    }
    async loadItemByToken_chanteur() {

        return this.service.getByToken(
            this.context.token
        );

    }

    async prepareForm() {

        const saisonId = this.context.saisonId;


        const [groupesResult, pupitresResult] =
            await Promise.all([
                this.service.getAvailableGroupes(saisonId),
                this.service.getAvailablePupitres()
            ]);


        return {

            availableGroupes: groupesResult.success
                ? groupesResult.data.map(groupe => ({
                    id: groupe.id,
                    value: groupe.nom
                }))
                : [],

            availablePupitres: pupitresResult.success
                ? pupitresResult.data.map(pupitre => ({
                    id: pupitre.id,
                    value: pupitre.nom
                }))
                : []
        };
    }



    generateAccessLink(chanteur) {
        return this.accesController.generateLink(chanteur);
    }
    copyAccessLink(link) {
        const url = `${import.meta.env.VITE_APP_BASE_URL}/chanteur/${link}`;
        navigator.clipboard.writeText(url);
    }
    async sendAccessLink(chanteur) {
        const result = await this.accesController.generateLink(chanteur);


        return result;
    }


    async validateDroitImage(row, load) {

        const result =
            await this.service.validateDroitImage(
                row.id
            );

        if (!result.success) {
            console.error(
                "validateDroitImage error",
                result
            );

            return;
        }

        load?.();
    }


    async rejectDroitImage(row, load) {

        const result =
            await this.service.rejectDroitImage(
                row.id
            );

        if (!result.success) {
            console.error(
                "rejectDroitImage error",
                result
            );

            return;
        }

        load?.();
    }
    async updateStopRelanceDai(stopRelanceDai) {

        return this.service.updateStopRelanceDai(
            this.context.token,
            stopRelanceDai
        );
    }
    async updateStopRelancePupitre(stopRelancePupitre) {

        return this.service.updateStopRelancePupitre(
            this.context.token,
            stopRelancePupitre
        );
    }

    async updateStopRelanceConcert(stopRelanceConcert) {

        return this.service.updateStopRelanceConcert(
            this.context.token,
            stopRelanceConcert
        );
    }
}