import { useEffect } from "react";

const COOKIE_NAME = "pwa_chanteur_path";


function saveChanteurPath(path) {

    document.cookie =
        `${COOKIE_NAME}=${encodeURIComponent(path)};` +
        `Path=/;` +
        `Max-Age=31536000;` +
        `SameSite=Lax;` +
        `Secure`;
}


function getChanteurPath() {

    const cookies = document.cookie.split(";");

    for (const cookie of cookies) {

        const [name, ...valueParts] =
            cookie.trim().split("=");

        if (name === COOKIE_NAME) {

            return decodeURIComponent(
                valueParts.join("=")
            );
        }
    }

    return null;
}


function getNotificationsPath() {

    const current = /^\/chanteur\/([^/?#]+)/.exec(
        window.location.pathname
    );

    const token = localStorage.getItem("token");

    const saved = getChanteurPath();

    const match = typeof saved === "string"
        && /^\/chanteur\/([^/?#]+)/.exec(saved);

    const masquer = value =>
        value ? `...${value.slice(-8)}` : null;

    console.log("[PUSH] Recherche du token");

    console.table({
        tokenURL: masquer(current?.[1]),
        tokenLocalStorage: masquer(token),
        tokenCookie: masquer(match?.[1])
    });

    if (current) {
        console.log("[PUSH] Token provenant de l'URL");

        return `/chanteur/${current[1]}/notifications`;
    }

    if (token) {
        console.log("[PUSH] Token provenant du localStorage");

        return `/chanteur/${encodeURIComponent(token)}/notifications`;
    }

    if (match) {
        console.log("[PUSH] Token provenant du cookie");

        return `/chanteur/${match[1]}/notifications`;
    }

    console.warn("[PUSH] Aucun token trouvé");

    return null;
}

export default function PwaStartRedirect() {

    useEffect(() => {
        const worker = navigator.serviceWorker;
        if (!worker) return;
        const ouvrir = event => {
            if (!["OPEN_NOTIFICATIONS", "OPEN_CHANTEUR"].includes(event.data?.type)) return;
            const inbox = getNotificationsPath();
            const path = event.data.type === "OPEN_CHANTEUR" ? inbox?.replace(/\/notifications$/, "") : inbox;
            if (path) window.location.assign(path);
        };
        worker.addEventListener("message", ouvrir);
        return () => worker.removeEventListener("message", ouvrir);
    }, []);

    useEffect(() => {

        const {
            pathname,
            search
        } = window.location;


        /*
         * =====================================================
         * 1. Le chanteur arrive sur son URL personnelle
         *
         * /chanteur/UUID
         *
         * On mémorise cette URL sur son appareil.
         * =====================================================
         */

        if (
            pathname.startsWith("/chanteur/") &&
            pathname !== "/chanteur/"
        ) {

            saveChanteurPath(
                pathname
            );

            return;
        }


        /*
         * =====================================================
         * 2. L'application vient d'être ouverte depuis
         *    son icône PWA
         * =====================================================
         */

        const params =
            new URLSearchParams(search);

        if (params.get("espace") === "1") {
            const path = getNotificationsPath()?.replace(/\/notifications$/, "");
            if (path) { window.location.replace(path); return; }
        }

        if (params.get("notifications") === "1") {
            const inbox = getNotificationsPath();
            if (inbox) {
                window.location.replace(inbox);
                return;
            }
        }

        if (params.get("pwa") !== "1") {
            return;
        }


        /*
         * =====================================================
         * 3. Retrouver l'URL personnelle
         * =====================================================
         */

        const chanteurPath =
            getChanteurPath();


        if (!chanteurPath) {
            return;
        }


        /*
         * =====================================================
         * 4. Aller directement dans son espace chanteur
         * =====================================================
         */

        window.location.replace(
            chanteurPath
        );

    }, []);


    return null;
}