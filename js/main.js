(() => {
  "use strict";

  const STORAGE_KEY = "murad-cs-athlete-quest-v1";
  const XP_PER_PAGE = 10;
  const XP_PER_PROJECT = 10;
  const XP_PER_NODE = 20;
  const XP_FOR_CHALLENGE = 30;
  const rankLevels = [
    { xp: 0, name: "First Lap" },
    { xp: 30, name: "Pace Setter" },
    { xp: 70, name: "Code Athlete" },
    { xp: 120, name: "Arena Champion" },
  ];
  const skillNodes = {
    code: {
      note: "I like starting with a practical need, then building the smallest useful version I can test and improve.",
    },
    logic: {
      note: "When a problem feels big, I work through its smaller parts and check each assumption before moving on.",
    },
    mentor: {
      note: "Hour of Code showed me how much confidence a clear explanation can give someone trying code for the first time.",
    },
    hardware: {
      note: "Robotics makes software tangible: one sensor reading can change a robot's route and the next decision it makes.",
    },
  };
  const skillNodeNames = {
    code: "Code Sprinter",
    logic: "Logic Lifter",
    mentor: "Community Mentor",
    hardware: "Hardware Builder",
  };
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
  const nodeNote = document.getElementById("node-note");
  const quiz = document.getElementById("milestone-quiz");
  const submitAnswer = document.getElementById("submit-answer");
  const resetButton = document.getElementById("reset-quest");
  let storageAvailable = true;
  let persistenceNotice = "";
  let progress = loadProgress();
  let activeNode = progress.unlockedNodes.length
    ? progress.unlockedNodes[progress.unlockedNodes.length - 1]
    : null;

  function createProgress() {
    return {
      xp: 0,
      discoveredPages: [],
      discoveredProjects: [],
      unlockedNodes: [],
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

      return {
        xp: Math.floor(xp),
        discoveredPages: cleanStringList(parsed.discoveredPages),
        discoveredProjects: cleanStringList(parsed.discoveredProjects),
        unlockedNodes: cleanStringList(parsed.unlockedNodes).filter((node) => Object.hasOwn(skillNodes, node)),
        challengeComplete: parsed.challengeComplete === true,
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
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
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
    if (rankName) {
      rankName.textContent = current.name;
    }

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
    rankHint.textContent = "Top rank reached — arena champion.";
  }

  function updateBadges() {
    const badges = document.querySelectorAll("[data-badge]");
    let unlockedCount = 0;

    badges.forEach((badge) => {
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

    if (badgeCount) {
      badgeCount.textContent = String(unlockedCount);
    }
  }

  function updateNodes() {
    document.querySelectorAll("[data-skill-node]").forEach((button) => {
      const nodeId = button.dataset.skillNode;
      const unlocked = progress.unlockedNodes.includes(nodeId);
      button.classList.toggle("is-unlocked", unlocked);
      button.setAttribute("aria-pressed", String(nodeId === activeNode));
      const status = button.querySelector("[data-node-status]");
      if (status) {
        status.textContent = unlocked ? "Unlocked · select note" : `Unlock · ${XP_PER_NODE} XP`;
      }
    });
  }

  function updateArena() {
    if (xpCount) {
      xpCount.textContent = String(progress.xp);
    }
    if (pageCount) {
      pageCount.textContent = String(progress.discoveredPages.length);
    }
    if (projectCount) {
      projectCount.textContent = String(progress.discoveredProjects.length);
    }
    if (projectProgress) {
      projectProgress.max = 3;
      projectProgress.value = Math.min(progress.discoveredProjects.length, 3);
      projectProgress.textContent = `${projectProgress.value} / 3 projects`;
    }

    updateRank();
    updateBadges();
    updateNodes();

    if (progress.challengeComplete && quiz) {
      quiz.querySelectorAll('input[name="milestone"]').forEach((input) => {
        input.disabled = true;
        if (input.value === "hour-of-code") {
          input.checked = true;
        }
      });
      if (submitAnswer) {
        submitAnswer.disabled = true;
        submitAnswer.textContent = "Challenge complete";
      }
    }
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
      announce(`Welcome back. Your saved quest progress is ready.`);
    }
  }

  function showNodeNote(nodeId) {
    if (!nodeNote || !skillNodes[nodeId]) {
      return;
    }

    nodeNote.textContent = skillNodes[nodeId].note;
  }

  function selectNode(nodeId) {
    if (!Object.hasOwn(skillNodes, nodeId)) {
      return;
    }

    activeNode = nodeId;
    const alreadyUnlocked = progress.unlockedNodes.includes(nodeId);
    if (!alreadyUnlocked) {
      progress.unlockedNodes.push(nodeId);
      progress.xp += XP_PER_NODE;
      saveProgress();
    }

    showNodeNote(nodeId);
    updateArena();
    announce(
      alreadyUnlocked
        ? `${skillNodeNames[nodeId]} note selected.`
        : `Skill node unlocked · +${XP_PER_NODE} XP and a new badge.`,
    );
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

  function preselectMilestoneFromQuery() {
    if (!quiz || progress.challengeComplete) {
      return;
    }

    const milestone = new URLSearchParams(window.location.search).get("milestone");
    if (!milestone) {
      return;
    }

    const matchingAnswer = [...quiz.querySelectorAll('input[name="milestone"]')]
      .find((input) => input.value === milestone);
    if (!matchingAnswer) {
      return;
    }

    matchingAnswer.checked = true;
    announce(`Milestone "${milestone}" selected from the link. Check your answer when ready.`);
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("[data-discovery-type='page']") : null;
    if (!target) {
      return;
    }

    const id = target.dataset.discoveryId;
    const label = target.dataset.discoveryLabel || pageNames[id] || "Page";
    recordDiscovery("discoveredPages", id, label, XP_PER_PAGE);
  });

  document.querySelectorAll("[data-skill-node]").forEach((button) => {
    button.addEventListener("click", () => selectNode(button.dataset.skillNode));
  });

  if (quiz) {
    quiz.addEventListener("submit", (event) => {
      event.preventDefault();
      if (progress.challengeComplete) {
        announce("You already cleared this challenge. Reset the quest to replay it.");
        return;
      }

      const selected = quiz.querySelector('input[name="milestone"]:checked');
      if (!selected) {
        announce("Choose a milestone before checking your answer.");
        return;
      }

      if (selected.value !== "hour-of-code") {
        announce("Not that one. Think about the school outreach initiative.");
        return;
      }

      progress.challengeComplete = true;
      progress.xp += XP_FOR_CHALLENGE;
      saveProgress();
      updateArena();
      announce(`Correct — Hour of Code connects to mentoring school students. +${XP_FOR_CHALLENGE} XP.`);
    });
  }

  if (resetButton) {
    resetButton.addEventListener("click", () => {
      progress = createProgress();
      activeNode = null;
      saveProgress();

      if (quiz) {
        quiz.reset();
        quiz.querySelectorAll("input").forEach((input) => {
          input.disabled = false;
        });
      }
      if (submitAnswer) {
        submitAnswer.disabled = false;
        submitAnswer.textContent = "Check my answer";
      }
      if (nodeNote) {
        nodeNote.textContent = "Choose a node to unlock its badge and reveal a note from my learning path.";
      }

      updateArena();
      const pageId = document.body.dataset.page;
      const pageLabel = pageNames[pageId] || `${pageId || "Current"} page`;
      recordDiscovery("discoveredPages", pageId, pageLabel, XP_PER_PAGE);
      announce(`Quest reset. Your current About visit is the first discovery (+${XP_PER_PAGE} XP).`);
    });
  }

  updateArena();
  observeProjects();
  discoverCurrentPage();
  preselectMilestoneFromQuery();
  if (activeNode) {
    showNodeNote(activeNode);
  }
})();
