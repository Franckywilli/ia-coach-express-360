(function () {
  "use strict";

  var form = document.querySelector("[data-form]");
  var statusNode = document.querySelector("[data-status]");
  var reportNode = document.querySelector("[data-report]");
  var emptyNode = document.querySelector("[data-empty]");
  var sampleButton = document.querySelector("[data-sample]");
  var clearButton = document.querySelector("[data-clear]");
  var latestReport = null;

  var sampleData = {
    jobOffer:
      "Poste: Assistant projet ONG. Nous recherchons un profil capable d'appuyer la gestion de projet, le suivi budgetaire, la redaction de rapports, l'organisation d'activites terrain et la communication avec les beneficiaires. Maitrise d'Excel, francais excellent, anglais souhaite. Experience en association ou projet de developpement appreciee. Date limite: 30 aout.",
    cv:
      "Profil: jeune diplome en gestion de projet, experience de stage dans une association locale. Experiences: appui a l'organisation d'ateliers communautaires, collecte de donnees, redaction de comptes rendus, suivi des participants. Competences: Excel, Word, communication, organisation, francais, notions d'anglais. Formation: Licence en gestion.",
    letter:
      "Madame, Monsieur, je viens par la presente vous soumettre ma candidature. Je suis tres motive et dynamique. Votre organisation m'interesse beaucoup. Mon experience dans une association locale m'a permis de participer a des activites terrain et a la redaction de comptes rendus. Je souhaite mettre mes competences au service de votre equipe.",
    linkedIn:
      "Titre: Assistant projet junior. Infos: diplome en gestion, interesse par les projets de developpement, l'organisation d'activites terrain et la communication. Competences: Excel, organisation, communication, collecte de donnees, francais."
  };

  function field(name) {
    return form.querySelector("[data-field='" + name + "']");
  }

  function readInput() {
    return {
      jobOffer: field("jobOffer").value.trim(),
      cv: field("cv").value.trim(),
      letter: field("letter").value.trim(),
      linkedIn: field("linkedIn").value.trim()
    };
  }

  function setInput(data) {
    Object.keys(data).forEach(function (key) {
      field(key).value = data[key] || "";
    });
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function list(items) {
    if (!items || !items.length) return '<p class="muted">Aucun element detecte.</p>';
    return (
      "<ul>" +
      items
        .map(function (item) {
          return "<li>" + escapeHtml(item) + "</li>";
        })
        .join("") +
      "</ul>"
    );
  }

  function tags(items) {
    if (!items || !items.length) return '<span class="tag muted-tag">Aucun</span>';
    return items
      .map(function (item) {
        var label = item.term || item;
        return '<span class="tag">' + escapeHtml(label) + "</span>";
      })
      .join("");
  }

  function scoreClass(score) {
    if (score >= 78) return "strong";
    if (score >= 58) return "medium";
    return "weak";
  }

  function checkList(checks) {
    return (
      '<ul class="check-list">' +
      checks
        .map(function (check) {
          return (
            '<li class="' +
            (check.passed ? "ok" : "bad") +
            '"><span>' +
            (check.passed ? "✓" : "!") +
            "</span>" +
            escapeHtml(check.label) +
            "</li>"
          );
        })
        .join("") +
      "</ul>"
    );
  }

  function renderReport(report) {
    emptyNode.hidden = true;
    reportNode.hidden = false;
    reportNode.innerHTML =
      '<div class="report-hero ' +
      scoreClass(report.globalScore) +
      '">' +
      '<div class="score-orb"><strong>' +
      report.globalScore +
      "</strong><span>/100</span></div>" +
      "<div>" +
      '<p class="eyebrow">' +
      escapeHtml(report.job.sector.label) +
      "</p>" +
      "<h2>" +
      escapeHtml(report.verdict.title) +
      "</h2>" +
      "<p>Poste detecte: <strong>" +
      escapeHtml(report.job.title) +
      "</strong></p>" +
      '<button class="ghost-button" type="button" data-export>Exporter en Markdown</button>' +
      "</div>" +
      "</div>" +
      '<div class="section-card"><h3>Mots-cles de l\'offre</h3><div class="tags">' +
      tags(report.job.keywords.slice(0, 14)) +
      "</div></div>" +
      '<div class="metric-grid">' +
      metricCard("CV vs offre", report.cv.score, [
        "Presents: " + (report.cv.matchedKeywords.slice(0, 6).join(", ") || "aucun"),
        "Manquants: " + (report.cv.missingKeywords.slice(0, 6).join(", ") || "aucun")
      ]) +
      metricCard("Lettre", report.letter.score, [
        "Mots-cles presents: " + (report.letter.matchedKeywords.slice(0, 5).join(", ") || "aucun"),
        "Signaux generiques: " + (report.letter.genericSignals.join(", ") || "aucun")
      ]) +
      metricCard("LinkedIn", report.linkedIn.score, [
        "Mots-cles presents: " + (report.linkedIn.matchedKeywords.slice(0, 5).join(", ") || "aucun"),
        "A renforcer: " + (report.linkedIn.missingKeywords.slice(0, 5).join(", ") || "aucun"),
        "Competences du CV a reprendre: " + (report.linkedIn.cvSkillsMissing.slice(0, 4).join(", ") || "aucune")
      ]) +
      metricCard("ATS pedagogique", report.cv.ats.score, [report.cv.ats.note]) +
      "</div>" +
      '<div class="section-card"><h3>Controle ATS simplifie</h3>' +
      checkList(report.cv.ats.checks) +
      "</div>" +
      '<div class="section-card"><h3>Actions prioritaires</h3>' +
      list(report.priorityActions) +
      "</div>" +
      '<div class="section-card"><h3>Preparation entretien</h3>' +
      "<p>" +
      escapeHtml(report.interview.pitch) +
      "</p>" +
      list(report.interview.questions.concat(report.interview.sensitivePoints)) +
      "</div>" +
      '<div class="section-card"><h3>Questions a poser au recruteur</h3>' +
      list(report.interview.candidateQuestions) +
      "</div>" +
      '<div class="section-card warning"><h3>Limite importante</h3><p>' +
      escapeHtml(report.safetyNote) +
      "</p></div>";
  }

  function metricCard(title, score, lines) {
    return (
      '<article class="metric-card ' +
      scoreClass(score) +
      '"><div><h3>' +
      escapeHtml(title) +
      "</h3><strong>" +
      score +
      "/100</strong></div>" +
      list(lines) +
      "</article>"
    );
  }

  function validate(input) {
    if (!input.jobOffer || !input.cv) {
      return "Ajoute au minimum une offre d'emploi et un CV.";
    }
    if (input.jobOffer.length < 80) {
      return "L'offre est trop courte pour une analyse utile.";
    }
    if (input.cv.length < 80) {
      return "Le CV est trop court pour une analyse utile.";
    }
    return "";
  }

  function downloadMarkdown(report) {
    var markdown = window.CareerCoach360.toMarkdown(report);
    var blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "rapport-ia-coach-express-360.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var input = readInput();
    var error = validate(input);
    if (error) {
      statusNode.textContent = error;
      statusNode.dataset.tone = "bad";
      return;
    }
    latestReport = window.CareerCoach360.analyzeApplication(input);
    renderReport(latestReport);
    statusNode.textContent = "Analyse terminee";
    statusNode.dataset.tone = "ok";
  });

  sampleButton.addEventListener("click", function () {
    setInput(sampleData);
    statusNode.textContent = "Exemple charge";
    statusNode.dataset.tone = "ok";
  });

  clearButton.addEventListener("click", function () {
    setInput({ jobOffer: "", cv: "", letter: "", linkedIn: "" });
    latestReport = null;
    reportNode.hidden = true;
    emptyNode.hidden = false;
    statusNode.textContent = "Prototype local";
    statusNode.dataset.tone = "";
  });

  reportNode.addEventListener("click", function (event) {
    if (event.target.matches("[data-export]") && latestReport) {
      downloadMarkdown(latestReport);
    }
  });
})();
