# Référentiel de recherche pour l'analyse CV

Ce document synthétise les décisions produit tirées du rapport fourni `deep-research-report.md`. Il complète les enseignements vidéo du module **1- LE CV**.

## Idée centrale

Un bon CV n'est pas seulement lisible par un recruteur humain. Il doit être :

- **portable** : utilisable sur plusieurs plateformes et formats ;
- **parseable** : lisible par des ATS et extracteurs de texte ;
- **ciblé** : orienté vers un métier, un secteur ou une offre ;
- **prouvé** : expériences, résultats, chiffres, liens, projets ;
- **multilingue par conception** : français par défaut, mais langues et niveaux explicites ;
- **conforme** : pas de données personnelles inutiles ou sensibles.

## Pondération reprise dans le moteur

`analyzeStandaloneCv(cvText)` calcule désormais un score pédagogique à partir de 10 critères pondérés :

| Critère | Poids | Traduction dans le prototype |
|---|---:|---|
| Pertinence rôle / secteur | 22 | titre, accroche, domaine détecté, mots-clés métier |
| Parseabilité ATS | 15 | sections standards, texte exploitable, absence de signaux de mise en page difficile |
| Réalisations quantifiées | 14 | verbes d'action + chiffres ou résultats observables |
| Structure et lisibilité | 10 | contact, profil, expériences, formation, compétences, longueur |
| Compétences et taxonomies | 10 | compétences, outils, domaines, langues normalisables |
| Chronologie et cohérence | 9 | dates, périodes, expériences lisibles |
| Personnalisation par offre | 8 | ciblage explicite ; reste partiel sans offre précise |
| Crédibilité et preuves | 5 | liens, projets, certifications, portfolio |
| Cohérence multi-plateforme | 4 | présence de liens permettant de comparer CV, LinkedIn, portfolio ou projets |
| Conformité et hygiène des données | 3 | minimisation des données personnelles |

Total : 100.

## Règles ajoutées au système

- Avant le score, `assessCvDocument()` vérifie que le texte ressemble vraiment à un CV. Un rapport de recherche, une note produit ou un Markdown long est refusé pour éviter un faux bon score.
- Un CV contenant nationalité, origine, lieu de naissance ou situation matrimoniale déclenche un avertissement d'hygiène des données.
- Les résultats chiffrés sont valorisés seulement comme signaux visibles ; le moteur ne les invente jamais.
- Les liens professionnels augmentent la crédibilité, mais ne sont pas obligatoires pour tous les profils.
- Les langues avec niveau sont mieux valorisées que les langues simplement listées.
- Sans offre précise, la personnalisation reste volontairement plafonnée : le module CV seul ne peut pas mesurer une vraie correspondance offre-CV.

## Ce qui reste à construire

- Analyse visuelle du PDF : respiration, marges, police, photo, couleurs, densité et hiérarchie.
- Extraction de layout : ordre réel de lecture, colonnes, tableaux, en-têtes et pieds de page.
- Normalisation métier avec ESCO/O*NET ou un dictionnaire francophone interne.
- Détection fine des critères obligatoires/souhaités dans une offre.
- Cohérence multi-plateforme réelle : CV vs LinkedIn vs portfolio vs GitHub/Behance/Kaggle.
- Mode RH séparé avec logs, traçabilité, supervision humaine et garde-fous renforcés.
