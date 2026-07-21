# IA Coach Express 360

![License](https://img.shields.io/badge/license-MIT-blue.svg)

Prototype web statique pour analyser une candidature à partir d'une offre d'emploi, d'un CV, d'une lettre de motivation et d'un profil LinkedIn.

Le projet sert de première brique pour **Carrière Express 360**, une plateforme d'accompagnement à la recherche d'emploi adaptée aux candidats d'Afrique francophone.

## Promesse

Transformer une offre d'emploi en candidature ciblée, cohérente et prête à améliorer avant l'envoi.

## Ce que fait le prototype

- analyse le texte d'une offre d'emploi ;
- importe une offre, une lettre ou un profil LinkedIn depuis PDF, DOCX, TXT ou Markdown, et un CV depuis PDF, DOCX ou TXT ;
- détecte les mots-clés et le secteur probable ;
- analyse un CV seul pour vérifier sa structure, sa lisibilité ATS pédagogique et les signaux visibles ;
- compare le CV avec l'offre ;
- estime une compatibilité ATS pédagogique ;
- analyse la lettre de motivation ;
- analyse un résumé LinkedIn ;
- recherche des offres réelles avec le Radar Emploi & Stage, même avec un CV seul ;
- génère des recommandations prioritaires ;
- prépare des questions d'entretien ;
- exporte le rapport en Markdown.

## Limite importante

Ce prototype ne remplace pas un coach humain et ne doit jamais inventer une compétence, une expérience, un diplôme ou un résultat. Il aide seulement le candidat à mieux présenter les éléments réels de son parcours.

## Import de fichiers

Chaque zone d'analyse accepte maintenant un fichier ou une saisie manuelle :

- PDF texte ;
- DOCX récent ;
- TXT ou Markdown.

Pour les champs qui attendent un CV, Markdown n'est plus proposé dans l'interface : le moteur accepte surtout PDF, DOCX ou TXT, puis vérifie que le document ressemble vraiment à un CV avant de lancer le score.

Les fichiers sont lus dans le navigateur, puis le texte extrait est placé dans le champ correspondant avant l'analyse. Les anciens fichiers `.doc` ne sont pas encore supportés : il faut les enregistrer en `.docx` ou en PDF. Les PDF scannés comme des images peuvent produire un texte vide ou incomplet, car l'OCR n'est pas encore intégré.

Les lecteurs PDF/DOCX sont chargés côté navigateur via CDN dans cette version statique du prototype.

## Analyse du CV

Le module **Analyse du CV** accepte un CV importé en PDF, DOCX, TXT ou collé manuellement. Le navigateur extrait d'abord le texte du document, puis le moteur vérifie que le contenu ressemble réellement à un CV avant d'analyser ce texte.

Si le fichier ressemble plutôt à un rapport, une note de recherche, un support de formation ou un document Markdown long, l'analyse est bloquée pour éviter un score trompeur.

Cette analyse CV seul ne mesure pas la correspondance avec une offre précise. Elle vérifie plutôt :

- la présence des rubriques clés (contact, profil, expériences, formation, compétences) ;
- un référentiel pondéré inspiré du rapport de recherche : ciblage, parseabilité ATS, preuves d'impact, compétences, chronologie, crédibilité et hygiène des données ;
- la lisibilité ATS pédagogique ;
- les critères issus du programme vidéo CV : titre ciblé, coordonnées utiles, expériences datées, verbes d'action, preuves chiffrées, langues avec niveau et centres d'intérêt contextualisés ;
- la longueur du CV ;
- les domaines, compétences et mots-clés visibles ;
- les actions prioritaires pour rendre le CV plus clair.

Pour savoir si un CV correspond à une offre réelle, il faut ensuite utiliser l'analyse candidature complète avec l'offre d'emploi.

## Radar Emploi & Stage

Le Radar peut fonctionner de deux façons :

- avec une localisation, une langue d'offres, un domaine/métier, un niveau et un secteur ;
- avec un CV seul : le prototype extrait le texte du CV, détecte des domaines probables, des compétences visibles et un secteur probable, puis recherche des offres réelles dans les sources connectées.

Ce mode sert surtout aux candidatures spontanées ou aux candidats qui veulent savoir où chercher avant d'avoir une offre précise. Il ne remplace pas l'analyse complète d'une candidature : dès qu'une vraie offre existe, le score doit rester calculé par rapport à cette offre.

### Recherche web d'offres

Le positionnement cible du Radar est un moteur de veille d'offres, pas une connexion à LinkedIn. Il ne doit pas demander de mot de passe, ne doit pas automatiser un compte utilisateur et doit toujours renvoyer vers la source d'origine de l'offre.

Dans la version actuelle, le Radar interroge des sources publiques accessibles sans compte (Remotive et Arbeitnow), filtre les annonces par pertinence avec le CV, puis applique les critères de localisation et de langue renseignés par l'utilisateur. Une offre située hors de la zone demandée ou détectée dans une autre langue n'est pas affichée. Si aucune offre suffisamment pertinente n'est trouvée pour le CV, la localisation et la langue, l'interface affiche un message d'absence de résultat.

Seuls des mots-clés génériques dérivés du profil (domaine, compétences, localisation) sont envoyés à Remotive comme terme de recherche ; Arbeitnow est interrogé sans aucune donnée liée au candidat. Le texte complet du CV n'est jamais transmis à un service tiers.

La prochaine étape produit consiste à brancher des sources locales/régionales autorisées, par exemple des jobboards Afrique francophone ou des flux partenaires, puis à renforcer la vérification active des liens et la couverture géographique.

## Logique d'évaluation

Point central : dans l'analyse candidature complète, l'application ne dit jamais "ce CV est bon" de façon générale. Elle dit plutôt "ce CV est adapté ou non à cette offre précise". Le nouveau module Analyse du CV fait seulement une lecture autonome de structure, lisibilité et signaux visibles ; il ne remplace pas la comparaison avec une offre.

L'évaluation croise cinq éléments :

1. l'offre d'emploi (missions, compétences, mots-clés, secteur) ;
2. le CV (compétences visibles, structure, compatibilité ATS pédagogique) ;
3. la lettre de motivation (personnalisation, lien avec l'offre, absence de phrases génériques, ton sectoriel) ;
4. LinkedIn (cohérence avec l'offre **et** avec le CV) ;
5. des standards généraux de clarté, lisibilité et cohérence.

Règle produit : l'IA ne doit jamais inventer une compétence, une expérience, un diplôme ou un résultat, et chaque recommandation doit toujours être expliquée (jamais un score seul sans détail).

Le détail complet, avec la correspondance fonction par fonction dans `analysis-core.js` et les limites connues, est dans [EVALUATION-LOGIC.md](./EVALUATION-LOGIC.md).

Les enseignements extraits du module vidéo **1- LE CV** sont synthétisés dans [CV-VIDEO-LEARNINGS.md](./CV-VIDEO-LEARNINGS.md). Le référentiel issu du rapport de recherche est dans [CV-ANALYSIS-RESEARCH.md](./CV-ANALYSIS-RESEARCH.md).

## Lancer en local

```bash
npm start
```

Puis ouvrir :

```text
http://localhost:4273
```

## Thème clair / sombre

L'interface propose une bascule **Mode clair / Mode sombre** dans la barre du haut. Le mode clair utilise un fond blanc avec texte noir, tout en conservant le jaune CE 360 comme couleur de marque. Le choix est mémorisé dans le navigateur.

## Tester sur téléphone

**Option 1 — sans rien déployer, sur le même Wi-Fi :** `npm start` affiche aussi une adresse du type `http://192.168.x.x:4273` en plus de `localhost`. Ouvre cette adresse dans le navigateur du téléphone, à condition que l'ordinateur et le téléphone soient connectés au même réseau Wi-Fi (et que le pare-feu autorise les connexions entrantes sur le port 4273).

**Option 2 — via l'URL publique GitHub Pages :** une fois le déploiement automatique configuré (voir ci-dessous), l'app est accessible depuis n'importe quel téléphone, sur n'importe quel réseau, via l'URL `https://<utilisateur>.github.io/<repo>/`.

## Tester

```bash
npm run check
```

## Publier sur GitHub Pages

GitHub Pages sert le dossier `/docs`, qui est un miroir généré de `/public`.

**Déploiement automatique (recommandé) :** `.github/workflows/deploy-pages.yml` régénère et pousse `docs/` à chaque push sur `main` (après avoir vérifié que `npm run check` passe). Il suffit donc de pousser ses changements sur `main` — aucune étape manuelle supplémentaire n'est nécessaire une fois GitHub Pages activé une première fois.

Configuration à faire une seule fois sur GitHub :

- Repository → Settings → Pages
- Source : Deploy from a branch
- Branch : `main`
- Folder : `/docs`

**Déploiement manuel (si besoin)** :

```bash
npm run build:pages
git add docs
git commit -m "chore: sync docs/"
git push
```

## Structure

```text
public/
  index.html          Interface du prototype
  styles.css          Styles responsives
  app.js              Interaction navigateur
  analysis-core.js    Moteur d'analyse partagé
scripts/
  serve.js            Serveur local statique
  build-pages.js      Copie public/ vers docs/
test/
  analysis.test.js    Tests Node
docs/
  Version publiée par GitHub Pages
```

## Prochaines améliorations

- ajouter un OCR pour les PDF scannés comme des images ;
- brancher une vraie API IA ;
- brancher des sources locales/régionales autorisées pour l'Afrique francophone ;
- ajouter une vérification active des liens d'offres avant affichage ;
- ajouter un historique local des candidatures ;
- permettre l'export PDF ;
- ajouter authentification et paiement ;
- créer un espace membre Carrière Express 360 ;
- affiner la détection de mots-clés avec une limite de mot (le matching actuel est une recherche de sous-chaîne et peut produire de faux positifs sur des termes courts) ;
- distinguer les critères obligatoires des critères souhaités dans l'offre (voir [EVALUATION-LOGIC.md](./EVALUATION-LOGIC.md)) ;
- ajouter un contrôle de cohérence globale offre-CV-lettre-LinkedIn en une seule passe (voir [EVALUATION-LOGIC.md](./EVALUATION-LOGIC.md)).

## Licence

MIT
