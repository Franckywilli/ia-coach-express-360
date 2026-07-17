"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeApplication, analyzeJob, toMarkdown, topKeywords } = require("../public/analysis-core");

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
  assert.match(markdown, /Preparation entretien/);
  assert.match(markdown, /Questions a poser au recruteur/);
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
