# Enseignements du module vidéo "1- LE CV"

Ce document synthétise les informations extraites du module vidéo interne "1- LE CV" du programme Carrière Express 360 (contenu de formation propriétaire, non inclus dans ce dépôt).

Méthode utilisée : métadonnées vidéo + captures clés réparties dans chaque vidéo. Aucune transcription audio complète n'a encore été faite. Les règles ci-dessous sont donc basées sur les titres des vidéos, les textes visibles dans les captures et la structure visuelle observée.

## Inventaire

| # | Vidéo | Durée | Résolution |
|---|---|---:|---|
| 1 | Objectif d'un CV | 00:04:33 | 1920x1080 |
| 2 | Découvre les 5 formats de modèles de CV retravaillés par Kiluz | 00:05:43 | 1920x1080 |
| 3 | Adapte le design de ton CV en fonction de ton profil et du poste visé, définis ta charte graphique | 00:18:51 | 1920x1080 |
| 4 | Réalise une photo professionnelle | 00:02:17 | 1920x1080 |
| 5 | Rédige un titre et une phrase d'accroche | 00:06:45 | 1920x1080 |
| 6 | Choisis le contenu de tes coordonnées | 00:04:29 | 1920x1080 |
| 7 | Présente efficacement tes expériences professionnelles | 00:03:08 | 1920x1080 |
| 8 | Présente bien ta/tes formations | 00:03:49 | 1920x1080 |
| 9 | Parle de tes soft skills et de tes centres d'intérêts | 00:04:02 | 1920x1080 |
| 10 | Le CV au format ATS | 00:14:30 | 1920x1080 |

Total : environ 01:08:11.

## Règles pédagogiques observées

### 1. Objectif du CV

- Le CV doit convaincre rapidement et conduire à un entretien.
- Le contenu doit rester concis.
- Les preuves chiffrées, pourcentages et résultats observables renforcent la crédibilité.
- Le langage doit être soigné.
- La présentation compte beaucoup, mais elle ne doit pas prendre le dessus sur la lisibilité.

### 2. Formats de CV

- Le choix du modèle dépend du profil, du niveau d'expérience et du poste visé.
- Les compétences les plus pertinentes doivent apparaître tôt dans la rubrique compétences.
- Le CV doit montrer une progression de carrière quand elle existe.
- Les expériences à mettre en avant doivent être choisies selon la cible, pas listées mécaniquement.

### 3. Design et charte graphique

- Le design doit être adapté au profil et au poste visé.
- Les éléments graphiques doivent être cohérents avec le domaine, pas décoratifs au hasard.
- La charte graphique doit rester stable : couleurs, formes, icônes, hiérarchie.
- Pour un CV créatif, le design peut soutenir le positionnement ; pour un CV ATS, la sobriété prime.

### 4. Photo professionnelle

- La photo dépend du contexte et du marché visé.
- Les points visibles du cours : environnement, tenue, retouche photo.
- Une photo doit paraître professionnelle, nette et cohérente avec le secteur.
- Le moteur actuel ne peut pas encore évaluer la qualité de la photo si l'analyse se limite au texte extrait.

### 5. Titre et phrase d'accroche

- Le titre du CV doit dire clairement le poste ou le positionnement.
- La méthode visible dans le cours : quoi, comment, quand, mots-clés.
- La phrase d'accroche doit résumer la valeur du candidat sans formule vague.
- Une bonne accroche contient des signaux concrets : métier, expérience, objectif, compétences clés.

### 6. Coordonnées

- Les coordonnées utiles : nom/prénom, téléphone, email, localisation pertinente, lien professionnel.
- Les informations personnelles non nécessaires doivent être évitées : origines, nationalité, lieu de naissance, situation maritale.
- L'adresse postale complète n'est pas toujours utile ; une ville ou zone peut suffire selon le contexte.

### 7. Expériences professionnelles

- Chaque expérience doit donner : organisation, lieu si utile, poste, dates/période.
- Les missions doivent être présentées avec des verbes d'action.
- Les expériences doivent montrer les responsabilités, les outils utilisés et les résultats.
- Les détails non pertinents peuvent être réduits au profit des expériences liées au poste visé.

### 8. Formations

- Les formations peuvent inclure bac, université, écoles, formations en ligne et certifications.
- Pour les jeunes diplômés, la formation peut porter davantage la candidature.
- Les formations les plus utiles doivent être lisibles, datées et reliées au projet professionnel quand c'est pertinent.

### 9. Soft skills et centres d'intérêt

- Les soft skills doivent être crédibles et cohérentes avec les expériences.
- Les centres d'intérêt doivent être contextualisés : pratique depuis X ans, bénévolat, association, club, responsabilité.
- Les centres d'intérêt peuvent servir de preuve indirecte : esprit d'équipe, adaptabilité, engagement, discipline.

### 10. CV au format ATS

- Le CV ATS observé est sobre, très textuel et structuré.
- Sections visibles : titre/objectif, accroche, expériences, formations, compétences, soft skills, centres d'intérêt, langues.
- Les expériences et formations gardent des puces d'action et des mots-clés.
- Les langues sont indiquées avec des niveaux, par exemple C2/B1.
- Les projets peuvent renforcer le CV quand ils prouvent des compétences utiles.
- La mise en page doit limiter les risques : pas de design complexe, pas de texte uniquement en image, pas de structure impossible à extraire.

## Traduction en critères produit

Le module Analyse du CV doit vérifier au minimum :

1. Contact utile visible.
2. Titre ou objectif professionnel ciblé.
3. Profil ou phrase d'accroche.
4. Expériences, stages, missions ou projets.
5. Dates ou périodes.
6. Verbes d'action.
7. Preuves chiffrées quand elles existent vraiment.
8. Formation ou diplômes.
9. Compétences et outils visibles.
10. Langues avec niveau.
11. Centres d'intérêt contextualisés.
12. Absence d'informations personnelles inutiles.
13. Lisibilité ATS pédagogique.
14. Longueur raisonnable et contenu concis.

## Ce qui est déjà intégré dans le moteur

`public/analysis-core.js` intègre maintenant ces règles dans `analyzeStandaloneCv(cvText)` via :

- `cvStructureChecks()` pour les rubriques de base ;
- `cvProgramChecks()` pour les critères issus du programme vidéo ;
- `atsChecks(cvText, [])` pour la lisibilité ATS pédagogique sans offre ;
- `inferRadarProfileFromCv()` pour les domaines, compétences et mots-clés visibles.

## Limites restantes

- Pas de transcription audio complète des vidéos.
- Pas d'OCR sur les captures vidéo ou les PDF scannés.
- Pas d'analyse visuelle complète du CV final : photo, hiérarchie graphique, qualité de retouche et design réel ne sont pas encore évalués automatiquement.
- Pas encore de distinction fine entre les cinq formats de CV.
- Pas encore de vérification de l'ordre réel des compétences dans la rubrique : le moteur détecte leur présence, mais pas leur position exacte dans la mise en page PDF.

