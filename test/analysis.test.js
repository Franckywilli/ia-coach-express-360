"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  analyzeApplication,
  analyzeJob,
  toMarkdown,
  topKeywords,
  buildOpportunityRadar,
  buildOfferSearchQueries,
  scoreSearchOffer,
  offerMatchesSearchCriteria,
  assessCvDocument,
  analyzeStandaloneCv,
  scoreOpportunity
} = require("../public/analysis-core");

const fixture = {
  jobOffer:
    "Poste: Assistant projet ONG. Missions: gestion de projet, suivi budgetaire, redaction de rapports, activites terrain, communication beneficiaires. Competences: Excel, organisation, francais, anglais.",
  cv:
    "Profil assistant projet junior. Experience en association locale avec organisation d'ateliers terrain, collecte de donnees, redaction de comptes rendus. Competences: Excel, Word, communication, organisation, francais.",
  letter:
    "Madame, Monsieur, votre projet ONG m'interesse. Mon experience en association locale m'a permis d'organiser des ateliers terrain, de collecter des donnees et de rediger des comptes rendus. Je souhaite contribuer a vos missions de gestion de projet.",
  linkedIn:
    "Assistant projet junior. Diplome en gestion. Experience associative, activites terrain, communication, Excel, organisation, collecte de donnees."
};

test("extracts useful keywords from a job offer", () => {
  const keywords = topKeywords(fixture.jobOffer, 12).map((item) => item.term);
  assert.ok(keywords.includes("assistant"));
  assert.ok(keywords.includes("projet"));
  assert.ok(keywords.includes("gestion"));
});

test("detects the sector from the offer", () => {
  const job = analyzeJob(fixture.jobOffer);
  assert.equal(job.sector.id, "ong");
  assert.equal(job.title.includes("Assistant projet ONG"), true);
  assert.ok(job.technicalSkills.includes("excel"));
});

test("extracts a clean job title from a single-paragraph offer", () => {
  const job = analyzeJob(fixture.jobOffer);
  assert.equal(job.title, "Assistant projet ONG");
});

test("produces a complete application report", () => {
  const report = analyzeApplication(fixture);
  assert.ok(report.globalScore > 40);
  assert.ok(report.cv.ats.score > 0);
  assert.ok(report.priorityActions.length > 0);
  assert.ok(report.interview.questions.length > 0);
});

test("exports the report as markdown", () => {
  const report = analyzeApplication(fixture);
  const markdown = toMarkdown(report);
  assert.match(markdown, /Rapport IA Coach Express 360/);
  assert.match(markdown, /Actions prioritaires/);
  assert.match(markdown, /Préparation entretien/);
  assert.match(markdown, /Questions à poser au recruteur/);
});

test("linkedin analysis checks coherence against the cv, not only the offer", () => {
  const report = analyzeApplication({
    jobOffer: fixture.jobOffer,
    cv: fixture.cv,
    letter: "",
    linkedIn: "Assistant projet junior interesse par le developpement."
  });
  assert.ok(Array.isArray(report.linkedIn.cvSkillsAligned));
  assert.ok(Array.isArray(report.linkedIn.cvSkillsMissing));
  assert.ok(report.linkedIn.cvSkillsMissing.length > 0);
});

test("letter recommendations adapt to the international/remote sector", () => {
  const report = analyzeApplication({
    jobOffer:
      "Poste: Coordinateur remote. Environnement international, anglais courant exige, teletravail complet, coordination a distance avec des equipes basees a l'etranger.",
    cv:
      "Experience en coordination internationale, anglais courant, travail a distance avec des equipes basees dans plusieurs pays. Competences: anglais, coordination, autonomie.",
    letter:
      "Madame, Monsieur, votre organisation internationale m'interesse pour ce poste en teletravail. Mon experience de coordination a distance et mon anglais courant me permettent de contribuer efficacement des le premier jour.",
    linkedIn: ""
  });
  assert.equal(report.job.sector.id, "remote");
  assert.ok(report.letter.recommendations.some((tip) => /anglais|distance|multiculturel/i.test(tip)));
});

test("builds an opportunity radar with keywords, queries, platforms and organizations", () => {
  const radar = buildOpportunityRadar({
    location: "Ouagadougou, Burkina Faso",
    domain: "gestion de projet",
    level: "Junior (0-2 ans)",
    sector: "ong",
    opportunityType: "Stage"
  });
  assert.equal(radar.sector.id, "ong");
  assert.ok(radar.keywords.length > 0);
  assert.ok(radar.googleQueries.length > 0);
  assert.ok(radar.googleQueries.some((query) => query.includes("reliefweb.int")));
  assert.ok(radar.platforms.length > 0);
  assert.ok(radar.organizationsToWatch.length > 0);
  assert.match(radar.automationNote, /offres réelles|sources publiques connectées/);
  assert.match(radar.automationNote, /sans connexion à LinkedIn|sans mot de passe/);
  assert.match(radar.automationNote, /source d'origine/);
});

test("builds an opportunity radar profile from a cv when no domain is provided", () => {
  const radar = buildOpportunityRadar({
    cvText: fixture.cv,
    location: "Ouagadougou, Burkina Faso",
    level: "Junior (0-2 ans)",
    sector: "general",
    opportunityType: "Stage"
  });
  assert.equal(radar.inferredFromCv, true);
  assert.ok(radar.inferredProfile.domain.length > 0);
  assert.ok(radar.inferredProfile.domains.length <= 5);
  assert.ok(radar.inferredProfile.domain.length <= 45);
  assert.ok(radar.keywords.length > 0);
  assert.ok(radar.googleQueries.length > 0);
  assert.ok(
    radar.keywords.some((keyword) => /projet|communication|excel|organisation/i.test(keyword))
  );
});

test("analyzes a standalone cv without requiring a job offer", () => {
  const analysis = analyzeStandaloneCv(
    "Contact : raissa@example.com +226 70 00 00 00. PROFIL PROFESSIONNEL Assistante administrative. " +
      "Expériences : accueil client, gestion administrative, vente et comptabilité courante. " +
      "Formation : Licence en Lettres Modernes. Compétences : Excel, Word, communication, français, anglais."
  );
  assert.ok(analysis.score >= 0 && analysis.score <= 100);
  assert.ok(analysis.sections.length > 0);
  assert.ok(analysis.programChecks.length > 0);
  assert.equal(
    analysis.researchCriteria.reduce((total, criterion) => total + criterion.weight, 0),
    100
  );
  assert.ok(analysis.researchCriteria.some((criterion) => /Parseabilité ATS/i.test(criterion.label)));
  assert.ok(analysis.sections.some((section) => section.passed));
  assert.ok(analysis.programChecks.some((section) => /coordonnées utiles/i.test(section.label)));
  assert.ok(analysis.ats.score > 0);
  assert.ok(analysis.skills.length > 0 || analysis.keywords.length > 0);
  assert.ok(analysis.recommendations.length > 0);
  assert.match(analysis.note, /offre précise/);
});

test("rejects a research markdown report as a standalone cv", () => {
  const reportText = [
    "# Synthèse de recherche CV",
    "Un excellent CV aujourd'hui n'est pas seulement un document de candidature.",
    "## Sources officielles",
    "France Travail, Europass et plusieurs rapports convergent sur quatre invariants.",
    "## Pondération proposée",
    "| Critère | Poids | Source |",
    "|---|---:|---|",
    "| Parseabilité ATS | 15 | turn12search0 |",
    "## Architecture recommandée",
    "Le pipeline doit combiner API, OCR, benchmark et validation produit.",
    "## Roadmap",
    "Ajouter une analyse visuelle, des taxonomies et une couche de conformité."
  ].join("\n\n");

  const assessment = assessCvDocument(reportText);
  const analysis = analyzeStandaloneCv(reportText);
  assert.equal(assessment.isLikelyCv, false);
  assert.equal(analysis.isLikelyCv, false);
  assert.equal(analysis.score, 0);
  assert.match(analysis.verdict, /Document non reconnu/);
});

test("accepts a markdown-like document when it contains real cv sections", () => {
  const cvText = [
    "# Raissa B.",
    "Email : raissa@example.com · Téléphone : +226 70 00 00 00 · LinkedIn : linkedin.com/in/raissa",
    "## Profil professionnel",
    "Assistante administrative orientée relation client et gestion de dossiers.",
    "## Expériences",
    "2023-2025 : Assistante commerciale, accueil client, suivi administratif, vente et reporting.",
    "## Formation",
    "2022 : Licence en Lettres Modernes.",
    "## Compétences",
    "Excel, Word, communication, français C1, anglais B1, comptabilité courante."
  ].join("\n\n");

  const assessment = assessCvDocument(cvText);
  assert.equal(assessment.isLikelyCv, true);
  assert.equal(analyzeStandaloneCv(cvText).isLikelyCv, true);
});

test("standalone cv analysis flags sensitive personal information", () => {
  const analysis = analyzeStandaloneCv(
    "Contact : raissa@example.com. Profil professionnel assistante administrative. " +
      "Expériences : 2022 à 2024, gestion administrative, accueil client et communication. " +
      "Formation : Licence. Compétences : Excel, Word, français B2, anglais B1. " +
      "Nationalité : Burkinabè. Situation matrimoniale : célibataire."
  );
  const privacyCheck = analysis.programChecks.find((check) => /coordonnées utiles/i.test(check.label));
  const complianceCriterion = analysis.researchCriteria.find((criterion) => /hygiène des données/i.test(criterion.label));
  assert.equal(privacyCheck.passed, false);
  assert.ok(complianceCriterion.score < 100);
  assert.ok(analysis.recommendations.some((tip) => /informations personnelles/i.test(tip)));
});

test("builds internal offer search queries and scores real offer links", () => {
  const radar = buildOpportunityRadar({
    cvText:
      "Profil commercial administratif. Experience relation client, vente, gestion administrative, accueil, comptabilite courante, excel et communication.",
    opportunityType: "Stage",
    sector: "general",
    level: "Étudiant / stage"
  });
  const queries = buildOfferSearchQueries(radar);
  assert.ok(queries.some((query) => /commercial|sales|administr/i.test(query)));

  const relevant = scoreSearchOffer(radar, {
    source: "Remotive",
    sourceReliability: 82,
    title: "Administrative Sales Assistant",
    company: "Example Co",
    location: "Remote",
    type: "Full time",
    date: new Date().toISOString(),
    url: "https://example.com/job",
    description: "Customer service, sales administration, accounting and communication."
  });
  const irrelevant = scoreSearchOffer(radar, {
    source: "Remotive",
    sourceReliability: 82,
    title: "Senior Backend Developer",
    company: "Example Tech",
    location: "Remote",
    type: "Full time",
    date: new Date().toISOString(),
    url: "https://example.com/dev",
    description: "Build APIs in Go and Kubernetes."
  });
  assert.ok(relevant.score > irrelevant.score);
  assert.ok(relevant.matchedTerms.length > 0);
});

test("filters searched offers by requested location and language", () => {
  const radar = buildOpportunityRadar({
    cvText:
      "Profil assistant administratif. Experience en accueil, gestion administrative, vente, communication et comptabilite courante.",
    location: "Ouagadougou, Burkina Faso",
    language: "fr",
    opportunityType: "Emploi",
    sector: "general",
    level: "Junior (0-2 ans)"
  });
  assert.equal(radar.search.language, "fr");
  assert.ok(radar.search.locationAliases.some((alias) => /burkina/i.test(alias)));
  assert.ok(buildOfferSearchQueries(radar).some((query) => /Ouagadougou|Burkina Faso/i.test(query)));

  const localFrenchOffer = offerMatchesSearchCriteria(radar, {
    title: "Assistant administratif",
    company: "Entreprise locale",
    location: "Ouagadougou, Burkina Faso",
    type: "Temps plein",
    description:
      "Poste en gestion administrative, accueil client et comptabilite. Candidature en francais."
  });
  assert.equal(localFrenchOffer.locationMatched, true);
  assert.equal(localFrenchOffer.languageMatched, true);

  const remoteEnglishOffer = offerMatchesSearchCriteria(radar, {
    title: "Sales Assistant",
    company: "Remote Co",
    location: "Remote, United States",
    type: "Full time",
    description: "Customer service and sales responsibilities. Apply in English."
  });
  assert.equal(remoteEnglishOffer.locationMatched, false);
  assert.equal(remoteEnglishOffer.languageMatched, false);
});

test("falls back to a general sector when none is provided", () => {
  const radar = buildOpportunityRadar({ domain: "communication" });
  assert.equal(radar.sector.id, "general");
  assert.ok(radar.platforms.length > 0);
});

test("scores a manually added opportunity against the cv", () => {
  const result = scoreOpportunity(fixture.cv, fixture.jobOffer);
  assert.ok(result.score >= 0 && result.score <= 100);
  assert.equal(result.sector.id, "ong");
  assert.ok(Array.isArray(result.matchedKeywords));
  assert.ok(Array.isArray(result.missingKeywords));
});

test("does not require a motivation letter to run", () => {
  const report = analyzeApplication({
    jobOffer: fixture.jobOffer,
    cv: fixture.cv,
    letter: "",
    linkedIn: ""
  });
  assert.ok(report.cv.score >= 0);
  assert.ok(report.letter.score >= 0);
  assert.ok(report.linkedIn.score >= 0);
});
