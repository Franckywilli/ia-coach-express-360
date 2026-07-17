# Logique d'évaluation

Ce document explique comment IA Coach Express 360 évalue une candidature et pourquoi. Il sert de référence pour tout développement futur du moteur d'analyse (`public/analysis-core.js`).

> Note d'emplacement : ce fichier vit à la racine du projet, pas dans `docs/`. Le dossier `docs/` est un artefact de build régénéré par `npm run build:pages` (`scripts/build-pages.js` supprime `docs/` puis copie `public/` dedans à chaque exécution). Tout fichier ajouté manuellement dans `docs/` serait effacé au prochain build.

## Point central

Dans l'analyse candidature complète, l'application ne dit jamais "ce CV est bon" de façon générale. Elle dit "ce CV est adapté ou non à cette offre précise". Le module séparé **Analyse du CV** fait une lecture autonome de structure et de lisibilité, mais ne prétend pas mesurer la correspondance avec un poste sans offre.

Conséquence directe dans le code : `analyzeCv`, `analyzeLetter` et `analyzeLinkedIn` prennent toujours `job` (l'offre analysée) en paramètre et calculent un score relatif à cette offre. Le rapport global (`analyzeApplication`) affiche systématiquement le poste cible (`report.job.title`) à côté de chaque score, et l'UI (`app.js`) intitule la carte "CV vs offre", pas "Qualité du CV". À côté, `analyzeStandaloneCv(cvText)` produit un score pédagogique limité au CV seul : rubriques, lisibilité ATS, longueur et signaux professionnels visibles.

## Base d'évaluation

### 0. Source des documents

L'utilisateur peut coller du texte ou importer un fichier. Les documents généraux (offre, lettre, LinkedIn) peuvent venir de PDF, DOCX, TXT ou Markdown. Les champs CV privilégient PDF, DOCX ou TXT, puis appliquent un contrôle `assessCvDocument()` avant de lancer l'analyse.

Limites actuelles :

- les anciens fichiers `.doc` ne sont pas lus directement ;
- les PDF scannés comme des images nécessiteront une future couche OCR ;
- si l'extraction produit trop peu de texte, l'application demande de convertir le document ou de coller le contenu manuellement.
- si un document importé comme CV ressemble plutôt à un rapport, une note de recherche, un support de formation ou un Markdown long, l'analyse CV est bloquée pour éviter un score trompeur.

### 1. L'offre d'emploi

Fonction : `analyzeJob(jobText)`.

- missions et résumé : `sentences(jobText)` ;
- secteur : `detectSector(jobText)` via `SECTOR_PATTERNS` (ONG, administration publique, entreprise privée, international/télétravail) ;
- mots-clés : `topKeywords(jobText, 18)`, basé sur la fréquence des mots après nettoyage (`normalize`, `words`) ;
- compétences techniques et comportementales : `extractKnownSkills` contre les listes `TECH_SKILLS` et `SOFT_SKILLS`.

**Limite connue :** l'extraction ne distingue pas aujourd'hui les critères obligatoires des critères souhaités. Tous les mots-clés et compétences détectés sont traités au même niveau d'importance. Une vraie distinction obligatoire/souhaité demanderait une nouvelle règle d'extraction, par exemple détecter des formulations comme "requis", "indispensable" vs "un plus", "apprécié". Ce n'est pas encore implémenté.

### 2. Le CV

Fonction : `analyzeCv(job, cvText)`.

- preuves et compétences visibles : `overlap()` entre les mots-clés/compétences de l'offre et le texte du CV (`matchedKeywords`, `matchedTechnicalSkills`, `matchedSoftSkills`) ;
- structure : `atsChecks()` vérifie la présence de rubriques standards (expériences, formation, compétences) ;
- compatibilité ATS pédagogique : `atsChecks()` combine présence des rubriques, densité de mots-clés de l'offre et absence de signaux de mise en page difficile (tableaux, colonnes, images).

Le score CV (`cv.score`) pondère l'alignement avec l'offre (70 %) et le score ATS (30 %).

### 2 bis. Analyse du CV seul

Fonctions : `assessCvDocument(cvText)` puis `analyzeStandaloneCv(cvText)`.

Quand l'utilisateur importe seulement un CV, le module Analyse du CV extrait le texte du fichier puis vérifie d'abord que le document ressemble vraiment à un CV : coordonnées ou lien professionnel, profil/objectif, expériences, formation, compétences, dates ou périodes. Les signaux contraires (rapport, synthèse de recherche, sources, méthodologie, nombreuses tables Markdown, document trop long) bloquent l'analyse.

Si le document passe ce garde-fou, le moteur vérifie ensuite :

- les rubriques structurantes via `cvStructureChecks()` : contact, profil/résumé, expériences, formation, compétences ;
- la lisibilité ATS pédagogique via `atsChecks(cvText, [])`, sans critère de mots-clés d'offre puisqu'aucune offre n'est fournie ;
- la longueur du CV via `lengthScoreForCv()` ;
- les critères issus du module vidéo CV via `cvProgramChecks()` : titre ciblé, coordonnées utiles, absence d'informations personnelles inutiles, dates, verbes d'action, preuves chiffrées, compétences métier, langues avec niveau et centres d'intérêt contextualisés ;
- le référentiel pondéré issu du rapport de recherche via `cvResearchCriteria()` : ciblage, parseabilité ATS, réalisations quantifiées, structure, compétences, chronologie, personnalisation, preuves, cohérence multi-plateforme et conformité ;
- les domaines, compétences et mots-clés visibles via `inferRadarProfileFromCv()`.

Le score obtenu est un indicateur de clarté et d'exploitabilité du CV. Il ne dit pas que le CV est adapté à un poste précis. Pour mesurer l'adéquation réelle à une candidature, il faut utiliser `analyzeCv(job, cvText)` avec une offre.

### 2 ter. Radar Emploi & Stage avec CV seul

Fonction : `buildOpportunityRadar(input)`.

Quand aucune offre précise n'existe encore, le Radar peut utiliser uniquement le CV (`input.cvText`) pour lancer une recherche d'offres. Dans ce cas, le moteur n'attribue pas un score de qualité au CV. Il extrait seulement des signaux utiles pour chercher :

- domaines probables via `RADAR_DOMAIN_PATTERNS` (gestion de projet, communication, administration, etc.) ;
- compétences visibles via `extractKnownSkills()` ;
- mots-clés fréquents via `topKeywords()` ;
- secteur probable via `detectSector()`, seulement si l'utilisateur n'a pas choisi un secteur plus précis ;
- critères de recherche explicites : localisation, alias géographiques utiles et langue attendue des offres.

Ce mode est pensé pour les candidatures spontanées, les dépôts physiques de CV et les recherches de stage sans offre cible. Il sert à interroger des sources publiques connectées et à afficher uniquement des liens d'offres réelles jugées pertinentes. Il ne remplace pas l'analyse complète offre-CV-lettre-LinkedIn, car sans offre il n'est pas possible de dire si le CV correspond à des critères de recrutement précis.

### 2 quater. Recherche web d'offres

Le positionnement produit du Radar est une recherche web d'offres à partir de sources publiques ou autorisées. Il ne doit pas se connecter à LinkedIn, ne doit demander aucun mot de passe et ne doit pas automatiser un compte utilisateur.

État actuel du code : `buildOpportunityRadar()` analyse le CV et prépare le profil de recherche, dont la localisation et la langue d'offres demandées. La collecte réelle est déclenchée côté navigateur dans `app.js` via des sources publiques connectées (Remotive et Arbeitnow), puis les résultats sont dédupliqués, scorés et filtrés avant affichage. `offerMatchesSearchCriteria()` bloque les offres qui ne correspondent pas à la zone renseignée ou à la langue sélectionnée. Seuls des mots-clés génériques dérivés du profil (domaine, compétences, localisation) sont envoyés à Remotive comme terme de recherche ; Arbeitnow est interrogé sans aucun paramètre lié au candidat. Le texte complet du CV ne quitte jamais le navigateur.

Déjà construit : récupération de titre/organisation/lieu/date/type/lien par source (`normalizeRemotiveJob`, `normalizeArbeitnowJob`), dédoublonnage (`dedupeOffers`), filtrage strict localisation/langue (`offerMatchesSearchCriteria`), scoring combinant pertinence, fraîcheur et fiabilité perçue de la source (`scoreSearchOffer`), retour systématique vers la source d'origine (lien `target="_blank"` vers l'annonce réelle).

Comportement cible restant à construire :

- ajouter davantage de sources publiques ou autorisées, notamment locales/régionales ;
- vérifier activement que les liens répondent encore avant affichage (aucune requête de contrôle n'est faite aujourd'hui sur l'URL retournée).

### 3. La lettre de motivation

Fonction : `analyzeLetter(job, cv, letterText)`.

- lien avec l'offre : `overlap()` sur les 12 premiers mots-clés de l'offre ;
- personnalisation : détection de la mention de l'organisation (`mentionsEmployer`) ;
- absence de phrases génériques : liste `genericSignals` ("je suis très motivé", "je viens par la présente", etc.), pénalisée dans le score ;
- ton sectoriel : une recommandation dédiée par secteur (ONG, administration publique, entreprise privée, international/télétravail).

### 4. LinkedIn

Fonction : `analyzeLinkedIn(job, cv, linkedInText)`.

- cohérence avec l'offre : `overlap()` sur les mots-clés de l'offre ;
- cohérence avec le CV : `overlap()` entre les compétences déjà confirmées sur le CV (`cv.matchedTechnicalSkills` + `cv.matchedSoftSkills`) et le texte LinkedIn, exposée via `cvSkillsAligned` / `cvSkillsMissing` ;
- complétude : présence d'un titre et d'une section "Infos" suffisamment remplie (`hasHeadline`, `hasAbout`).

### 5. Standards généraux

- clarté et lisibilité : vérifiées via `atsChecks()` pour le CV (rubriques, absence de mise en page à risque) ;
- cohérence : chaque module ne compare jamais un document à lui-même, toujours à l'offre (et, pour LinkedIn, également au CV) ;
- pas d'invention : voir "Règle produit" ci-dessous.

**Limite connue :** il n'existe pas encore de contrôle de cohérence globale à 4 documents (offre + CV + lettre + LinkedIn en une seule passe, comme décrit dans la formalisation produit initiale). Chaque document est aujourd'hui comparé à l'offre indépendamment (et LinkedIn au CV). Une vérification croisée complète (dates incohérentes, titres de poste différents entre CV et LinkedIn, etc.) reste à construire.

## Règle produit

1. **L'IA ne doit jamais inventer une compétence, une expérience, un diplôme ou un résultat.**
   Le moteur ne génère aucun contenu factuel sur le candidat : il ne fait que détecter des correspondances entre des textes fournis par l'utilisateur et l'offre. Les recommandations sont volontairement formulées au conditionnel ou sous condition ("si tu le maîtrises vraiment", "si cela reste vrai", "si elles sont toujours vraies") pour rappeler que c'est à l'utilisateur de confirmer la vérité de chaque ajout avant de l'utiliser. Voir `priorityActions()` et les `recommendations` de `analyzeLetter`/`analyzeLinkedIn`.
   Le rapport final inclut toujours `safetyNote`, rappelée à l'écran dans la section "Limite importante" et en pied de rapport Markdown.

2. **L'IA doit toujours expliquer pourquoi elle recommande une amélioration.**
   Chaque écart n'est jamais affiché comme un simple pourcentage. Le rapport donne systématiquement le détail : mots-clés manquants nommés (`missingKeywords`), compétences manquantes nommées (`missingTechnicalSkills`/`missingSoftSkills`), signaux génériques identifiés (`genericSignals`), contrôles ATS individuels avec leur libellé (`ats.checks`). Aucune donnée n'est résumée en un score seul sans le détail qui l'explique.

## Ce qui reste à construire

- distinction critères obligatoires / critères souhaités dans l'offre ;
- vérification active des liens d'offres (contrôle que l'URL répond encore avant affichage) et sources locales/régionales supplémentaires (le moteur de recherche lui-même, avec Remotive/Arbeitnow, dédoublonnage et scoring, est déjà implémenté — voir section "2 quater" ci-dessus) ;
- contrôle de cohérence globale offre-CV-lettre-LinkedIn en une seule passe (dates, titres de poste, contradictions) ;
- détection de mots-clés avec limite de mot plutôt que recherche de sous-chaîne (voir README, section "Prochaines améliorations").

Ces points ne sont pas implémentés dans la version actuelle du prototype. Ils sont documentés ici pour éviter qu'un futur développement suppose à tort qu'ils existent déjà.
