import { useEffect, useState } from 'react';
import StorageService from '../../services/StorageService';
import '../../styles/anniversaires.css';

export default function AnniversairePopin({ chanteur, bloque }) {
    const [data, setData] = useState(null);
    const [fermes, setFermes] = useState([]);
    const token = localStorage.getItem('token');
    useEffect(() => {
        if (!token || !chanteur?.id) return;
        let annule = false;
        const charger = () => StorageService.callChanteurFunction('anniversaires', token)
            .then(r => { if (!annule) setData({...r, chanteurId: chanteur.id}); })
            .catch(e => console.warn('Anniversaires indisponibles', e));
        charger();
        const timer = setInterval(charger, 60000);
        return () => { annule = true; clearInterval(timer); };
    }, [token, chanteur?.id]);
    if (bloque || !data || data.chanteurId !== chanteur?.id) return null;
    const cle = type => `anniversaire:${chanteur.id}:${type}:${type === 'personnel' ? data.date : data.mardi}`;
    const vu = type => fermes.includes(cle(type)) || localStorage.getItem(cle(type)) === '1';
    const personnel = data.personnel && !vu('personnel');
    const collectif = data.estMardi && data.liste?.length > 0 && !vu('collectif');
    if (!personnel && !collectif) return null;
    const fermer = () => {
        const key = cle(personnel ? 'personnel' : 'collectif');
        localStorage.setItem(key, '1');
        setFermes(v => [...v,key]);
    };
    return <div className="repetition-participation-overlay" onKeyDown={e => { if (e.key === 'Escape') fermer(); }}>
        <div className="repetition-participation-popin anniversaire-popin" role="dialog" aria-modal="true" aria-labelledby="anniversaire-title">
            <div className="repetition-participation-header">
                <div className="repetition-participation-icon">🎂</div>
                <div><div className="repetition-participation-eyebrow">{personnel ? 'Aujourd’hui' : 'Cette semaine'}</div>
                <h2 id="anniversaire-title" className="repetition-participation-title">{personnel ? 'JOYEUX anniversaire !' : 'Les anniversaires du chœur'}</h2></div>
            </div>
            <div className="repetition-participation-content">{personnel ? <p>Toute la chorale te souhaite un très joyeux anniversaire, {chanteur.prenom} !</p> : <ul>{data.liste.map(c => <li key={c.id}>🎂 {c.prenom} {c.nom}</li>)}</ul>}</div>
            <button autoFocus type="button" className="anniversaire-fermer" onClick={fermer}>{personnel ? 'Merci !' : 'Fermer'}</button>
        </div>
    </div>;
}
