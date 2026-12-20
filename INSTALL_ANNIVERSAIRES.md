# Installation des anniversaires

Copier les fichiers `src/` et `supabase/functions/` dans les mêmes chemins du projet. Les fichiers JSX modifiés sont complets. Pour config.toml, ajouter uniquement le bloc `[functions.anniversaires]` avec `verify_jwt = false` si votre configuration a changé depuis l'archive.

Déployer : `npx supabase functions deploy anniversaires --no-verify-jwt`.

Le secret serveur existant PUSH_ROBOT_SECRET est requis. Ne jamais le placer dans React ou dans Git. La fonction utilise push-test déjà déployée avec son autorisation robot et son historique. Aucun changement de table requis.

Dans Supabase Cron, créer un job HTTP POST quotidien vers `/functions/v1/anniversaires` (URL complète de votre projet). Choisir `0 7 * * *` en UTC (8h hiver, 9h été à Paris). Ajouter Content-Type: application/json et x-push-robot-secret avec le secret serveur (de préférence via Vault, si le job est créé en SQL). Corps initial `{"simulation":true}` ; vérifier le résultat puis remplacer par `{"simulation":false}`. Ne pas modifier le cron existant des relances. Le même identifiant d'envoi est réutilisé chaque jour pour chaque choriste et saison ; push-test ne renvoie pas une publication déjà archivée, même si le Push a échoué.

Tester localement avec `npm run dev`, puis `npm run build`. Vérifier une date d'anniversaire réelle ou utiliser un environnement de test avec des dates de naissance de test. Vérifier la popin personnelle, la collective le mardi, les deux simultanément (personnelle d'abord, après la répétition), et la représentation PC/mobile. La fermeture est mémorisée par navigateur et choriste. La période collective est mercredi à mardi inclus, reste visible dans la représentation jusqu'au mardi suivant. Le 29 février est fêté uniquement les années bissextiles. La représentation utilise le token chanteur ; sans token (administration), aucun halo n'est affiché. La définition d'un choriste actif reprend celle de push-test : inscription non supprimée dans la saison active, chanteur non supprimé. L'accès personnel actif est également exigé par push-test pour l'envoi robot.

Tests exécutés : quatre assertions Node sur les dates, dont changement d'année et fuseau Paris. Pas de build complet ni de test Supabase/PC/mobile exécuté dans cet environnement (dépendances et Deno absents). Vérifier que get_mon_profil renvoie saison_id et que get_trombinoscope renvoie les identifiants visibles, conformément aux usages existants.
