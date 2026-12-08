(() => {
  "use strict";

  const STORAGE_KEY = "murad-cs-athlete-quest-v1";
  const XP_PER_PAGE = 10;
  const XP_PER_PROJECT = 10;
  const XP_PER_NODE = 20;
  const XP_PER_QUESTION = 10;
  const XP_FOR_CHALLENGE = 30;
  const rankLevels = [
    { xp: 0, name: "First Lap" },
    { xp: 30, name: "Pace Setter" },
    { xp: 70, name: "Code Athlete" },
    { xp: 120, name: "Arena Champion" },
    { xp: 180, name: "All-Rounder" },
  ];
  const resumeBadgeIds = new Set(["code", "logic", "mentor", "hardware", "pace"]);
  const resumeBadgeMap = {
    coursework: ["logic"],
    technical: ["code"],
    sports: ["pace"],
    community: ["mentor", "hardware"],
  };
  const resumeNodes = {
    coursework: {
      kicker: "A / FOUNDATIONS · ADA UNIVERSITY",
      title: "Computer Science coursework",
      paragraphs: [
        "I am pursuing a degree in Computer Science at ADA University in Baku.",
        "My studies are building a foundation in programming, algorithms, and information systems. I like connecting concepts from class to things I can test or build.",
      ],
      list: ["Programming fundamentals", "Algorithms and logical problem solving", "Information systems"],
    },
    technical: {
      kicker: "B / BUILD · HANDS-ON WORK",
      title: "Technical skills in practice",
      paragraphs: [
        "For this SITE 1101 portfolio, I built a responsive multi-page site using HTML, CSS, and vanilla JavaScript. The quest uses localStorage to remember progress between visits.",
        "My coursework also introduced me to logic gates and hardware foundations, while robotics gave me a way to think about software interacting with sensors and movement.",
      ],
      list: ["HTML, CSS, and JavaScript", "Responsive web layout", "Logic gates and hardware foundations", "Problem solving through testing"],
    },
    sports: {
      kicker: "C / CONSISTENCY · OUTSIDE CLASS",
      title: "Sports, focus, and discipline",
      paragraphs: [
        "Sports and regular training are part of my week, alongside classes and project work.",
        "I value the habit more than a scoreboard: showing up consistently helps me stay patient with a difficult problem and keep working when the first approach does not work.",
      ],
      list: ["Regular sports and training", "Consistency across study and personal goals", "Learning through practice and repetition"],
    },
    community: {
      kicker: "D / TOGETHER · COMMUNITY & ROBOTICS",
      title: "Teaching, building, testing",
      paragraphs: [
        "Through ADA University's Hour of Code outreach, I helped school students explore programming basics and computational thinking.",
        "In robotics, I worked on designing, assembling, and programming an autonomous sensor-driven robot for movement and obstacle challenges. Both experiences made learning more hands-on and collaborative.",
      ],
      list: ["Hour of Code community outreach", "Explaining coding fundamentals to school students", "Sensor-driven robotics build and programming"],
    },
  };
  const recruiterQuestions = [
    {
      prompt: "Where is Murad studying Computer Science?",
      options: [
        { value: "ada", label: "ADA University in Baku" },
        { value: "elsewhere", label: "A sports academy in Ganja" },
        { value: "online", label: "An online-only coding bootcamp" },
      ],
      answer: "ada",
      correctMessage: "Right — Murad studies Computer Science at ADA University.",
    },
    {
      prompt: "What did Murad do through Hour of Code?",
      options: [
        { value: "teach", label: "Helped school students explore coding and computational thinking" },
        { value: "race", label: "Built a website for a running competition" },
        { value: "repair", label: "Repaired university lab computers" },
      ],
      answer: "teach",
      correctMessage: "Correct — Hour of Code was a chance to help school students try programming.",
    },
    {
      prompt: "A sensor-driven robot misses its route. What would Murad's problem-solving approach be?",
      options: [
        { value: "decompose", label: "Check the smaller steps, test an adjustment, and learn from the next run" },
        { value: "rush", label: "Keep the same settings and hope the next run works" },
        { value: "wait", label: "Remove the sensors and guess the route" },
      ],
      answer: "decompose",
      correctMessage: "That’s it — test, observe, and learn from the next run.",
    },
  ];
  const pageNames = {
    home: "Home page",
    about: "About page",
    projects: "Projects page",
  };

  const pageCount = document.getElementById("page-count");
  const projectCount = document.getElementById("project-count");
  const xpCount = document.getElementById("xp-count");
  const rankName = document.getElementById("rank-name");
  const rankProgress = document.getElementById("rank-progress");
  const rankHint = document.getElementById("rank-hint");
  const projectProgress = document.getElementById("project-progress");
  const badgeCount = document.getElementById("badge-count");
  const feedback = document.getElementById("quest-feedback");
  const resetButton = document.getElementById("reset-quest");
  const resumeProgress = document.getElementById("resume-progress");
  const resumePercent = document.getElementById("resume-percent");
  const resumeProgressLabel = document.getElementById("resume-progress-label");
  const resumeDetailEmpty = document.getElementById("resume-detail-empty");
  const resumeDetailContent = document.getElementById("resume-detail-content");
  const resumeDetailKicker = document.getElementById("resume-detail-kicker");
  const resumeDetailTitle = document.getElementById("resume-detail-title");
  const resumeDetailBody = document.getElementById("resume-detail-body");
  const quiz = document.getElementById("recruiter-quiz");
  const quizPrompt = document.getElementById("question-prompt");
  const quizOptions = document.getElementById("quiz-options");
  const quizNumber = document.getElementById("question-number");
  const quizScore = document.getElementById("quiz-score");
  const quizProgress = document.getElementById("quiz-progress");
  const quizMessage = document.getElementById("quiz-message");
  const quizSubmit = document.getElementById("quiz-submit");
  const verifiedBadge = document.getElementById("verified-badge");
  const verifiedStatus = document.getElementById("verified-status");
  const viewToggle = document.getElementById("resume-mode-toggle");
  const recruiterResume = document.getElementById("recruiter-resume");
  const printResume = document.getElementById("print-resume");
  let storageAvailable = true;
  let persistenceNotice = "";
  let progress = loadProgress();
  let activeResumeNode = null;

  function createProgress() {
    return {
      xp: 0,
      discoveredPages: [],
      discoveredProjects: [],
      unlockedNodes: [],
      unlockedResumeNodes: [],
      quizIndex: 0,
      quizCorrect: 0,
      challengeComplete: false,
    };
  }

  function cleanStringList(value) {
    if (!Array.isArray(value)) {
      return [];
    }

    return [...new Set(value.filter((item) => typeof item === "string" && item.length <= 80))];
  }

  function disablePersistence(error, action) {
    storageAvailable = false;
    persistenceNotice = "Progress is available for this visit, but browser storage could not be used.";
    console.error(`Quest progress ${action} failed; changes will not persist after this visit.`, error);
  }

  function loadProgress() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === null) {
        return createProgress();
      }

      const parsed = JSON.parse(saved);
      if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new TypeError("Saved quest progress must be an object.");
      }

      const xp = Number(parsed.xp);
      if (!Number.isFinite(xp) || xp < 0) {
        throw new TypeError("Saved quest XP must be a non-negative number.");
      }

      const hasUpdatedQuiz = parsed.quizVersion === 2;
      const questionIndex = Number.isInteger(parsed.quizIndex) ? parsed.quizIndex : 0;
      const correctAnswers = Number.isInteger(parsed.quizCorrect) ? parsed.quizCorrect : 0;
      const validQuizState = hasUpdatedQuiz
        && questionIndex >= 0
        && questionIndex <= recruiterQuestions.length
        && correctAnswers >= 0
        && correctAnswers <= questionIndex;

      return {
        xp: Math.floor(xp),
        discoveredPages: cleanStringList(parsed.discoveredPages),
        discoveredProjects: cleanStringList(parsed.discoveredProjects),
        unlockedNodes: cleanStringList(parsed.unlockedNodes).filter((badge) => resumeBadgeIds.has(badge)),
        unlockedResumeNodes: cleanStringList(parsed.unlockedResumeNodes).filter((node) => Object.hasOwn(resumeNodes, node)),
        quizIndex: validQuizState ? questionIndex : 0,
        quizCorrect: validQuizState ? correctAnswers : 0,
        challengeComplete: validQuizState
          && parsed.challengeComplete === true
          && questionIndex === recruiterQuestions.length
          && correctAnswers === recruiterQuestions.length,
      };
    } catch (error) {
      disablePersistence(error, "loading");
      persistenceNotice = "Saved progress could not be loaded. This visit starts with a fresh quest.";
      return createProgress();
    }
  }

  function saveProgress() {
    if (!storageAvailable) {
      return;
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...progress,
        quizVersion: 2,
      }));
    } catch (error) {
      disablePersistence(error, "saving");
    }
  }

  function announce(message) {
    if (!feedback) {
      return;
    }

    feedback.textContent = persistenceNotice ? `${message} ${persistenceNotice}` : message;
  }

  function getCurrentRank() {
    let current = rankLevels[0];
    let next = null;

    for (const level of rankLevels) {
      if (progress.xp >= level.xp) {
        current = level;
      } else {
        next = level;
        break;
      }
    }

    return { current, next };
  }

  function updateRank() {
    const { current, next } = getCurrentRank();
    document.querySelectorAll("#rank-name").forEach((element) => {
      element.textContent = current.name;
    });

    document.querySelectorAll("#xp-count").forEach((element) => {
      element.textContent = String(progress.xp);
    });

    if (!rankProgress || !rankHint) {
      return;
    }

    if (next) {
      const span = next.xp - current.xp;
      rankProgress.max = span;
      rankProgress.value = Math.min(progress.xp - current.xp, span);
      rankProgress.textContent = `${rankProgress.value} / ${span} XP`;
      rankHint.textContent = `${next.xp - progress.xp} XP to ${next.name}`;
      return;
    }

    rankProgress.max = 1;
    rankProgress.value = 1;
    rankProgress.textContent = "Top rank reached";
    rankHint.textContent = "Top rank reached";
  }

  function updateBadges() {
    let unlockedCount = 0;
    document.querySelectorAll("[data-badge]").forEach((badge) => {
      const unlocked = progress.unlockedNodes.includes(badge.dataset.badge);
      badge.classList.toggle("is-unlocked", unlocked);
      badge.classList.toggle("is-locked", !unlocked);
      const status = badge.querySelector("[data-badge-status]");
      if (status) {
        status.textContent = unlocked ? "Unlocked" : "Locked";
      }
      if (unlocked) {
        unlockedCount += 1;
      }
    });

    if (verifiedBadge) {
      verifiedBadge.dataset.verified = String(progress.challengeComplete);
      if (progress.challengeComplete) {
        unlockedCount += 1;
      }
    }
    if (verifiedStatus) {
      verifiedStatus.textContent = progress.challengeComplete
        ? "Three answers correct · badge unlocked"
        : "Complete the mini-quest to unlock";
    }

    if (badgeCount) {
      badgeCount.textContent = String(unlockedCount);
    }
  }

  function updateResumeNodes() {
    document.querySelectorAll("[data-resume-node]").forEach((button) => {
      const nodeId = button.dataset.resumeNode;
      const unlocked = progress.unlockedResumeNodes.includes(nodeId);
      button.classList.toggle("is-unlocked", unlocked);
      button.setAttribute("aria-pressed", String(nodeId === activeResumeNode));
      const status = button.querySelector("[data-resume-node-status]");
      if (status) {
        status.textContent = unlocked ? "Unlocked · revisit entry" : `Open branch · +${XP_PER_NODE} XP`;
      }
    });

    if (resumeProgress) {
      resumeProgress.max = Object.keys(resumeNodes).length;
      resumeProgress.value = progress.unlockedResumeNodes.length;
      resumeProgress.textContent = `${progress.unlockedResumeNodes.length} / ${Object.keys(resumeNodes).length} resume branches`;
    }
    if (resumePercent) {
      resumePercent.textContent = `${Math.round((progress.unlockedResumeNodes.length / Object.keys(resumeNodes).length) * 100)}%`;
    }
    if (resumeProgressLabel) {
      resumeProgressLabel.textContent = `${progress.unlockedResumeNodes.length} of ${Object.keys(resumeNodes).length} branches discovered`;
    }
  }

  function renderResumeNode(nodeId) {
    const node = resumeNodes[nodeId];
    if (!node || !resumeDetailEmpty || !resumeDetailContent || !resumeDetailKicker || !resumeDetailTitle || !resumeDetailBody) {
      return;
    }

    resumeDetailEmpty.hidden = true;
    resumeDetailContent.hidden = false;
    resumeDetailKicker.textContent = node.kicker;
    resumeDetailTitle.textContent = node.title;
    resumeDetailBody.replaceChildren();

    node.paragraphs.forEach((text) => {
      const paragraph = document.createElement("p");
      paragraph.textContent = text;
      resumeDetailBody.append(paragraph);
    });

    const list = document.createElement("ul");
    node.list.forEach((text) => {
      const item = document.createElement("li");
      item.textContent = text;
      list.append(item);
    });
    resumeDetailBody.append(list);
  }

  function renderQuiz() {
    if (!quiz || !quizPrompt || !quizOptions || !quizNumber || !quizScore || !quizProgress || !quizMessage || !quizSubmit) {
      return;
    }

    quizOptions.replaceChildren();
    quizProgress.max = recruiterQuestions.length;
    quizProgress.value = progress.quizIndex;
    quizProgress.textContent = `${progress.quizIndex} / ${recruiterQuestions.length}`;
    quizScore.textContent = `${progress.quizCorrect} correct`;

    if (progress.challengeComplete) {
      quizNumber.textContent = "03";
      quizPrompt.textContent = "You know the story behind the profile.";
      quizSubmit.disabled = true;
      quizSubmit.textContent = "Mini-quest complete";
      quizMessage.textContent = "All three answers checked. The Verified Explorer badge is yours.";
      return;
    }

    const question = recruiterQuestions[progress.quizIndex];
    if (!question) {
      return;
    }

    quizNumber.textContent = String(progress.quizIndex + 1).padStart(2, "0");
    quizPrompt.textContent = question.prompt;
    quizSubmit.disabled = false;
    quizSubmit.innerHTML = 'Lock answer <span aria-hidden="true">↗</span>';

    question.options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "quiz-option";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "recruiter-answer";
      input.value = option.value;
      input.id = `recruiter-answer-${progress.quizIndex}-${index}`;
      const text = document.createElement("span");
      text.textContent = option.label;
      label.htmlFor = input.id;
      label.append(input, text);
      quizOptions.append(label);
    });
  }

  function updateArena() {
    document.querySelectorAll("#page-count").forEach((element) => {
      element.textContent = String(progress.discoveredPages.length);
    });
    document.querySelectorAll("#project-count").forEach((element) => {
      element.textContent = String(progress.discoveredProjects.length);
    });

    if (projectProgress) {
      projectProgress.max = 3;
      projectProgress.value = Math.min(progress.discoveredProjects.length, 3);
      projectProgress.textContent = `${projectProgress.value} / 3 projects`;
    }

    updateRank();
    updateBadges();
    updateResumeNodes();
    renderQuiz();
  }

  function recordDiscovery(collectionName, id, label, xp) {
    const collection = progress[collectionName];
    if (!id || collection.includes(id)) {
      return false;
    }

    collection.push(id);
    progress.xp += xp;
    saveProgress();
    updateArena();
    announce(`${label} discovered · +${xp} XP.`);
    return true;
  }

  function discoverCurrentPage() {
    const pageId = document.body.dataset.page;
    if (!pageId) {
      return;
    }

    const label = pageNames[pageId] || `${pageId} page`;
    const wasNew = recordDiscovery("discoveredPages", pageId, label, XP_PER_PAGE);
    if (!wasNew) {
      announce("Welcome back. Your saved quest progress is ready.");
    }
  }

  function selectResumeNode(nodeId) {
    if (!Object.hasOwn(resumeNodes, nodeId)) {
      return;
    }

    activeResumeNode = nodeId;
    const alreadyUnlocked = progress.unlockedResumeNodes.includes(nodeId);
    if (!alreadyUnlocked) {
      progress.unlockedResumeNodes.push(nodeId);
      resumeBadgeMap[nodeId].forEach((badge) => {
        if (!progress.unlockedNodes.includes(badge)) {
          progress.unlockedNodes.push(badge);
        }
      });
      progress.xp += XP_PER_NODE;
      saveProgress();
    }

    renderResumeNode(nodeId);
    updateArena();
    announce(alreadyUnlocked
      ? `${resumeNodes[nodeId].title} entry reopened.`
      : `${resumeNodes[nodeId].title} unlocked · +${XP_PER_NODE} XP.`);
  }

  function observeProjects() {
    const projectCards = document.querySelectorAll("[data-project-discovery]");
    if (projectCards.length === 0) {
      return;
    }

    const discoverCard = (card) => {
      const id = card.dataset.projectDiscovery;
      const label = card.dataset.projectLabel || "Project";
      recordDiscovery("discoveredProjects", id, label, XP_PER_PROJECT);
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }
          observer.unobserve(entry.target);
          discoverCard(entry.target);
        });
      }, { threshold: 0.35 });

      projectCards.forEach((card) => observer.observe(card));
      return;
    }

    projectCards.forEach((card) => {
      card.addEventListener("click", () => discoverCard(card), { once: true });
    });
  }

  function submitRecruiterAnswer(event) {
    event.preventDefault();
    if (progress.challengeComplete) {
      announce("You already cleared the mini-quest. Reset progress to replay it.");
      return;
    }

    const question = recruiterQuestions[progress.quizIndex];
    const selected = quiz.querySelector('input[name="recruiter-answer"]:checked');
    if (!selected) {
      quizMessage.textContent = "Choose one answer before locking it in.";
      return;
    }

    if (selected.value !== question.answer) {
      quizMessage.textContent = "Not quite. Give it another try — the question stays open.";
      return;
    }

    progress.quizCorrect += 1;
    progress.quizIndex += 1;
    progress.xp += XP_PER_QUESTION;
    const finished = progress.quizIndex === recruiterQuestions.length;
    if (finished) {
      progress.challengeComplete = true;
      progress.xp += XP_FOR_CHALLENGE;
    }

    saveProgress();
    updateArena();
    if (finished) {
      quizMessage.textContent = `Three for three. ${question.correctMessage} +${XP_FOR_CHALLENGE} completion XP.`;
      announce(`Mini-quest complete · Verified Explorer badge unlocked. +${XP_PER_QUESTION + XP_FOR_CHALLENGE} XP.`);
      return;
    }

    quizMessage.textContent = `${question.correctMessage} +${XP_PER_QUESTION} XP.`;
    announce(`${question.correctMessage} +${XP_PER_QUESTION} XP.`);
  }

  function setResumeMode(cleanMode) {
    if (!viewToggle || !recruiterResume) {
      return;
    }

    document.body.classList.toggle("clean-resume-mode", cleanMode);
    recruiterResume.hidden = !cleanMode;
    viewToggle.setAttribute("aria-pressed", String(cleanMode));
    const label = viewToggle.querySelector("[data-toggle-label]");
    if (label) {
      label.textContent = cleanMode ? "Return to gamified mode" : "Switch to clean resume";
    }
    if (cleanMode) {
      recruiterResume.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element
      ? event.target.closest("[data-discovery-type='page']")
      : null;
    if (!target) {
      return;
    }

    const id = target.dataset.discoveryId;
    const label = target.dataset.discoveryLabel || pageNames[id] || "Page";
    recordDiscovery("discoveredPages", id, label, XP_PER_PAGE);
  });

  document.querySelectorAll("[data-resume-node]").forEach((button) => {
    button.addEventListener("click", () => selectResumeNode(button.dataset.resumeNode));
  });

  document.querySelectorAll("[data-stat]").forEach((button) => {
    button.addEventListener("click", () => {
      const story = document.getElementById(button.getAttribute("aria-controls"));
      if (!story) {
        return;
      }
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      story.hidden = expanded;
      button.classList.toggle("is-open", !expanded);
    });
  });

  if (quiz) {
    quiz.addEventListener("submit", submitRecruiterAnswer);
  }

  if (viewToggle) {
    viewToggle.addEventListener("click", () => {
      setResumeMode(viewToggle.getAttribute("aria-pressed") !== "true");
    });
  }

  if (printResume) {
    printResume.addEventListener("click", () => window.print());
  }

  if (resetButton) {
    resetButton.addEventListener("click", () => {
      progress = createProgress();
      activeResumeNode = null;
      saveProgress();

      document.querySelectorAll("[data-stat]").forEach((button) => {
        button.setAttribute("aria-expanded", "false");
        button.classList.remove("is-open");
        const story = document.getElementById(button.getAttribute("aria-controls"));
        if (story) {
          story.hidden = true;
        }
      });

      if (resumeDetailEmpty && resumeDetailContent) {
        resumeDetailEmpty.hidden = false;
        resumeDetailContent.hidden = true;
      }

      updateArena();
      const pageId = document.body.dataset.page;
      const pageLabel = pageNames[pageId] || `${pageId || "Current"} page`;
      recordDiscovery("discoveredPages", pageId, pageLabel, XP_PER_PAGE);
      announce("Progress reset. Your About visit is the first discovery (+10 XP).");
    });
  }

  updateArena();
  observeProjects();
  discoverCurrentPage();

  if (document.querySelector("[data-stat-fill]")) {
    window.requestAnimationFrame(() => {
      document.querySelectorAll("[data-stat]").forEach((button) => button.classList.add("is-animated"));
    });
  }

  if (progress.unlockedResumeNodes.length) {
    activeResumeNode = progress.unlockedResumeNodes[progress.unlockedResumeNodes.length - 1];
    renderResumeNode(activeResumeNode);
    updateResumeNodes();
  }
})();
