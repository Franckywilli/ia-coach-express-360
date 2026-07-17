# IA Coach Express 360

Prototype web statique pour analyser une candidature a partir d'une offre d'emploi, d'un CV, d'une lettre de motivation et d'un profil LinkedIn.

Le projet sert de premiere brique pour **Carriere Express 360**, une plateforme d'accompagnement a la recherche d'emploi adaptee aux candidats d'Afrique francophone.

## Promesse

Transformer une offre d'emploi en candidature ciblee, coherente et prete a ameliorer avant l'envoi.

## Ce que fait le prototype

- analyse le texte d'une offre d'emploi;
- detecte les mots-cles et le secteur probable;
- compare le CV avec l'offre;
- estime une compatibilite ATS pedagogique;
- analyse la lettre de motivation;
- analyse un resume LinkedIn;
- genere des recommandations prioritaires;
- prepare des questions d'entretien;
- exporte le rapport en Markdown.

## Limite importante

Ce prototype ne remplace pas un coach humain et ne doit jamais inventer une competence, une experience, un diplome ou un resultat. Il aide seulement le candidat a mieux presenter les elements reels de son parcours.

## Logique d'evaluation

Point central: l'application ne dit jamais "ce CV est bon" de facon generale, elle dit "ce CV est adapte ou non a cette offre precise". Chaque score (CV, lettre, LinkedIn) est calcule par rapport a l'offre analysee, jamais dans l'absolu.

L'evaluation croise cinq elements:

1. l'offre d'emploi (missions, competences, mots-cles, secteur);
2. le CV (competences visibles, structure, compatibilite ATS pedagogique);
3. la lettre de motivation (personnalisation, lien avec l'offre, absence de phrases generiques, ton sectoriel);
4. LinkedIn (coherence avec l'offre **et** avec le CV);
5. des standards generaux de clarte, lisibilite et coherence.

Regle produit: l'IA ne doit jamais inventer une competence, une experience, un diplome ou un resultat, et chaque recommandation doit toujours etre expliquee (jamais un score seul sans detail).

Le detail complet, avec la correspondance fonction par fonction dans `analysis-core.js` et les limites connues, est dans [EVALUATION-LOGIC.md](./EVALUATION-LOGIC.md).

## Lancer en local

```bash
npm start
```

Puis ouvrir:

```text
http://localhost:4273
```

## Tester

```bash
npm run check
```

## Publier sur GitHub Pages

GitHub Pages peut servir le dossier `/docs`.

```bash
npm run build:pages
```

Ensuite configurer GitHub Pages:

- Source: Deploy from a branch
- Branch: `main`
- Folder: `/docs`

## Structure

```text
public/
  index.html          Interface du prototype
  styles.css          Styles mobile-first
  app.js              Interaction navigateur
  analysis-core.js    Moteur d'analyse partage
scripts/
  serve.js            Serveur local statique
  build-pages.js      Copie public/ vers docs/
test/
  analysis.test.js    Tests Node
docs/
  Version publiee par GitHub Pages
```

## Prochaines ameliorations

- importer PDF/DOCX;
- brancher une vraie API IA;
- ajouter un historique local des candidatures;
- permettre l'export PDF;
- ajouter authentification et paiement;
- creer un espace membre Carriere Express 360;
- affiner la detection de mots-cles avec une limite de mot (le matching actuel est une recherche de sous-chaine et peut produire de faux positifs sur des termes courts);
- distinguer les criteres obligatoires des criteres souhaites dans l'offre (voir [EVALUATION-LOGIC.md](./EVALUATION-LOGIC.md));
- ajouter un controle de coherence globale offre-CV-lettre-LinkedIn en une seule passe (voir [EVALUATION-LOGIC.md](./EVALUATION-LOGIC.md)).

## Licence

MIT
