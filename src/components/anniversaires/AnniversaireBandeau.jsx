import { useEffect, useState } from "react";
import StorageService from "../../services/StorageService";
import "../../styles/anniversaires.css";

const dateParis = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

export default function AnniversaireBandeau({ chanteur, token }) {
    const [data, setData] = useState(null);
    const [jour, setJour] = useState(dateParis);
    useEffect(() => {
        if (!token || !chanteur?.id) return;
        let annule = false;
        const charger = async () => {
            setJour(dateParis());
            try {
                const r = await StorageService.callChanteurFunction("anniversaires", token);
                if (!annule) setData({ ...r, chanteurId: chanteur.id });
            } catch (e) { console.warn("Anniversaire indisponible", e); }
        };
        charger();
        const timer = setInterval(charger, 60000);
        return () => { annule = true; clearInterval(timer); };
    }, [token, chanteur?.id]);
    if (!data?.personnel || data.date !== jour || data.chanteurId !== chanteur?.id) return null;
    return <section className="anniversaire-bandeau">
        <span className="anniversaire-bandeau-icon" aria-hidden="true">🎂</span>
        <div><h2>Joyeux anniversaire, {chanteur.prenom} !</h2>
        <p>Toute la chorale te souhaite un très bel anniversaire et une merveilleuse journée !</p></div>
    </section>;
}
