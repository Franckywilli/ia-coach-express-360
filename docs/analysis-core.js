(function (global) {
  "use strict";

  var STOPWORDS = [
    "afin", "ainsi", "alors", "avec", "avoir", "dans", "des", "du", "elle", "elles",
    "entre", "etre", "faire", "leur", "leurs", "mais", "nous", "pour", "plus", "que",
    "qui", "sur", "une", "vous", "votre", "vos", "aux", "les", "est", "sont", "par",
    "son", "ses", "ces", "cette", "cet", "comme", "poste", "profil", "candidat",
    "candidature", "emploi", "travail", "mission", "missions", "recherche", "offre"
  ];

  var SECTOR_PATTERNS = [
    {
      id: "ong",
      label: "ONG / développement",
      terms: ["ong", "association", "humanitaire", "developpement", "projet", "terrain", "bailleur", "communautaire", "beneficiaires"]
    },
    {
      id: "public",
      label: "Administration publique",
      terms: ["ministere", "administration", "fonction publique", "appel a candidature", "concours", "collectivite", "institution"]
    },
    {
      id: "private",
      label: "Entreprise privée",
      terms: ["entreprise", "commercial", "client", "vente", "business", "performance", "chiffre", "marketing", "croissance"]
    },
    {
      id: "remote",
      label: "International / télétravail",
      terms: ["remote", "distance", "anglais", "international", "freelance", "teletravail", "global"]
    }
  ];

  var SOFT_SKILLS = [
    "communication", "leadership", "autonomie", "rigueur", "organisation", "adaptabilite",
    "esprit d'equipe", "collaboration", "analyse", "initiative", "sens du service"
  ];

  var TECH_SKILLS = [
    "excel", "word", "powerpoint", "notion", "canva", "google sheets", "crm", "sql",
    "python", "javascript", "budget", "reporting", "suivi evaluation", "gestion de projet",
    "logistique", "comptabilite", "marketing digital", "anglais", "francais"
  ];

  var RADAR_DOMAIN_PATTERNS = [
    {
      label: "gestion de projet",
      terms: ["gestion de projet", "projet", "coordination", "suivi", "rapport", "budget", "terrain"]
    },
    {
      label: "communication",
      terms: ["communication", "reseaux sociaux", "contenu", "redaction", "canva", "marketing", "visibilite"]
    },
    {
      label: "administration",
      terms: ["administratif", "administration", "secretariat", "accueil", "classement", "assistant"]
    },
    {
      label: "commercial",
      terms: ["commercial", "vente", "client", "prospection", "negociation", "relation client"]
    },
    {
      label: "finance comptabilite",
      terms: ["finance", "comptabilite", "facture", "tresorerie", "budget", "caisse"]
    },
    {
      label: "informatique",
      terms: ["informatique", "developpement", "support", "python", "javascript", "sql", "reseau"]
    },
    {
      label: "logistique",
      terms: ["logistique", "stock", "approvisionnement", "transport", "inventaire", "magasin"]
    },
    {
      label: "suivi evaluation",
      terms: ["suivi evaluation", "collecte de donnees", "indicateurs", "reporting", "analyse", "enquete"]
    }
  ];

  var OFFER_SEARCH_ALIASES = {
    commercial: ["sales", "sales assistant", "customer service", "business development"],
    administration: ["administrative assistant", "office assistant", "operations assistant"],
    communication: ["communications", "marketing communications", "community manager"],
    "finance comptabilite": ["accounting", "finance assistant", "accounts payable"],
    comptabilite: ["accounting", "bookkeeping", "accounts payable"],
    informatique: ["IT support", "software", "developer"],
    logistique: ["logistics", "supply chain", "operations"],
    "gestion de projet": ["project assistant", "project coordinator", "project manager"],
    "suivi evaluation": ["monitoring evaluation", "data collection", "M&E assistant"],
    anglais: ["french language", "bilingual french"]
  };

  var LOCATION_ALIASES = {
    "burkina": ["burkina", "burkina faso", "ouagadougou", "bobo dioulasso", "bobo-dioulasso"],
    "burkina faso": ["burkina", "burkina faso", "ouagadougou", "bobo dioulasso", "bobo-dioulasso"],
    "ouagadougou": ["ouagadougou", "burkina", "burkina faso"],
    "bobo dioulasso": ["bobo dioulasso", "bobo-dioulasso", "burkina", "burkina faso"],
    "afrique": ["afrique", "africa", "west africa", "western africa", "sub-saharan africa", "emea"],
    "africa": ["afrique", "africa", "west africa", "western africa", "sub-saharan africa", "emea"],
    "cote d ivoire": ["cote d ivoire", "côte d'ivoire", "ivory coast", "abidjan"],
    "ivoire": ["cote d ivoire", "ivory coast", "abidjan"],
    "senegal": ["senegal", "sénégal", "dakar"],
    "mali": ["mali", "bamako"],
    "benin": ["benin", "bénin", "cotonou"],
    "togo": ["togo", "lome", "lomé"],
    "niger": ["niger", "niamey"],
    "cameroon": ["cameroon", "cameroun", "yaounde", "douala"],
    "cameroun": ["cameroon", "cameroun", "yaounde", "douala"]
  };

  var LANGUAGE_LABELS = {
    fr: "Français",
    en: "Anglais"
  };

  var FRENCH_MARKERS = [
    "poste", "emploi", "candidature", "stage", "mission", "profil", "competence",
    "experience", "gestion", "vente", "client", "comptabilite", "administratif",
    "francais", "anglais", "recrutement", "temps plein", "temps partiel"
  ];

  var ENGLISH_MARKERS = [
    "job", "role", "apply", "candidate", "company", "skills", "experience",
    "customer", "sales", "assistant", "remote", "full time", "part time",
    "required", "responsibilities", "benefits", "english"
  ];

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/['\u2019]/g, " ")
      .replace(/[^\w\s-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function sentences(text) {
    return String(text || "")
      .split(/[.!?\n]+/)
      .map(function (item) {
        return item.trim();
      })
      .filter(function (item) {
        return item.length > 20;
      });
  }

  function words(text) {
    var normalized = normalize(text);
    if (!normalized) return [];
    return normalized.split(" ").filter(function (word) {
      return word.length > 2 && STOPWORDS.indexOf(word) === -1 && !/^\d+$/.test(word);
    });
  }

  function unique(items) {
    var seen = {};
    return items.filter(function (item) {
      var key = normalize(item);
      if (!key || seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function topKeywords(text, limit) {
    var counts = {};
    words(text).forEach(function (word) {
      counts[word] = (counts[word] || 0) + 1;
    });
    return Object.keys(counts)
      .sort(function (a, b) {
        return counts[b] - counts[a] || a.localeCompare(b);
      })
      .slice(0, limit || 16)
      .map(function (term) {
        return { term: term, count: counts[term] };
      });
  }

  function containsTerm(text, term) {
    return normalize(text).indexOf(normalize(term)) !== -1;
  }

  function extractKnownSkills(text, skillList) {
    return skillList.filter(function (skill) {
      return containsTerm(text, skill);
    });
  }

  function detectSector(jobText) {
    var scored = SECTOR_PATTERNS.map(function (sector) {
      var score = sector.terms.reduce(function (sum, term) {
        return sum + (containsTerm(jobText, term) ? 1 : 0);
      }, 0);
      return {
        id: sector.id,
        label: sector.label,
        score: score
      };
    }).sort(function (a, b) {
      return b.score - a.score;
    });
    return scored[0] && scored[0].score > 0 ? scored[0] : { id: "general", label: "Généraliste", score: 0 };
  }

  function extractTitle(jobText) {
    var lines = String(jobText || "")
      .split(/\n+/)
      .map(function (line) {
        return line.trim();
      })
      .filter(Boolean);
    var titleLine = lines.find(function (line) {
      return /poste|recrute|recrutement|intitule|titre/i.test(line);
    }) || lines[0] || "Poste cible";
    var cleaned = titleLine.replace(/^(poste|titre|intitule)\s*[:\-]\s*/i, "");
    var firstSentence = cleaned.split(/[.;\n]/)[0].trim();
    return (firstSentence || cleaned).slice(0, 90);
  }

  function extractDeadline(jobText) {
    var match = String(jobText || "").match(/(?:date limite|deadline|avant le|cloture|clôture)\s*[:\-]?\s*([^\n.]+)/i);
    return match ? match[1].trim().slice(0, 80) : "";
  }

  function overlap(required, targetText) {
    var target = normalize(targetText);
    var matched = [];
    var missing = [];
    required.forEach(function (item) {
      var term = item.term || item;
      if (target.indexOf(normalize(term)) !== -1) matched.push(term);
      else missing.push(term);
    });
    return { matched: unique(matched), missing: unique(missing) };
  }

  function scoreFromRatio(matched, total) {
    if (!total) return 0;
    return Math.round((matched / total) * 100);
  }

  function atsChecks(cvText, jobKeywords) {
    var normalized = normalize(cvText);
    var checks = [
      {
        label: "Rubrique expériences visible",
        passed: /experience|experiences|parcours|emploi/.test(normalized)
      },
      {
        label: "Rubrique formation visible",
        passed: /formation|diplome|universite|ecole|licence|master|baccalaureat/.test(normalized)
      },
      {
        label: "Compétences visibles",
        passed: /competence|competences|skills|outils|logiciels/.test(normalized)
      },
      {
        label: "Pas de signal de mise en page difficile",
        passed: !/tableau|colonnes|image|scan|capture/.test(normalized)
      }
    ];
    if (jobKeywords && jobKeywords.length) {
      checks.splice(3, 0, {
        label: "Mots-clés de l'offre présents",
        passed: overlap(jobKeywords, cvText).matched.length >= Math.max(2, Math.ceil(jobKeywords.length * 0.35))
      });
    }
    var passed = checks.filter(function (check) {
      return check.passed;
    }).length;
    return {
      score: scoreFromRatio(passed, checks.length),
      checks: checks,
      note: "Estimation pédagogique, pas le score réel d'un logiciel ATS."
    };
  }

  function analyzeJob(jobText) {
    var keywords = topKeywords(jobText, 18);
    var tech = extractKnownSkills(jobText, TECH_SKILLS);
    var soft = extractKnownSkills(jobText, SOFT_SKILLS);
    return {
      title: extractTitle(jobText),
      deadline: extractDeadline(jobText),
      sector: detectSector(jobText),
      keywords: keywords,
      technicalSkills: unique(tech),
      softSkills: unique(soft),
      summary: sentences(jobText).slice(0, 4)
    };
  }

  function analyzeCv(job, cvText) {
    var keywordMatch = overlap(job.keywords, cvText);
    var techMatch = overlap(job.technicalSkills, cvText);
    var softMatch = overlap(job.softSkills, cvText);
    var requiredTotal = job.keywords.length + job.technicalSkills.length + job.softSkills.length;
    var matchedTotal = keywordMatch.matched.length + techMatch.matched.length + softMatch.matched.length;
    var alignment = scoreFromRatio(matchedTotal, requiredTotal || 1);
    var ats = atsChecks(cvText, job.keywords);

    return {
      score: Math.round(alignment * 0.7 + ats.score * 0.3),
      matchedKeywords: keywordMatch.matched,
      missingKeywords: keywordMatch.missing.slice(0, 8),
      matchedTechnicalSkills: techMatch.matched,
      missingTechnicalSkills: techMatch.missing,
      matchedSoftSkills: softMatch.matched,
      missingSoftSkills: softMatch.missing,
      ats: ats
    };
  }

  function analyzeLetter(job, cv, letterText) {
    var keywordMatch = overlap(job.keywords.slice(0, 12), letterText);
    var mentionsEmployer = /organisation|entreprise|structure|ministere|ong|association|votre/i.test(letterText);
    var length = words(letterText).length;
    var genericSignals = ["je suis tres motive", "votre entreprise", "je viens par la presente", "dynamique et motive"];
    var genericFound = genericSignals.filter(function (signal) {
      return containsTerm(letterText, signal);
    });
    var score = 35;
    score += Math.min(35, keywordMatch.matched.length * 4);
    score += mentionsEmployer ? 15 : 0;
    score += length >= 120 && length <= 420 ? 15 : 0;
    score -= genericFound.length * 8;

    return {
      score: Math.max(0, Math.min(100, score)),
      matchedKeywords: keywordMatch.matched,
      missingKeywords: keywordMatch.missing.slice(0, 8),
      genericSignals: genericFound,
      length: length,
      recommendations: [
        "Relier chaque argument à une mission précise de l'offre.",
        "Utiliser uniquement des expériences présentes dans le CV.",
        "Remplacer les phrases générales par 2 preuves concrètes.",
        job.sector.id === "ong" ? "Montrer la compréhension de la mission sociale ou terrain." : "",
        job.sector.id === "public" ? "Garder un style formel et vérifier les pièces demandées." : "",
        job.sector.id === "private" ? "Mettre en avant les résultats et l'impact mesurable." : "",
        job.sector.id === "remote" ? "Mettre en avant l'autonomie, l'anglais et l'expérience multiculturelle ou à distance." : ""
      ].filter(Boolean)
    };
  }

  function analyzeLinkedIn(job, cv, linkedInText) {
    var keywordMatch = overlap(job.keywords.slice(0, 12), linkedInText);
    var cvSkills = unique((cv.matchedTechnicalSkills || []).concat(cv.matchedSoftSkills || []));
    var cvMatch = overlap(cvSkills, linkedInText);
    var hasHeadline = words(linkedInText).length > 8;
    var hasAbout = String(linkedInText || "").length > 180;
    var totalSignals = 16 + cvSkills.length;
    var score = scoreFromRatio(
      keywordMatch.matched.length + cvMatch.matched.length + (hasHeadline ? 2 : 0) + (hasAbout ? 2 : 0),
      totalSignals
    );
    return {
      score: Math.min(100, score),
      matchedKeywords: keywordMatch.matched,
      missingKeywords: keywordMatch.missing.slice(0, 8),
      cvSkillsAligned: cvMatch.matched,
      cvSkillsMissing: cvMatch.missing.slice(0, 6),
      recommendations: [
        "Aligner le titre LinkedIn avec le poste visé.",
        "Ajouter 4 à 6 mots-clés de l'offre dans la section Infos si cela reste vrai.",
        "Mettre à jour les expériences les plus proches du poste.",
        "Publier un court post lié au secteur visé pour renforcer la visibilité.",
        cvMatch.missing.length
          ? "Reprendre sur LinkedIn les compétences déjà visibles sur le CV (" +
            cvMatch.missing.slice(0, 3).join(", ") +
            ") si elles sont toujours vraies."
          : ""
      ].filter(Boolean)
    };
  }

  function priorityActions(job, cv, letter, linkedIn) {
    var actions = [];
    cv.missingTechnicalSkills.slice(0, 3).forEach(function (skill) {
      actions.push("CV : rendre visible la compétence ou l'outil '" + skill + "' seulement si tu le maîtrises vraiment.");
    });
    cv.missingKeywords.slice(0, 3).forEach(function (term) {
      actions.push("CV : intégrer naturellement le mot-clé '" + term + "' si ton parcours le justifie.");
    });
    if (letter.score < 70) {
      actions.push("Lettre : personnaliser l'introduction avec le poste, l'organisation et une mission précise.");
    }
    if (linkedIn.score < 70) {
      actions.push("LinkedIn : aligner le titre et la section Infos avec le métier visé.");
    }
    actions.push("Entretien : préparer un exemple concret pour chaque compétence prioritaire de l'offre.");
    return unique(actions).slice(0, 7);
  }

  function interviewPrep(job, cv) {
    var terms = unique(job.technicalSkills.concat(job.softSkills, job.keywords.map(function (item) { return item.term; }))).slice(0, 8);
    return {
      pitch: "Je suis un profil intéressé par " + job.title + ", avec des expériences à relier clairement aux missions du poste. Mon objectif est de montrer des preuves concrètes, pas seulement des qualités générales.",
      questions: terms.slice(0, 6).map(function (term) {
        return "Pouvez-vous donner un exemple où vous avez utilisé " + term + " dans une situation concrète ?";
      }),
      sensitivePoints: cv.missingKeywords.slice(0, 4).map(function (term) {
        return "Le recruteur peut questionner votre niveau sur : " + term + ". Préparez une réponse honnête.";
      }),
      candidateQuestions: [
        "Quels sont les objectifs prioritaires du poste sur les 3 premiers mois ?",
        "Quels outils ou méthodes l'équipe utilise-t-elle au quotidien ?",
        "Comment mesurez-vous la réussite sur ce poste ?"
      ]
    };
  }

  function verdict(score) {
    if (score >= 78) return { level: "strong", title: "Candidature bien ciblée" };
    if (score >= 58) return { level: "medium", title: "Bonne base à renforcer" };
    return { level: "weak", title: "Candidature trop générale" };
  }

  function analyzeApplication(input) {
    input = input || {};
    var job = analyzeJob(input.jobOffer || "");
    var cv = analyzeCv(job, input.cv || "");
    var letter = analyzeLetter(job, cv, input.letter || "");
    var linkedIn = analyzeLinkedIn(job, cv, input.linkedIn || "");
    var globalScore = Math.round(cv.score * 0.45 + letter.score * 0.25 + linkedIn.score * 0.15 + Math.min(100, job.keywords.length * 6) * 0.15);
    return {
      job: job,
      cv: cv,
      letter: letter,
      linkedIn: linkedIn,
      globalScore: globalScore,
      verdict: verdict(globalScore),
      priorityActions: priorityActions(job, cv, letter, linkedIn),
      interview: interviewPrep(job, cv),
      generatedAt: new Date().toISOString(),
      safetyNote: "L'outil aide à mieux présenter les éléments réels du candidat. Il ne doit jamais inventer de compétence, diplôme ou expérience."
    };
  }

  function toMarkdown(report) {
    function list(items) {
      return (items || []).map(function (item) {
        return "- " + item;
      }).join("\n") || "- Aucun élément détecté.";
    }

    return [
      "# Rapport IA Coach Express 360",
      "",
      "**Poste cible :** " + report.job.title,
      "**Score global :** " + report.globalScore + "/100 - " + report.verdict.title,
      "**Secteur détecté :** " + report.job.sector.label,
      "",
      "## Compétences et mots-clés de l'offre",
      list(report.job.keywords.slice(0, 12).map(function (item) { return item.term; })),
      "",
      "## Analyse CV",
      "- Score : " + report.cv.score + "/100",
      "- Mots-clés présents : " + (report.cv.matchedKeywords.join(", ") || "aucun"),
      "- Mots-clés manquants : " + (report.cv.missingKeywords.join(", ") || "aucun"),
      "- Compatibilité ATS pédagogique : " + report.cv.ats.score + "/100",
      "",
      "## Analyse lettre",
      "- Score : " + report.letter.score + "/100",
      "- Passages à renforcer : " + (report.letter.missingKeywords.join(", ") || "aucun"),
      "",
      "## Analyse LinkedIn",
      "- Score : " + report.linkedIn.score + "/100",
      "- Mots-clés à considérer : " + (report.linkedIn.missingKeywords.join(", ") || "aucun"),
      "- Compétences du CV à reprendre sur LinkedIn : " + (report.linkedIn.cvSkillsMissing.join(", ") || "aucune"),
      "",
      "## Actions prioritaires",
      list(report.priorityActions),
      "",
      "## Préparation entretien",
      report.interview.pitch,
      "",
      "Questions probables :",
      list(report.interview.questions),
      "",
      "Questions à poser au recruteur :",
      list(report.interview.candidateQuestions),
      "",
      "## Note de sécurité",
      report.safetyNote
    ].join("\n");
  }

  var OPPORTUNITY_TYPES = ["Stage", "Premier emploi", "Emploi", "Volontariat", "Mission freelance"];

  var EXPERIENCE_LEVELS = [
    "Étudiant / stage",
    "Junior (0-2 ans)",
    "Intermédiaire (2-5 ans)",
    "Senior (5 ans et plus)"
  ];

  var SECTOR_ORG_CATEGORIES = {
    ong: [
      "Agences des Nations Unies présentes dans la zone",
      "ONG internationales avec bureau local",
      "ONG et associations locales actives sur le domaine",
      "Fondations et bailleurs de fonds",
      "Réseaux et plateformes de coordination humanitaire"
    ],
    public: [
      "Ministères liés au domaine visé",
      "Collectivités territoriales et mairies",
      "Établissements publics et agences gouvernementales",
      "Concours et appels à candidature de la fonction publique"
    ],
    private: [
      "Entreprises du secteur visé présentes dans la zone",
      "Cabinets de recrutement locaux",
      "Groupes régionaux ou multinationaux présents localement",
      "Startups et PME en croissance dans le domaine"
    ],
    remote: [
      "Entreprises internationales en full remote",
      "Plateformes de freelance spécialisées",
      "Organisations avec équipes distribuées",
      "Communautés professionnelles internationales du domaine"
    ],
    general: [
      "Entreprises et organisations locales actives dans le domaine",
      "Cabinets de recrutement et agences d'intérim",
      "Réseaux professionnels et associations sectorielles"
    ]
  };

  var SECTOR_PLATFORMS = {
    ong: ["ReliefWeb", "Devex", "LinkedIn"],
    public: ["Portail national de la fonction publique du pays visé", "Journal officiel ou avis de recrutement", "LinkedIn"],
    private: ["LinkedIn", "Indeed"],
    remote: ["LinkedIn (filtre remote)", "RemoteOK", "We Work Remotely"],
    general: ["LinkedIn", "Indeed"]
  };

  function sectorLabelFor(sectorId) {
    var found = SECTOR_PATTERNS.filter(function (sector) {
      return sector.id === sectorId;
    })[0];
    return found ? found.label : "Généraliste";
  }

  function quote(value) {
    return value ? '"' + value + '"' : "";
  }

  function joinParts(parts) {
    return parts.filter(Boolean).join(" ").trim();
  }

  function languageLabelFor(language) {
    return LANGUAGE_LABELS[language] || LANGUAGE_LABELS.fr;
  }

  function locationSearchAliases(location) {
    var normalized = normalize(location);
    if (!normalized) return [];
    var directTerms = normalized
      .split(/[,/|]+|\s+-\s+/)
      .map(function (item) {
        return item.trim();
      })
      .filter(function (item) {
        return item.length > 2;
      });
    var aliases = [normalized].concat(directTerms);
    Object.keys(LOCATION_ALIASES).forEach(function (key) {
      if (containsTerm(normalized, key) || containsTerm(key, normalized)) {
        aliases = aliases.concat(LOCATION_ALIASES[key]);
      }
    });
    return unique(aliases);
  }

  function markerScore(text, markers) {
    return markers.reduce(function (score, marker) {
      return score + (containsTerm(text, marker) ? 1 : 0);
    }, 0);
  }

  function detectOfferLanguage(text) {
    var frenchScore = markerScore(text, FRENCH_MARKERS);
    var englishScore = markerScore(text, ENGLISH_MARKERS);
    if (frenchScore === 0 && englishScore === 0) return "unknown";
    return frenchScore >= englishScore ? "fr" : "en";
  }

  function locationMatchesSearch(location, offer) {
    var aliases = locationSearchAliases(location);
    if (!aliases.length) return true;
    var haystack = normalize([
      offer && offer.location,
      offer && offer.title,
      offer && offer.company,
      offer && offer.description
    ].join(" "));
    return aliases.some(function (alias) {
      return containsTerm(haystack, alias);
    });
  }

  function languageMatchesSearch(language, offer) {
    var expected = language === "en" ? "en" : "fr";
    var detected = detectOfferLanguage([
      offer && offer.title,
      offer && offer.type,
      offer && offer.description
    ].join(" "));
    return detected === "unknown" || detected === expected;
  }

  function offerMatchesSearchCriteria(radar, offer) {
    var search = (radar && radar.search) || {};
    var detectedLanguage = detectOfferLanguage([
      offer && offer.title,
      offer && offer.type,
      offer && offer.description
    ].join(" "));
    return {
      locationMatched: locationMatchesSearch(search.location, offer),
      languageMatched: languageMatchesSearch(search.language, offer),
      detectedLanguage: detectedLanguage
    };
  }

  function offerSearchTerms(radar) {
    radar = radar || {};
    var profile = radar.inferredProfile || {};
    var baseTerms = unique(
      (profile.domains || [])
        .concat(profile.skills || [])
        .concat(profile.keywords || [])
        .concat(profile.domain ? [profile.domain] : [])
    );
    var aliases = [];
    baseTerms.forEach(function (term) {
      Object.keys(OFFER_SEARCH_ALIASES).forEach(function (key) {
        if (containsTerm(term, key) || containsTerm(key, term)) {
          aliases = aliases.concat(OFFER_SEARCH_ALIASES[key]);
        }
      });
    });
    return unique(baseTerms.concat(aliases)).slice(0, 18);
  }

  function buildOfferSearchQueries(radar) {
    radar = radar || {};
    var profile = radar.inferredProfile || {};
    var search = radar.search || {};
    var terms = offerSearchTerms(radar);
    var primary = (profile.domains || []).slice(0, 3);
    var aliases = terms.filter(function (term) {
      return primary.indexOf(term) === -1;
    });
    var baseQueries = unique(primary.concat(aliases)).slice(0, 5);
    if (!search.location) return baseQueries;
    return unique(
      baseQueries.map(function (query) {
        return joinParts([query, search.location]);
      }).concat(baseQueries)
    ).slice(0, 8);
  }

  function dateFreshnessScore(dateValue) {
    var time = Date.parse(dateValue || "");
    if (!time) return 6;
    var days = Math.floor((Date.now() - time) / 86400000);
    if (days <= 14) return 28;
    if (days <= 45) return 20;
    if (days <= 90) return 12;
    return 4;
  }

  function scoreSearchOffer(radar, offer) {
    offer = offer || {};
    var terms = offerSearchTerms(radar);
    var titleText = [
      offer.title,
      offer.type
    ].join(" ");
    var haystack = [
      offer.title,
      offer.company,
      offer.location,
      offer.type,
      offer.source,
      offer.description
    ].join(" ");
    var titleMatchedTerms = terms.filter(function (term) {
      return containsTerm(titleText, term);
    });
    var bodyMatchedTerms = terms.filter(function (term) {
      return containsTerm(haystack, term);
    });
    var matchedTerms = unique(titleMatchedTerms.concat(bodyMatchedTerms));
    var sourceScore = Math.min(24, Math.round((offer.sourceReliability || 65) * 0.24));
    var urlScore = /^https?:\/\//i.test(offer.url || "") ? 12 : 0;
    var matchScore = Math.min(40, titleMatchedTerms.length * 14 + Math.max(0, bodyMatchedTerms.length - titleMatchedTerms.length) * 4);
    var freshnessScore = dateFreshnessScore(offer.date);
    return {
      score: Math.min(100, matchScore + freshnessScore + sourceScore + urlScore),
      matchedTerms: unique(matchedTerms).slice(0, 8),
      titleMatchedTerms: unique(titleMatchedTerms).slice(0, 8),
      freshnessScore: freshnessScore
    };
  }

  function inferRadarProfileFromCv(cvText) {
    if (!String(cvText || "").trim()) {
      return {
        domain: "",
        domains: [],
        skills: [],
        keywords: [],
        sector: { id: "general", label: "Généraliste", score: 0 }
      };
    }

    var scoredDomains = RADAR_DOMAIN_PATTERNS.map(function (pattern) {
      var score = pattern.terms.reduce(function (sum, term) {
        return sum + (containsTerm(cvText, term) ? 1 : 0);
      }, 0);
      return { label: pattern.label, score: score };
    })
      .filter(function (item) {
        return item.score > 0;
      })
      .sort(function (a, b) {
        return b.score - a.score || a.label.localeCompare(b.label);
      });

    var skills = unique(
      extractKnownSkills(cvText, TECH_SKILLS).concat(extractKnownSkills(cvText, SOFT_SKILLS))
    );
    var ignoredKeywords = [
      "experience", "experiences", "competence", "competences", "formation",
      "diplome", "junior", "senior", "stage", "stages", "curriculum", "vitae"
    ];
    var keywords = topKeywords(cvText, 14)
      .map(function (item) {
        return item.term;
      })
      .filter(function (term) {
        return ignoredKeywords.indexOf(normalize(term)) === -1;
      });
    var primaryDomains = scoredDomains.map(function (item) {
      return item.label;
    }).slice(0, 2);
    var fallbackTerms = unique(skills.concat(keywords)).slice(0, 3);
    var domainParts = primaryDomains.length ? primaryDomains : fallbackTerms;

    return {
      domain: domainParts.join(" "),
      domains: scoredDomains.map(function (item) {
        return item.label;
      }).slice(0, 5),
      skills: skills.slice(0, 8),
      keywords: unique(keywords).slice(0, 8),
      sector: detectSector(cvText)
    };
  }

  function rawWordCount(text) {
    return normalize(text).split(/\s+/).filter(Boolean).length;
  }

  function lengthScoreForCv(wordCount) {
    if (wordCount >= 180 && wordCount <= 650) return 100;
    if (wordCount >= 120 && wordCount <= 850) return 78;
    if (wordCount >= 70 && wordCount <= 1100) return 58;
    return 35;
  }

  function cvHasActionProof(cvText) {
    return /gere|gerer|developpe|developper|cree|creer|organise|organiser|anime|animer|redige|rediger|coordonne|coordonner|suivi|mettre en place|mis en place|prospecte|prospection|accueilli|vendu|analyse|participe|participee|formation|accompagnement/.test(normalize(cvText));
  }

  function cvHasQuantifiedProof(cvText) {
    return /(\d+\s*(%|ans?|mois|clients?|personnes?|participants?|projets?|ventes?|dossiers?|fcfa|xof|eur|€))|kpi|chiffre|pourcentage|augmentation|reduction|croissance|resultat/.test(normalize(cvText));
  }

  function cvHasSensitivePersonalInfo(cvText) {
    return /origine|nationalite|lieu de naissance|date de naissance|situation matrimoniale|celibataire|marie|mariee|nombre d enfants|enfants a charge/.test(normalize(cvText));
  }

  function cvHasLanguageLevels(cvText) {
    var normalized = normalize(cvText);
    return /(francais|anglais|espagnol|allemand|arabe|moor[eé]|dioula|fulfulde)/.test(normalized) &&
      /(a1|a2|b1|b2|c1|c2|debutant|intermediaire|avance|courant|bilingue|professionnel|natif)/.test(normalized);
  }

  function cvHasContextualInterests(cvText) {
    var normalized = normalize(cvText);
    return /(centre d interet|centres d interet|hobbies|loisirs|benevolat|benevole)/.test(normalized) &&
      /(depuis|ans|club|association|pratique|competition|benevole|organisation|lecture|sport)/.test(normalized);
  }

  function cvHasProfessionalLink(cvText) {
    return /https?:\/\/|www\.|linkedin|github|behance|portfolio|kaggle|gitlab|site personnel/.test(normalize(cvText));
  }

  function cvHasProjectsOrCertifications(cvText) {
    return /projet|projets|portfolio|certification|certificat|publication|memoire|these|github|behance|kaggle/.test(normalize(cvText));
  }

  function cvDateSignalCount(cvText) {
    var matches = normalize(cvText).match(/\b(19|20)\d{2}\b|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|present|aujourd hui/g) || [];
    return unique(matches).length;
  }

  function assessCvDocument(cvText) {
    var raw = String(cvText || "");
    var normalized = normalize(raw);
    var wordCount = rawWordCount(raw);
    var positiveSignals = [];
    var negativeSignals = [];
    var headingCount = (raw.match(/^#{1,6}\s+/gm) || []).length;
    var tableRowCount = (raw.match(/^\s*\|.*\|\s*$/gm) || []).length;
    var citationCount = (raw.match(/turn\d+|search\d+|view\d+|cite|source\s*:/gi) || []).length;
    var codeFenceCount = (raw.match(/```/g) || []).length;

    if (/@|(\+?\d[\d\s().-]{7,})|linkedin|telephone|tel|mail|email/.test(raw) || /telephone|linkedin/.test(normalized)) {
      positiveSignals.push("coordonnées visibles");
    }
    if (/profil professionnel|resume|summary|objectif professionnel|presentation|a propos|titre professionnel/.test(normalized)) {
      positiveSignals.push("profil ou objectif professionnel");
    }
    if (/experience|experiences|stage|stages|mission|missions|emploi|poste|parcours professionnel/.test(normalized)) {
      positiveSignals.push("expériences, stages ou missions");
    }
    if (/formation|diplome|diplomes|licence|master|baccalaureat|universite|ecole|certificat/.test(normalized)) {
      positiveSignals.push("formation ou diplômes");
    }
    if (/competence|competences|skills|outils|logiciels|langue|langues/.test(normalized)) {
      positiveSignals.push("compétences, outils ou langues");
    }
    if (cvDateSignalCount(raw) >= 1) {
      positiveSignals.push("dates ou périodes");
    }

    if (/rapport|synthese|synthese de recherche|deep research|etude|benchmark|referentiel|livrable|note produit|architecture|roadmap/.test(normalized)) {
      negativeSignals.push("vocabulaire de rapport ou de document de recherche");
    }
    if (/bibliographie|sources officielles|references|methodologie|corpus|etat de l art|pipeline|api|standard de donnees/.test(normalized)) {
      negativeSignals.push("sources, méthode ou architecture plutôt que parcours candidat");
    }
    if (headingCount >= 5 || tableRowCount >= 4 || citationCount >= 2 || codeFenceCount >= 2) {
      negativeSignals.push("structure typique d'un rapport Markdown long");
    }
    if (wordCount > 1200) {
      negativeSignals.push("document beaucoup trop long pour un CV exploitable");
    }

    var strongCvSignals = positiveSignals.filter(function (signal) {
      return /coordonnees|experiences|formation|competences/.test(normalize(signal));
    }).length;
    var positiveScore = (strongCvSignals * 2) + (positiveSignals.length - strongCvSignals);
    var negativeScore = negativeSignals.length * 3;
    var isLikelyCv = positiveScore >= 6 && !(negativeScore >= 6 && strongCvSignals < 4);
    var confidence = Math.max(0, Math.min(100, 45 + (positiveScore * 9) - (negativeScore * 8)));

    return {
      isLikelyCv: isLikelyCv,
      confidence: isLikelyCv ? confidence : Math.min(confidence, 55),
      positiveSignals: positiveSignals,
      negativeSignals: negativeSignals,
      message: isLikelyCv
        ? "Document compatible avec une analyse CV."
        : "Ce document ne ressemble pas assez à un CV. Importe un CV réel avec contact, profil, expériences, formation et compétences, plutôt qu'un rapport, une note ou un document de recherche."
    };
  }

  function averageScore(scores) {
    if (!scores.length) return 0;
    return Math.round(scores.reduce(function (sum, score) {
      return sum + score;
    }, 0) / scores.length);
  }

  function researchCriterion(label, weight, score, detail) {
    return {
      label: label,
      weight: weight,
      score: Math.max(0, Math.min(100, Math.round(score))),
      detail: detail || ""
    };
  }

  function weightedCriteriaScore(criteria) {
    var totalWeight = criteria.reduce(function (sum, item) {
      return sum + item.weight;
    }, 0);
    if (!totalWeight) return 0;
    return Math.round(criteria.reduce(function (sum, item) {
      return sum + (item.score * item.weight);
    }, 0) / totalWeight);
  }

  function cvStructureChecks(cvText) {
    var normalized = normalize(cvText);
    var raw = String(cvText || "");
    return [
      {
        label: "Contact visible (email, téléphone ou lien professionnel)",
        passed: /@|(\+?\d[\d\s().-]{7,})/.test(raw) || /email|mail|telephone|tel|linkedin/.test(normalized)
      },
      {
        label: "Profil ou résumé professionnel",
        passed: /profil|resume|summary|objectif|presentation|a propos/.test(normalized)
      },
      {
        label: "Expériences, stages ou missions",
        passed: /experience|experiences|stage|stages|mission|missions|emploi|poste/.test(normalized)
      },
      {
        label: "Formation ou diplômes",
        passed: /formation|diplome|diplomes|licence|master|baccalaureat|universite|ecole/.test(normalized)
      },
      {
        label: "Compétences, outils ou langues",
        passed: /competence|competences|skills|outils|logiciels|langue|langues/.test(normalized)
      }
    ];
  }

  function cvProgramChecks(cvText, profile, wordCount) {
    var normalized = normalize(cvText);
    return [
      {
        label: "Titre ou objectif professionnel ciblé",
        passed: !!profile.domain || /titre|objectif|a la recherche|poste vise|candidature|alternance|stage|emploi/.test(normalized),
        recommendation: "Ajouter un titre ou objectif clair : métier visé, niveau et mots-clés utiles."
      },
      {
        label: "Coordonnées utiles sans informations personnelles inutiles",
        passed: !cvHasSensitivePersonalInfo(cvText),
        recommendation: "Retirer les informations personnelles non nécessaires : origine, nationalité, lieu de naissance ou situation matrimoniale."
      },
      {
        label: "Expériences avec dates ou périodes",
        passed: /(\b20\d{2}\b|\b19\d{2}\b|janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre|aujourd hui|present)/.test(normalized),
        recommendation: "Ajouter des dates ou périodes sur les expériences, stages, formations et projets."
      },
      {
        label: "Missions formulées avec verbes d'action",
        passed: cvHasActionProof(cvText),
        recommendation: "Présenter les expériences avec des verbes d'action : gérer, organiser, créer, suivre, rédiger, coordonner."
      },
      {
        label: "Résultats ou preuves chiffrées",
        passed: cvHasQuantifiedProof(cvText),
        recommendation: "Ajouter des chiffres vérifiables quand c'est vrai : volumes, durée, nombre de clients, projets, participants ou pourcentages."
      },
      {
        label: "Compétences métier et outils visibles",
        passed: profile.skills.length >= 3 || profile.keywords.length >= 6,
        recommendation: "Mettre les compétences les plus pertinentes pour le poste visé au début de la rubrique compétences."
      },
      {
        label: "Langues avec niveau",
        passed: cvHasLanguageLevels(cvText),
        recommendation: "Indiquer les langues avec un niveau lisible : A1-C2, courant, professionnel, bilingue ou natif."
      },
      {
        label: "Centres d'intérêt contextualisés",
        passed: cvHasContextualInterests(cvText),
        recommendation: "Garder seulement les centres d'intérêt utiles et les contextualiser : pratique depuis X ans, bénévolat, club, association."
      },
      {
        label: "CV concis et exploitable",
        passed: wordCount >= 120 && wordCount <= 850,
        recommendation: wordCount < 120
          ? "Développer le CV avec des missions, outils utilisés et preuves concrètes."
          : "Raccourcir le CV pour garder les informations les plus utiles au recruteur."
      }
    ];
  }

  function cvResearchCriteria(cvText, profile, sections, programChecks, ats, wordCount) {
    var contactVisible = sections[0] && sections[0].passed;
    var profileVisible = sections[1] && sections[1].passed;
    var experienceVisible = sections[2] && sections[2].passed;
    var educationVisible = sections[3] && sections[3].passed;
    var skillsVisible = sections[4] && sections[4].passed;
    var targetVisible = programChecks[0] && programChecks[0].passed;
    var complianceClean = programChecks[1] && programChecks[1].passed;
    var datesVisible = programChecks[2] && programChecks[2].passed;
    var actionProof = cvHasActionProof(cvText);
    var quantifiedProof = cvHasQuantifiedProof(cvText);
    var professionalLink = cvHasProfessionalLink(cvText);
    var proofSection = cvHasProjectsOrCertifications(cvText);
    var languageLevels = cvHasLanguageLevels(cvText);
    var concise = wordCount >= 120 && wordCount <= 850;
    var dateSignals = cvDateSignalCount(cvText);

    var impactScore = quantifiedProof && actionProof ? 100 : quantifiedProof ? 78 : actionProof ? 55 : 25;
    var skillsScore = Math.min(100, (profile.skills.length * 14) + (profile.domains.length * 10) + (languageLevels ? 12 : 0) + (skillsVisible ? 18 : 0));
    var chronologyScore = averageScore([
      experienceVisible ? 75 : 25,
      datesVisible ? 85 : 30,
      dateSignals >= 3 ? 100 : dateSignals >= 1 ? 65 : 25
    ]);
    var credibilityScore = Math.min(100, (professionalLink ? 45 : 0) + (proofSection ? 35 : 0) + (quantifiedProof ? 20 : 0));
    var platformScore = professionalLink ? 90 : proofSection ? 65 : 45;
    var readabilityScore = averageScore([
      contactVisible ? 85 : 25,
      profileVisible ? 80 : 35,
      experienceVisible ? 90 : 30,
      educationVisible ? 80 : 45,
      skillsVisible ? 85 : 35,
      concise ? 85 : 45
    ]);
    var targetScore = Math.min(100, (targetVisible ? 45 : 0) + (profile.domain ? 25 : 0) + (profileVisible ? 15 : 0) + (profile.keywords.length >= 5 ? 15 : 0));
    var personalizationScore = targetVisible && profileVisible ? 78 : targetVisible ? 62 : 35;

    return [
      researchCriterion("Pertinence rôle / secteur", 22, targetScore, "Titre, accroche, domaine détecté et mots-clés métier visibles."),
      researchCriterion("Parseabilité ATS", 15, ats.score, "Texte exploitable, sections standards et absence de signaux de mise en page difficile."),
      researchCriterion("Réalisations quantifiées", 14, impactScore, "Verbes d'action et preuves chiffrées ou résultats observables."),
      researchCriterion("Structure et lisibilité", 10, readabilityScore, "Contact, profil, expériences, formation, compétences et longueur raisonnable."),
      researchCriterion("Compétences et taxonomies", 10, skillsScore, "Compétences, outils, domaines et langues normalisables."),
      researchCriterion("Chronologie et cohérence", 9, chronologyScore, "Expériences datées, périodes lisibles et progression compréhensible."),
      researchCriterion("Personnalisation par offre", 8, personalizationScore, "Ciblage explicite du document. Sans offre précise, ce critère reste partiel."),
      researchCriterion("Crédibilité et preuves", 5, credibilityScore, "Liens professionnels, projets, certifications ou preuves externes."),
      researchCriterion("Cohérence multi-plateforme", 4, platformScore, "Présence de liens permettant de comparer CV, LinkedIn, portfolio ou projets."),
      researchCriterion("Conformité et hygiène des données", 3, complianceClean ? 100 : 35, "Minimisation des données personnelles et absence d'informations sensibles inutiles.")
    ];
  }

  function analyzeStandaloneCv(cvText) {
    cvText = String(cvText || "").trim();
    var documentAssessment = assessCvDocument(cvText);
    var wordCount = rawWordCount(cvText);
    if (!documentAssessment.isLikelyCv) {
      return {
        isLikelyCv: false,
        documentAssessment: documentAssessment,
        score: 0,
        verdict: "Document non reconnu comme CV",
        wordCount: wordCount,
        lengthScore: 0,
        structureScore: 0,
        signalScore: 0,
        sections: cvStructureChecks(cvText),
        programChecks: [],
        researchCriteria: [],
        ats: atsChecks(cvText, []),
        domains: [],
        suggestedDomain: "",
        sector: { id: "general", label: "Généraliste", score: 0 },
        skills: [],
        keywords: [],
        recommendations: [
          "Importer un vrai CV, idéalement en PDF texte ou DOCX, avec contact, profil, expériences, formation et compétences.",
          "Ne pas utiliser un rapport de recherche, une note de cadrage ou un document de formation dans le module Analyse du CV.",
          "Si le CV est scanné comme une image, le convertir en PDF texte ou coller manuellement son contenu."
        ],
        note: "L'analyse CV a été bloquée pour éviter un score trompeur sur un document qui ne ressemble pas à un CV."
      };
    }
    var profile = inferRadarProfileFromCv(cvText);
    var sections = cvStructureChecks(cvText);
    var ats = atsChecks(cvText, []);
    var lengthScore = lengthScoreForCv(wordCount);
    var programChecks = cvProgramChecks(cvText, profile, wordCount);
    var allChecks = sections.concat(programChecks);
    var researchCriteria = cvResearchCriteria(cvText, profile, sections, programChecks, ats, wordCount);
    var structureScore = scoreFromRatio(
      allChecks.filter(function (section) {
        return section.passed;
      }).length,
      allChecks.length
    );
    var signalScore = Math.min(100, (profile.skills.length * 10) + (profile.keywords.length * 5) + (profile.domains.length * 8));
    var score = weightedCriteriaScore(researchCriteria);
    var recommendations = [];

    allChecks.forEach(function (section) {
      if (!section.passed) {
        recommendations.push(section.recommendation || ("Ajouter ou rendre plus visible : " + section.label.toLowerCase() + "."));
      }
    });
    if (wordCount < 120) {
      recommendations.push("Développer les expériences avec missions, outils utilisés et résultats observables.");
    }
    if (wordCount > 850) {
      recommendations.push("Raccourcir le CV pour garder les informations les plus utiles au recruteur.");
    }
    if (!profile.skills.length) {
      recommendations.push("Ajouter une rubrique compétences avec outils, langues et savoir-faire concrets.");
    }
    var layoutCheck = ats.checks.filter(function (check) {
      return check.label === "Pas de signal de mise en page difficile";
    })[0];
    if (layoutCheck && !layoutCheck.passed) {
      recommendations.push("Éviter les tableaux, colonnes complexes, captures ou CV scannés qui compliquent la lecture automatique.");
    }
    if (!recommendations.length) {
      recommendations.push("Le CV est lisible. La prochaine étape est de l'adapter à une offre précise pour mesurer la correspondance réelle.");
    }

    return {
      isLikelyCv: true,
      documentAssessment: documentAssessment,
      score: Math.max(0, Math.min(100, score)),
      verdict: score >= 78 ? "CV solide et lisible" : score >= 58 ? "CV exploitable, à renforcer" : "CV à restructurer en priorité",
      wordCount: wordCount,
      lengthScore: lengthScore,
      structureScore: structureScore,
      signalScore: signalScore,
      sections: sections,
      programChecks: programChecks,
      researchCriteria: researchCriteria,
      ats: ats,
      domains: profile.domains,
      suggestedDomain: profile.domain,
      sector: profile.sector,
      skills: profile.skills,
      keywords: profile.keywords,
      recommendations: unique(recommendations).slice(0, 7),
      note: "Analyse pédagogique basée sur le texte extrait du CV. Elle ne remplace pas une comparaison avec une offre précise."
    };
  }

  function buildOpportunityRadar(input) {
    input = input || {};
    var location = String(input.location || "").trim();
    var domain = String(input.domain || "").trim();
    var cvText = String(input.cvText || "").trim();
    var language = input.language === "en" ? "en" : "fr";
    var level = String(input.level || "").trim();
    var opportunityType = String(input.opportunityType || "").trim();
    var inferredProfile = inferRadarProfileFromCv(cvText);
    var inferredFromCv = !domain && !!inferredProfile.domain;
    if (inferredFromCv) {
      domain = inferredProfile.domain;
    }
    var requestedSector = SECTOR_ORG_CATEGORIES[input.sector] ? input.sector : "general";
    var sectorInferredFromCv =
      requestedSector === "general" &&
      inferredProfile.sector &&
      inferredProfile.sector.id !== "general";
    var sectorId = sectorInferredFromCv ? inferredProfile.sector.id : requestedSector;
    var sectorLabel = sectorLabelFor(sectorId);

    var keywords = unique([
      joinParts([domain, opportunityType, location]),
      joinParts([domain, level]),
      joinParts([domain, sectorLabel]),
      joinParts(["recrutement", domain, location]),
      joinParts([opportunityType, sectorLabel, location])
    ]);

    var googleQueries = unique([
      joinParts([quote(opportunityType), quote(domain), quote(location)]),
      joinParts([quote(domain), "recrutement", quote(location)]),
      joinParts(["site:linkedin.com/jobs", quote(domain), quote(location)]),
      sectorId === "ong" ? joinParts(["site:reliefweb.int", quote(domain)]) : "",
      sectorId === "public" ? joinParts([quote(domain), '"appel à candidature"', quote(location)]) : "",
      sectorId === "remote" ? joinParts([quote(domain), "remote", quote(level)]) : ""
    ]);

    return {
      sector: { id: sectorId, label: sectorLabel },
      search: {
        location: location,
        locationAliases: locationSearchAliases(location),
        language: language,
        languageLabel: languageLabelFor(language)
      },
      inferredFromCv: inferredFromCv,
      sectorInferredFromCv: sectorInferredFromCv,
      inferredProfile: inferredProfile,
      keywords: keywords,
      googleQueries: googleQueries,
      platforms: SECTOR_PLATFORMS[sectorId] || SECTOR_PLATFORMS.general,
      organizationsToWatch: SECTOR_ORG_CATEGORIES[sectorId] || SECTOR_ORG_CATEGORIES.general,
      automationNote:
        "Le radar recherche des offres réelles auprès des sources publiques connectées, sans connexion à LinkedIn, sans mot de passe et sans automatisation de compte. Les liens affichés renvoient vers la source d'origine pour vérification et candidature. Si aucune offre n'apparaît, cela signifie que les sources connectées n'ont pas trouvé d'annonce suffisamment pertinente pour ce CV."
    };
  }

  function scoreOpportunity(cvText, offerText) {
    var job = analyzeJob(offerText);
    var cv = analyzeCv(job, cvText);
    return {
      title: job.title,
      sector: job.sector,
      score: cv.score,
      matchedKeywords: cv.matchedKeywords,
      missingKeywords: cv.missingKeywords
    };
  }

  var api = {
    normalize: normalize,
    topKeywords: topKeywords,
    analyzeJob: analyzeJob,
    analyzeApplication: analyzeApplication,
    toMarkdown: toMarkdown,
    assessCvDocument: assessCvDocument,
    buildOpportunityRadar: buildOpportunityRadar,
    buildOfferSearchQueries: buildOfferSearchQueries,
    scoreSearchOffer: scoreSearchOffer,
    offerMatchesSearchCriteria: offerMatchesSearchCriteria,
    analyzeStandaloneCv: analyzeStandaloneCv,
    scoreOpportunity: scoreOpportunity,
    OPPORTUNITY_TYPES: OPPORTUNITY_TYPES,
    EXPERIENCE_LEVELS: EXPERIENCE_LEVELS
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.CareerCoach360 = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
