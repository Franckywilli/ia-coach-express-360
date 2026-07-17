# Logique d'evaluation

Ce document explique comment IA Coach Express 360 evalue une candidature et pourquoi. Il sert de reference pour tout developpement futur du moteur d'analyse (`public/analysis-core.js`).

> Note d'emplacement: ce fichier vit a la racine du projet, pas dans `docs/`. Le dossier `docs/` est un artefact de build regenere par `npm run build:pages` (`scripts/build-pages.js` supprime `docs/` puis copie `public/` dedans a chaque execution) — tout fichier ajoute manuellement dans `docs/` serait efface au prochain build.

## Point central

L'application ne dit jamais "ce CV est bon" de facon generale. Elle dit "ce CV est adapte ou non a cette offre precise".

Consequence directe dans le code: `analyzeCv`, `analyzeLetter` et `analyzeLinkedIn` prennent toujours `job` (l'offre analysee) en parametre et calculent un score relatif a cette offre, jamais un score absolu de qualite. Le rapport global (`analyzeApplication`) affiche systematiquement le poste cible (`report.job.title`) a cote de chaque score, et l'UI (`app.js`) intitule la carte "CV vs offre", pas "Qualite du CV".

## Base d'evaluation

### 1. L'offre d'emploi

Fonction: `analyzeJob(jobText)`.

- missions et resume: `sentences(jobText)`;
- secteur: `detectSector(jobText)` via `SECTOR_PATTERNS` (ong, administration publique, entreprise privee, international/remote);
- mots-cles: `topKeywords(jobText, 18)`, base sur la frequence des mots apres nettoyage (`normalize`, `words`);
- competences techniques et comportementales: `extractKnownSkills` contre les listes `TECH_SKILLS` et `SOFT_SKILLS`.

**Limite connue:** l'extraction ne distingue pas aujourd'hui les criteres obligatoires des criteres souhaites. Tous les mots-cles et competences detectes sont traites au meme niveau d'importance. Une vraie distinction obligatoire/souhaite demanderait une nouvelle regle d'extraction (par exemple detecter des formulations comme "requis", "indispensable" vs "un plus", "apprecie") et n'est pas implementee.

### 2. Le CV

Fonction: `analyzeCv(job, cvText)`.

- preuves et competences visibles: `overlap()` entre les mots-cles/competences de l'offre et le texte du CV (`matchedKeywords`, `matchedTechnicalSkills`, `matchedSoftSkills`);
- structure: `atsChecks()` verifie la presence de rubriques standards (experiences, formation, competences);
- compatibilite ATS pedagogique: `atsChecks()` combine presence des rubriques, densite de mots-cles de l'offre et absence de signaux de mise en page difficile (tableaux, colonnes, images).

Le score CV (`cv.score`) pondere l'alignement avec l'offre (70 %) et le score ATS (30 %).

### 3. La lettre de motivation

Fonction: `analyzeLetter(job, cv, letterText)`.

- lien avec l'offre: `overlap()` sur les 12 premiers mots-cles de l'offre;
- personnalisation: detection de la mention de l'organisation (`mentionsEmployer`);
- absence de phrases generiques: liste `genericSignals` ("je suis tres motive", "je viens par la presente", etc.), penalisee dans le score;
- ton sectoriel: une recommandation dediee par secteur (ong, administration publique, entreprise privee, international/remote).

### 4. LinkedIn

Fonction: `analyzeLinkedIn(job, cv, linkedInText)`.

- coherence avec l'offre: `overlap()` sur les mots-cles de l'offre;
- coherence avec le CV: `overlap()` entre les competences deja confirmees sur le CV (`cv.matchedTechnicalSkills` + `cv.matchedSoftSkills`) et le texte LinkedIn, exposee via `cvSkillsAligned` / `cvSkillsMissing`;
- completude: presence d'un titre et d'une section "Infos" suffisamment remplie (`hasHeadline`, `hasAbout`).

### 5. Standards generaux

- clarte et lisibilite: verifiees via `atsChecks()` pour le CV (rubriques, absence de mise en page a risque);
- coherence: chaque module ne compare jamais un document a lui-meme, toujours a l'offre (et, pour LinkedIn, egalement au CV);
- pas d'invention: voir "Regle produit" ci-dessous.

**Limite connue:** il n'existe pas encore de controle de coherence globale a 4 documents (offre + CV + lettre + LinkedIn en une seule passe, comme decrit dans la formalisation produit initiale). Chaque document est aujourd'hui compare a l'offre independamment (et LinkedIn au CV). Une verification croisee complete (dates incoherentes, titres de poste differents entre CV et LinkedIn, etc.) reste a construire.

## Regle produit

1. **L'IA ne doit jamais inventer une competence, une experience, un diplome ou un resultat.**
   Le moteur ne genere aucun contenu factuel sur le candidat: il ne fait que detecter des correspondances entre des textes fournis par l'utilisateur et l'offre. Les recommandations sont volontairement formulees au conditionnel ou sous condition ("si tu le maitrises vraiment", "si cela reste vrai", "si elles sont toujours vraies") pour rappeler que c'est a l'utilisateur de confirmer la verite de chaque ajout avant de l'utiliser. Voir `priorityActions()` et les `recommendations` de `analyzeLetter`/`analyzeLinkedIn`.
   Le rapport final inclut toujours `safetyNote`, rappelee a l'ecran dans la section "Limite importante" et en pied de rapport Markdown.

2. **L'IA doit toujours expliquer pourquoi elle recommande une amelioration.**
   Chaque ecart n'est jamais affiche comme un simple pourcentage. Le rapport donne systematiquement le detail: mots-cles manquants nommes (`missingKeywords`), competences manquantes nommees (`missingTechnicalSkills`/`missingSoftSkills`), signaux generiques identifies (`genericSignals`), controles ATS individuels avec leur libelle (`ats.checks`). Aucune donnee n'est resumee en un score seul sans le detail qui l'explique.

## Ce qui reste a construire

- distinction criteres obligatoires / criteres souhaites dans l'offre;
- controle de coherence globale offre-CV-lettre-LinkedIn en une seule passe (dates, titres de poste, contradictions);
- detection de mots-cles avec limite de mot plutot que recherche de sous-chaine (voir README, section "Prochaines ameliorations").

Ces points ne sont pas implementes dans la version actuelle du prototype. Ils sont documentes ici pour eviter qu'un futur developpement suppose a tort qu'ils existent deja.
