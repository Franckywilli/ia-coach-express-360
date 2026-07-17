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
- affiner la detection de mots-cles avec une limite de mot (le matching actuel est une recherche de sous-chaine et peut produire de faux positifs sur des termes courts).

## Licence

MIT
