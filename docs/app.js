(function () {
  "use strict";

  var form = document.querySelector("[data-form]");
  var statusNode = document.querySelector("[data-status]");
  var reportNode = document.querySelector("[data-report]");
  var emptyNode = document.querySelector("[data-empty]");
  var sampleButton = document.querySelector("[data-sample]");
  var clearButton = document.querySelector("[data-clear]");
  var themeToggle = document.querySelector("[data-theme-toggle]");
  var themeToggleLabel = document.querySelector("[data-theme-toggle-label]");
  var fileInputs = Array.prototype.slice.call(document.querySelectorAll("[data-file-field]"));
  var latestReport = null;
  var scriptPromises = {};
  var THEME_STORAGE_KEY = "ce360-theme";

  var MAX_FILE_SIZE = 12 * 1024 * 1024;
  var PDFJS_SCRIPT = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js";
  var PDFJS_WORKER = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  var MAMMOTH_SCRIPT = "https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js";

  // Hashes epingles pour ces versions precises (sha384). PDFJS_WORKER est charge
  // en tant que Web Worker par pdf.js lui-meme : le constructeur Worker() ne
  // supporte pas l'attribut integrity, seuls les <script> ci-dessous en beneficient.
  var SCRIPT_INTEGRITY = {};
  SCRIPT_INTEGRITY[PDFJS_SCRIPT] = "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e";
  SCRIPT_INTEGRITY[MAMMOTH_SCRIPT] = "sha384-nFoSjZIoH3CCp8W639jJyQkuPHinJ2NHe7on1xvlUA7SuGfJAfvMldrsoAVm6ECz";

  var fieldLabels = {
    jobOffer: "offre",
    cv: "CV",
    letter: "lettre",
    linkedIn: "LinkedIn"
  };

  function storedTheme() {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY);
    } catch (error) {
      return "";
    }
  }

  function saveTheme(theme) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      // Le choix reste actif pour la session même si localStorage est indisponible.
    }
  }

  function applyTheme(theme) {
    var activeTheme = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = activeTheme;
    document.body.dataset.theme = activeTheme;
    if (themeToggle) {
      themeToggle.setAttribute("aria-pressed", activeTheme === "light" ? "true" : "false");
      themeToggle.setAttribute(
        "aria-label",
        activeTheme === "light" ? "Passer au mode sombre" : "Passer au mode clair"
      );
    }
    if (themeToggleLabel) {
      themeToggleLabel.textContent = activeTheme === "light" ? "Mode sombre" : "Mode clair";
    }
  }

  applyTheme(document.documentElement.dataset.theme || storedTheme() || "dark");

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var nextTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(nextTheme);
      saveTheme(nextTheme);
    });
  }

  var sampleData = {
    jobOffer:
      "Poste : Assistant projet ONG. Nous recherchons un profil capable d'appuyer la gestion de projet, le suivi budgétaire, la rédaction de rapports, l'organisation d'activités terrain et la communication avec les bénéficiaires. Maîtrise d'Excel, français excellent, anglais souhaité. Expérience en association ou projet de développement appréciée. Date limite : 30 août.",
    cv:
      "Profil : jeune diplômé en gestion de projet, expérience de stage dans une association locale. Expériences : appui à l'organisation d'ateliers communautaires, collecte de données, rédaction de comptes rendus, suivi des participants. Compétences : Excel, Word, communication, organisation, français, notions d'anglais. Formation : Licence en gestion.",
    letter:
      "Madame, Monsieur, je viens par la présente vous soumettre ma candidature. Je suis très motivé et dynamique. Votre organisation m'intéresse beaucoup. Mon expérience dans une association locale m'a permis de participer à des activités terrain et à la rédaction de comptes rendus. Je souhaite mettre mes compétences au service de votre équipe.",
    linkedIn:
      "Titre : Assistant projet junior. Infos : diplômé en gestion, intéressé par les projets de développement, l'organisation d'activités terrain et la communication. Compétences : Excel, organisation, communication, collecte de données, français."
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

  function fileStatus(name) {
    return document.querySelector("[data-file-status='" + name + "']");
  }

  function setFileStatus(name, message, tone) {
    var node = fileStatus(name);
    if (!node) return;
    node.textContent = message;
    node.dataset.tone = tone || "";
  }

  function resetFileStatuses() {
    fileInputs.forEach(function (input) {
      input.value = "";
      setFileStatus(input.getAttribute("data-file-field"), "Aucun fichier importé.", "");
    });
  }

  function cleanExtractedText(text) {
    return String(text || "")
      .replace(/\u0000/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .replace(/[ \t]{2,}/g, " ")
      .trim();
  }

  function extensionOf(file) {
    var match = String(file.name || "").toLowerCase().match(/\.([a-z0-9]+)$/);
    return match ? match[1] : "";
  }

  function loadScriptOnce(url, globalName) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (scriptPromises[url]) return scriptPromises[url];

    scriptPromises[url] = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = url;
      script.async = true;
      script.crossOrigin = "anonymous";
      if (SCRIPT_INTEGRITY[url]) {
        script.integrity = SCRIPT_INTEGRITY[url];
      }
      script.onload = function () {
        if (window[globalName]) resolve(window[globalName]);
        else {
          delete scriptPromises[url];
          reject(new Error("Le lecteur de fichier n'a pas été chargé correctement."));
        }
      };
      script.onerror = function () {
        delete scriptPromises[url];
        reject(new Error("Impossible de charger le lecteur de fichier. Vérifie la connexion Internet ou colle le texte manuellement."));
      };
      document.head.appendChild(script);
    });

    return scriptPromises[url];
  }

  async function extractPdfText(file) {
    var pdfjsLib = await loadScriptOnce(PDFJS_SCRIPT, "pdfjsLib");
    if (pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    }
    var data = new Uint8Array(await file.arrayBuffer());
    var pdf = await pdfjsLib.getDocument({ data: data }).promise;
    var pages = [];

    for (var pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      var page = await pdf.getPage(pageNumber);
      var content = await page.getTextContent();
      pages.push(
        content.items
          .map(function (item) {
            return item.str || "";
          })
          .join(" ")
      );
    }

    return cleanExtractedText(pages.join("\n\n"));
  }

  async function extractDocxText(file) {
    var mammoth = await loadScriptOnce(MAMMOTH_SCRIPT, "mammoth");
    var result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return cleanExtractedText(result.value);
  }

  async function readDocumentFile(file) {
    var extension = extensionOf(file);
    if (file.size > MAX_FILE_SIZE) {
      throw new Error("Fichier trop lourd. Limite actuelle : 12 Mo.");
    }
    if (extension === "pdf" || file.type === "application/pdf") {
      return extractPdfText(file);
    }
    if (extension === "docx" || file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      return extractDocxText(file);
    }
    if (extension === "doc") {
      throw new Error("Les anciens fichiers .doc ne sont pas encore lisibles. Enregistre le document en .docx ou PDF.");
    }
    if (["txt", "md", "markdown"].indexOf(extension) !== -1 || /^text\//.test(file.type || "")) {
      return cleanExtractedText(await file.text());
    }
    throw new Error("Format non pris en charge. Utilise PDF, DOCX, TXT ou colle le texte manuellement.");
  }

  function assessCvText(text) {
    return window.CareerCoach360.assessCvDocument(text);
  }

  function ensureCvTextLooksLikeCv(text) {
    var assessment = assessCvText(text);
    if (!assessment.isLikelyCv) {
      throw new Error(assessment.message);
    }
    return assessment;
  }

  function importFileIntoField(input) {
    var target = input.getAttribute("data-file-field");
    var file = input.files && input.files[0];
    if (!file) return;

    setFileStatus(target, "Lecture de " + file.name + "…", "");
    statusNode.textContent = "Lecture du fichier " + file.name + "…";
    statusNode.dataset.tone = "";

    readDocumentFile(file)
      .then(function (text) {
        if (text.length < 30) {
          throw new Error("Le texte extrait est trop court. Le fichier est peut-être scanné en image ou mal exporté.");
        }
        if (target === "cv") {
          ensureCvTextLooksLikeCv(text);
        }
        field(target).value = text;
        setFileStatus(target, "Texte extrait : " + text.length + " caractères depuis " + file.name + ".", "ok");
        statusNode.textContent = "Fichier " + fieldLabels[target] + " importé.";
        statusNode.dataset.tone = "ok";
      })
      .catch(function (error) {
        setFileStatus(target, error.message, "bad");
        statusNode.textContent = error.message;
        statusNode.dataset.tone = "bad";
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
    if (!items || !items.length) return '<p class="muted">Aucun élément détecté.</p>';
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
      '<div class="score-tile"><strong>' +
      report.globalScore +
      "</strong><span>Score global /100</span></div>" +
      "<div>" +
      '<p class="eyebrow">' +
      escapeHtml(report.job.sector.label) +
      "</p>" +
      "<h2>" +
      escapeHtml(report.verdict.title) +
      "</h2>" +
      '<div class="report-actions"><p>Poste détecté : <strong>' +
      escapeHtml(report.job.title) +
      "</strong></p>" +
      '<button class="ghost-button" type="button" data-export>Exporter en Markdown</button>' +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="section-card"><h3>Mots-clés de l\'offre</h3><div class="tags">' +
      tags(report.job.keywords.slice(0, 14)) +
      "</div></div>" +
      '<div class="metric-grid">' +
      metricCard("CV vs offre", report.cv.score, [
        "Présents : " + (report.cv.matchedKeywords.slice(0, 6).join(", ") || "aucun"),
        "Manquants : " + (report.cv.missingKeywords.slice(0, 6).join(", ") || "aucun")
      ]) +
      metricCard("Lettre", report.letter.score, [
        "Mots-clés présents : " + (report.letter.matchedKeywords.slice(0, 5).join(", ") || "aucun"),
        "Signaux génériques : " + (report.letter.genericSignals.join(", ") || "aucun")
      ]) +
      metricCard("LinkedIn", report.linkedIn.score, [
        "Mots-clés présents : " + (report.linkedIn.matchedKeywords.slice(0, 5).join(", ") || "aucun"),
        "À renforcer : " + (report.linkedIn.missingKeywords.slice(0, 5).join(", ") || "aucun"),
        "Compétences du CV à reprendre : " + (report.linkedIn.cvSkillsMissing.slice(0, 4).join(", ") || "aucune")
      ]) +
      metricCard("ATS pédagogique", report.cv.ats.score, [report.cv.ats.note]) +
      "</div>" +
      '<div class="section-card"><h3>Contrôle ATS simplifié</h3>' +
      checkList(report.cv.ats.checks) +
      "</div>" +
      '<div class="section-card"><h3>Actions prioritaires</h3>' +
      list(report.priorityActions) +
      "</div>" +
      '<div class="section-card"><h3>Préparation entretien</h3>' +
      "<p>" +
      escapeHtml(report.interview.pitch) +
      "</p>" +
      list(report.interview.questions.concat(report.interview.sensitivePoints)) +
      "</div>" +
      '<div class="section-card"><h3>Questions à poser au recruteur</h3>' +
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
    var cvAssessment = assessCvText(input.cv);
    if (!cvAssessment.isLikelyCv) {
      return cvAssessment.message;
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
    statusNode.textContent = "Analyse terminée";
    statusNode.dataset.tone = "ok";
  });

  sampleButton.addEventListener("click", function () {
    setInput(sampleData);
    resetFileStatuses();
    statusNode.textContent = "Exemple chargé";
    statusNode.dataset.tone = "ok";
  });

  clearButton.addEventListener("click", function () {
    setInput({ jobOffer: "", cv: "", letter: "", linkedIn: "" });
    resetFileStatuses();
    latestReport = null;
    reportNode.hidden = true;
    emptyNode.hidden = false;
    statusNode.textContent = "Studio local";
    statusNode.dataset.tone = "";
  });

  fileInputs.forEach(function (input) {
    input.addEventListener("change", function () {
      importFileIntoField(input);
    });
  });

  reportNode.addEventListener("click", function (event) {
    if (event.target.matches("[data-export]") && latestReport) {
      downloadMarkdown(latestReport);
    }
  });

  var radarForm = document.querySelector("[data-radar-form]");
  var radarStatus = document.querySelector("[data-radar-status]");
  var radarEmpty = document.querySelector("[data-radar-empty]");
  var radarReport = document.querySelector("[data-radar-report]");
  var radarCvFileInput = document.querySelector("[data-radar-cv-file]");
  var radarCvStatus = document.querySelector("[data-radar-cv-status]");
  var cvAnalysisFileInput = document.querySelector("[data-cv-analysis-file]");
  var cvAnalysisText = document.querySelector("[data-cv-analysis-text]");
  var cvAnalysisFileStatus = document.querySelector("[data-cv-analysis-file-status]");
  var cvAnalysisStatus = document.querySelector("[data-cv-analysis-status]");
  var cvAnalysisSubmit = document.querySelector("[data-cv-analysis-submit]");
  var cvAnalysisReport = document.querySelector("[data-cv-analysis-report]");
  var currentRadarSearch = 0;

  function radarField(name) {
    return radarForm.querySelector("[data-radar-field='" + name + "']");
  }

  function readRadarInput() {
    return {
      cvText: radarField("cvText").value.trim(),
      location: radarField("location").value.trim(),
      language: radarField("language").value,
      domain: radarField("domain").value.trim(),
      level: radarField("level").value,
      sector: radarField("sector").value,
      opportunityType: radarField("opportunityType").value
    };
  }

  function validateRadarInput(input) {
    if (!input.domain && input.cvText.length < 80) {
      return "Ajoute un domaine/métier ou importe ton CV dans le Radar.";
    }
    if (input.cvText.length >= 80 && !assessCvText(input.cvText).isLikelyCv) {
      return assessCvText(input.cvText).message;
    }
    return "";
  }

  function setRadarCvStatus(message, tone) {
    if (!radarCvStatus) return;
    radarCvStatus.textContent = message;
    radarCvStatus.dataset.tone = tone || "";
  }

  function importRadarCv(input) {
    var file = input.files && input.files[0];
    if (!file) return;

    setRadarCvStatus("Lecture de " + file.name + "…", "");
    radarStatus.textContent = "Lecture du CV pour le Radar…";
    radarStatus.dataset.tone = "";

    readDocumentFile(file)
      .then(function (text) {
        if (text.length < 30) {
          throw new Error("Le texte extrait est trop court. Le fichier est peut-être scanné en image ou mal exporté.");
        }
        ensureCvTextLooksLikeCv(text);
        radarField("cvText").value = text;
        setRadarCvStatus("CV extrait : " + text.length + " caractères depuis " + file.name + ".", "ok");
        radarStatus.textContent = "CV Radar importé. Tu peux rechercher les offres.";
        radarStatus.dataset.tone = "ok";
      })
      .catch(function (error) {
        setRadarCvStatus(error.message, "bad");
        radarStatus.textContent = error.message;
        radarStatus.dataset.tone = "bad";
      });
  }

  function stripHtml(value) {
    var template = document.createElement("template");
    template.innerHTML = String(value || "");
    return (template.content.textContent || "").replace(/\s+/g, " ").trim();
  }

  function fetchJson(url) {
    var controller = new AbortController();
    var timeout = window.setTimeout(function () {
      controller.abort();
    }, 12000);
    return fetch(url, { signal: controller.signal })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Réponse " + response.status);
        }
        return response.json();
      })
      .finally(function () {
        window.clearTimeout(timeout);
      });
  }

  function normalizeRemotiveJob(job) {
    return {
      id: "remotive:" + job.id,
      source: "Remotive",
      sourceReliability: 82,
      title: job.title || "Offre sans titre",
      company: job.company_name || "Organisation non précisée",
      location: job.candidate_required_location || "Remote",
      type: job.job_type || job.category || "",
      date: job.publication_date || "",
      url: job.url || "",
      description: stripHtml(job.description || "")
    };
  }

  function normalizeArbeitnowJob(job) {
    return {
      id: "arbeitnow:" + (job.slug || job.url || job.title),
      source: "Arbeitnow",
      sourceReliability: 76,
      title: job.title || "Offre sans titre",
      company: job.company_name || "Organisation non précisée",
      location: job.location || (job.remote ? "Remote" : ""),
      type: (job.job_types || job.tags || []).join(", "),
      date: job.created_at ? new Date(job.created_at * 1000).toISOString() : "",
      url: job.url || "",
      description: stripHtml(job.description || "")
    };
  }

  async function searchRemotiveOffers(queries) {
    var offers = [];
    for (var index = 0; index < queries.length; index += 1) {
      var url = "https://remotive.com/api/remote-jobs?limit=20&search=" + encodeURIComponent(queries[index]);
      var data = await fetchJson(url);
      offers = offers.concat((data.jobs || []).map(normalizeRemotiveJob));
    }
    return offers;
  }

  async function searchArbeitnowOffers() {
    var data = await fetchJson("https://www.arbeitnow.com/api/job-board-api");
    return (data.data || []).map(normalizeArbeitnowJob);
  }

  function dedupeOffers(offers) {
    var seen = {};
    return offers.filter(function (offer) {
      var key = (offer.url || offer.source + ":" + offer.title + ":" + offer.company).toLowerCase();
      if (!key || seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  async function searchRealOffers(radar) {
    var queries = window.CareerCoach360.buildOfferSearchQueries(radar);
    var sourceErrors = [];
    var sourceResults = await Promise.allSettled([
      searchRemotiveOffers(queries),
      searchArbeitnowOffers()
    ]);
    var offers = [];

    sourceResults.forEach(function (result, index) {
      var sourceName = index === 0 ? "Remotive" : "Arbeitnow";
      if (result.status === "fulfilled") {
        offers = offers.concat(result.value);
      } else {
        sourceErrors.push(sourceName + " indisponible");
      }
    });

    var scoredOffers = dedupeOffers(offers)
      .map(function (offer) {
        var match = window.CareerCoach360.scoreSearchOffer(radar, offer);
        var criteria = window.CareerCoach360.offerMatchesSearchCriteria(radar, offer);
        return Object.assign({}, offer, {
          score: match.score,
          matchedTerms: match.matchedTerms,
          titleMatchedTerms: match.titleMatchedTerms,
          locationMatched: criteria.locationMatched,
          languageMatched: criteria.languageMatched,
          detectedLanguage: criteria.detectedLanguage
        });
      })
      .filter(function (offer) {
        return (
          /^https?:\/\//i.test(offer.url || "") &&
          offer.locationMatched &&
          offer.languageMatched &&
          offer.score >= 50 &&
          (offer.titleMatchedTerms.length > 0 || offer.matchedTerms.length >= 2)
        );
      })
      .sort(function (a, b) {
        return b.score - a.score || Date.parse(b.date || 0) - Date.parse(a.date || 0);
      })
      .slice(0, 10);

    return {
      offers: scoredOffers,
      queries: queries,
      sourceErrors: sourceErrors,
      filters: radar.search || {},
      sources: ["Remotive", "Arbeitnow"]
    };
  }

  function formatOfferDate(value) {
    if (!value) return "Date non précisée";
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date non précisée";
    return date.toLocaleDateString("fr-FR", { year: "numeric", month: "short", day: "numeric" });
  }

  function renderOfferList(offers) {
    if (!offers.length) {
      return (
        '<div class="section-card warning"><h3>Aucune offre trouvée</h3><p>' +
        "Je n'ai pas trouvé d'offres réelles suffisamment pertinentes pour ce CV avec la localisation et la langue demandées. " +
        "Ce résultat ne signifie pas qu'il n'existe aucune offre sur Internet : seulement que les sources vérifiées du Radar n'ont rien retourné d'exploitable pour ce profil et ces critères." +
        "</p></div>"
      );
    }
    return (
      '<div class="section-card"><h3>Offres réelles trouvées</h3><div class="real-offer-list">' +
      offers
        .map(function (offer) {
          return (
            '<article class="real-offer-card"><div><p class="eyebrow">' +
            escapeHtml(offer.source) +
            "</p><h4>" +
            escapeHtml(offer.title) +
            "</h4><p>" +
            escapeHtml(offer.company) +
            " · " +
            escapeHtml(offer.location || "Localisation non précisée") +
            "</p><p class=\"muted\">Publié : " +
            escapeHtml(formatOfferDate(offer.date)) +
            " · Score Radar : " +
            offer.score +
            "/100</p><div class=\"tags\">" +
            tags(offer.matchedTerms) +
            '</div></div><a class="ghost-button offer-link" href="' +
            escapeHtml(offer.url) +
            '" target="_blank" rel="noopener noreferrer">Voir l\'offre</a></article>'
          );
        })
        .join("") +
      "</div></div>"
    );
  }

  function renderSearchSourceNote(radar, searchResult) {
    var errors = searchResult.sourceErrors && searchResult.sourceErrors.length
      ? " Sources indisponibles : " + searchResult.sourceErrors.join(", ") + "."
      : "";
    var filters = searchResult.filters || {};
    var filterText = [
      filters.location ? "localisation : " + filters.location : "",
      filters.languageLabel ? "langue : " + filters.languageLabel : ""
    ].filter(Boolean).join(" · ");
    return (
      '<div class="section-card warning"><h3>Sources vérifiées</h3><p>' +
      "Sources interrogées : " +
      escapeHtml((searchResult.sources || []).join(", ")) +
      ". " +
      escapeHtml(radar.automationNote) +
      (filterText ? " Filtres appliqués : " + escapeHtml(filterText) + "." : "") +
      escapeHtml(errors) +
      "</p></div>"
    );
  }

  function renderInferredRadarProfile(radar) {
    if (!radar.inferredFromCv) return "";
    var profile = radar.inferredProfile || {};
    var search = radar.search || {};
    var details = [];
    if (profile.domain) details.push("Domaine proposé : " + profile.domain);
    if (radar.sectorInferredFromCv) details.push("Secteur détecté : " + radar.sector.label);
    if (search.location) details.push("Zone ciblée : " + search.location);
    if (search.languageLabel) details.push("Langue : " + search.languageLabel);
    return (
      '<div class="section-card"><h3>Profil détecté depuis le CV</h3><p class="muted">' +
      escapeHtml(details.join(" · ") || "Le Radar a utilisé les signaux visibles dans le CV.") +
      '</p><div class="tags">' +
      tags((profile.domains || []).concat(profile.skills || [], profile.keywords || []).slice(0, 12)) +
      "</div></div>"
    );
  }

  function renderRadarLoading(radar) {
    radarEmpty.hidden = true;
    radarReport.hidden = false;
    radarReport.innerHTML =
      renderInferredRadarProfile(radar) +
      '<div class="section-card"><h3>Recherche des offres en cours</h3><p class="muted">Le Radar interroge les sources publiques connectées et filtre les résultats pour ne garder que les liens exploitables.</p></div>';
  }

  function renderRadarReport(radar, searchResult) {
    radarEmpty.hidden = true;
    radarReport.hidden = false;
    radarReport.innerHTML =
      renderInferredRadarProfile(radar) +
      renderOfferList(searchResult.offers || []) +
      renderSearchSourceNote(radar, searchResult);
  }

  radarForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    var searchId = currentRadarSearch + 1;
    currentRadarSearch = searchId;
    var input = readRadarInput();
    var error = validateRadarInput(input);
    if (error) {
      radarStatus.textContent = error;
      radarStatus.dataset.tone = "bad";
      return;
    }
    var radar = window.CareerCoach360.buildOpportunityRadar(input);
    renderRadarLoading(radar);
    radarStatus.textContent = "Analyse du CV terminée. Recherche d'offres réelles en cours...";
    radarStatus.dataset.tone = "";

    try {
      var searchResult = await searchRealOffers(radar);
      if (searchId !== currentRadarSearch) return;
      renderRadarReport(radar, searchResult);
      radarStatus.textContent = searchResult.offers.length
        ? searchResult.offers.length + " offre(s) réelle(s) trouvée(s)."
        : "Aucune offre trouvée pour ce CV, cette localisation et cette langue.";
      radarStatus.dataset.tone = searchResult.offers.length ? "ok" : "bad";
    } catch (error) {
      if (searchId !== currentRadarSearch) return;
      radarReport.innerHTML =
        renderInferredRadarProfile(radar) +
        '<div class="section-card warning"><h3>Recherche indisponible</h3><p>' +
        escapeHtml("Je n'ai pas pu interroger les sources d'offres pour le moment. Réessaie plus tard.") +
        "</p></div>";
      radarStatus.textContent = "Recherche d'offres indisponible.";
      radarStatus.dataset.tone = "bad";
    }
  });

  if (radarCvFileInput) {
    radarCvFileInput.addEventListener("change", function () {
      importRadarCv(radarCvFileInput);
    });
  }

  function setCvAnalysisStatus(message, tone) {
    if (!cvAnalysisStatus) return;
    cvAnalysisStatus.textContent = message;
    cvAnalysisStatus.dataset.tone = tone || "";
  }

  function setCvAnalysisFileStatus(message, tone) {
    if (!cvAnalysisFileStatus) return;
    cvAnalysisFileStatus.textContent = message;
    cvAnalysisFileStatus.dataset.tone = tone || "";
  }

  function importCvAnalysisFile(input) {
    var file = input.files && input.files[0];
    if (!file) return;

    setCvAnalysisFileStatus("Lecture de " + file.name + "…", "");
    setCvAnalysisStatus("Extraction du texte du CV…", "");

    readDocumentFile(file)
      .then(function (text) {
        if (text.length < 30) {
          throw new Error("Le texte extrait est trop court. Le CV est peut-être scanné en image ou mal exporté.");
        }
        ensureCvTextLooksLikeCv(text);
        cvAnalysisText.value = text;
        setCvAnalysisFileStatus("CV extrait : " + text.length + " caractères depuis " + file.name + ".", "ok");
        setCvAnalysisStatus("CV prêt pour l'analyse.", "ok");
      })
      .catch(function (error) {
        setCvAnalysisFileStatus(error.message, "bad");
        setCvAnalysisStatus(error.message, "bad");
      });
  }

  function renderCvRejectedReport(assessment, wordCount) {
    var negatives = assessment.negativeSignals && assessment.negativeSignals.length
      ? assessment.negativeSignals
      : ["Rubriques CV insuffisantes ou document trop éloigné d'un parcours candidat."];
    cvAnalysisReport.innerHTML =
      '<div class="cv-analysis-block warning"><h3>Document non reconnu comme CV</h3><p>' +
      escapeHtml(assessment.message) +
      '</p><p class="muted">Mots extraits : ' +
      wordCount +
      " · confiance CV : " +
      assessment.confidence +
      "/100</p></div>" +
      '<div class="cv-analysis-block"><h3>Pourquoi l\'analyse est bloquée</h3>' +
      list(negatives) +
      "</div>" +
      '<div class="cv-analysis-block"><h3>À importer à la place</h3>' +
      list([
        "Un CV réel en PDF texte, DOCX ou TXT.",
        "Un document avec contact, profil, expériences, formation et compétences.",
        "Si le CV est scanné, convertir le fichier en PDF texte ou coller manuellement le contenu."
      ]) +
      "</div>";
  }

  function renderCvAnalysisReport(analysis) {
    if (analysis.isLikelyCv === false) {
      renderCvRejectedReport(analysis.documentAssessment, analysis.wordCount);
      return;
    }
    var researchChecks = (analysis.researchCriteria || []).map(function (item) {
      return {
        passed: item.score >= 60,
        label: item.label + " : " + item.score + "/100 · poids " + item.weight + "%"
      };
    });
    cvAnalysisReport.innerHTML =
      '<div class="report-hero ' +
      scoreClass(analysis.score) +
      '">' +
      '<div class="score-tile"><strong>' +
      analysis.score +
      "</strong><span>Score CV /100</span></div>" +
      "<div>" +
      '<p class="eyebrow">' +
      escapeHtml(analysis.sector.label) +
      "</p>" +
      "<h2>" +
      escapeHtml(analysis.verdict) +
      "</h2>" +
      '<p class="muted">Analyse basée sur ' +
      analysis.wordCount +
      " mots extraits. Domaine détecté : <strong>" +
      escapeHtml(analysis.suggestedDomain || "à préciser") +
      "</strong>.</p>" +
      "</div></div>" +
      '<div class="metric-grid">' +
      metricCard("Structure", analysis.structureScore, [
        "Rubriques visibles : " + analysis.sections.filter(function (item) { return item.passed; }).length + "/" + analysis.sections.length
      ]) +
      metricCard("ATS pédagogique", analysis.ats.score, [analysis.ats.note]) +
      metricCard("Longueur", analysis.lengthScore, [analysis.wordCount + " mots détectés"]) +
      metricCard("Signaux métier", analysis.signalScore, [
        "Compétences : " + (analysis.skills.slice(0, 5).join(", ") || "à préciser")
      ]) +
      "</div>" +
      '<div class="cv-analysis-block"><h3>Rubriques et lisibilité</h3>' +
      checkList(analysis.sections.concat(analysis.ats.checks)) +
      "</div>" +
      '<div class="cv-analysis-block"><h3>Référentiel de recherche pondéré</h3>' +
      checkList(researchChecks) +
      "</div>" +
      '<div class="cv-analysis-block"><h3>Critères issus du programme CV</h3>' +
      checkList(analysis.programChecks || []) +
      "</div>" +
      '<div class="cv-analysis-block"><h3>Compétences et mots-clés visibles</h3><div class="tags">' +
      tags(analysis.domains.concat(analysis.skills, analysis.keywords).slice(0, 16)) +
      "</div></div>" +
      '<div class="cv-analysis-block"><h3>Actions prioritaires</h3>' +
      list(analysis.recommendations) +
      "</div>" +
      '<div class="cv-analysis-block warning"><h3>Limite importante</h3><p>' +
      escapeHtml(analysis.note) +
      "</p></div>";
  }

  function analyzeCvOnly() {
    var text = (cvAnalysisText && cvAnalysisText.value.trim()) || "";
    if (text.length < 80) {
      setCvAnalysisStatus("Importe ou colle un CV plus complet avant l'analyse.", "bad");
      return;
    }
    var assessment = assessCvText(text);
    if (!assessment.isLikelyCv) {
      renderCvRejectedReport(assessment, text.split(/\s+/).filter(Boolean).length);
      setCvAnalysisStatus("Analyse bloquée : le document importé ne ressemble pas à un CV.", "bad");
      return;
    }
    var analysis = window.CareerCoach360.analyzeStandaloneCv(text);
    renderCvAnalysisReport(analysis);
    setCvAnalysisStatus("Analyse du CV terminée.", "ok");
  }

  if (cvAnalysisFileInput) {
    cvAnalysisFileInput.addEventListener("change", function () {
      importCvAnalysisFile(cvAnalysisFileInput);
    });
  }

  if (cvAnalysisSubmit) {
    cvAnalysisSubmit.addEventListener("click", analyzeCvOnly);
  }
})();
