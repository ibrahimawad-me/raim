import type { UiLanguage } from "@/lib/storage";
import type { PdfCategory, Question, WorkspaceTab } from "@/types/curriculum";

export interface ResolvedQuestionExplanation {
  text: string;
  lang: "ar" | "en";
  hasBoth: boolean;
  ar?: string;
  en?: string;
}

/**
 * Resolves a question's bilingual explanation with Masri (`explanationAr`) as default
 * when present, falling back safely to `explanationEn` or legacy `explanation`.
 */
export function resolveQuestionExplanation(
  question: Pick<Question, "explanation" | "explanationAr" | "explanationEn">,
  preferredLang: "ar" | "en" = "ar"
): ResolvedQuestionExplanation {
  const ar = question.explanationAr?.trim() || undefined;
  const en = question.explanationEn?.trim() || undefined;
  const legacy = question.explanation?.trim() || "";
  const hasBoth = Boolean(ar && en);

  let text = "";
  let lang: "ar" | "en" = "en";

  if (preferredLang === "en") {
    if (en) {
      text = en;
      lang = "en";
    } else if (ar) {
      text = ar;
      lang = "ar";
    } else {
      text = legacy;
      lang = /[\u0600-\u06FF]/.test(legacy) ? "ar" : "en";
    }
  } else {
    if (ar) {
      text = ar;
      lang = "ar";
    } else if (en) {
      text = en;
      lang = "en";
    } else {
      text = legacy;
      lang = /[\u0600-\u06FF]/.test(legacy) ? "ar" : "en";
    }
  }

  return { text, lang, hasBoth, ar, en };
}

export interface UiCopy {
  nav: {
    home: string;
    subjects: string;
    compiler: string;
    leaderboard: string;
    allSubjects: string;
    termTag: string;
    live: string;
    archived: string;
    soon: string;
    intro: string;
    replayIntro: string;
    switchThemeToDark: string;
    switchThemeToLight: string;
    dataAndBackup: string;
    selectSubject: string;
    langLabel: string;
    search: string;
    tactileSound: string;
    soundOnToast: string;
    soundOffToast: string;
    preferences: string;
    appearanceLabel: string;
    themeDarkShort: string;
    themeLightShort: string;
    soundOnShort: string;
    soundOffShort: string;
    howRaimWorks: string;
    keyboardShortcuts: string;
  };
  intro: {
    caption: string;
    founder: string;
    skip: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    continueLearning: string;
    exploreCourses: string;
    statQuestionsLabel: string;
    statYearsValue: string;
    statYearsLabel: string;
    statAccessValue: string;
    statAccessLabel: string;
    statStorageValue: string;
    statStorageLabel: string;
    quickPracticeCta: string;
    resumePrefix: string;
    openCompilerCta: string;
    trustQuestions: string;
    trustNoLogin: string;
    trustOffline: string;
    trustLab: string;
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    warmupCta: string;
    close: string;
  };
  quickPractice: {
    eyebrow: string;
    title: string;
    chooseSubject: string;
    chooseMode: string;
    unseenCount: (n: number) => string;
    allSeenCount: (total: number) => string;
    lastOpenedTag: string;
    nextExamTag: string;
    modeWarmupTitle: string;
    modeWarmupMeta: string;
    modeWarmupDesc: string;
    modeRapidTitle: string;
    modeRapidMeta: string;
    modeRapidDesc: string;
    modeSmartTitle: string;
    modeSmartMeta: string;
    modeSmartDesc: string;
    modeMistakesTitle: string;
    modeMistakesActiveMeta: (n: number) => string;
    modeMistakesEmptyMeta: string;
    modeMistakesDesc: string;
    startCta: string;
    warmupSessionTitle: (code: string) => string;
    rapidSessionTitle: (code: string) => string;
    mistakesSessionTitle: (code: string) => string;
    close: string;
  };
  updates: {
    latestDrops: string;
    droppingNext: string;
    newBadge: string;
    stripFootnote: string;
  };
  curriculum: {
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    levelLabel: string;
    semesterLabel: string;
    trackLabel: string;
    levelShort: (level: number) => string;
    semesterShort: (semester: number) => string;
    questionsUnit: string;
    lecturesUnit: string;
    masteryLabel: string;
    openSubject: string;
    comingSoon: string;
    inPreparation: string;
    readyForDrop: string;
    completedArchive: string;
    completedDrawerTitle: string;
    completedDrawerCount: (count: number) => string;
    markDone: string;
    restoreCourse: string;
    markedDoneBadge: string;
    examFinishedBadge: string;
    allActiveDoneTitle: string;
    allActiveDoneBody: string;
    examDaysRemaining: (days: number) => string;
    examTomorrow: (time: string) => string;
    examToday: (time?: string) => string;
    emptyTermTitle: string;
    emptyTermBody: string;
    updatedLabel: string;
    nativeAr: string;
    nativeEn: string;
    activeCoursesHeading: string;
    questionsShort: (n: number) => string;
    notesMeta: (n: number) => string;
    actionNotes: string;
    actionExamBank: string;
    actionWarmup: string;
    progressAnswered: (answered: number, total: number) => string;
    milestoneFirst: (current: number, target: number) => string;
    milestoneNextGoal: (current: number, target: number) => string;
    milestoneGoalTag: (target: number) => string;
  };
  colophon: {
    eyebrow: string;
    statement: string;
    universityLine: string;
    aboutButton: string;
  };
  about: {
    eyebrow: string;
    name: string;
    role: string;
    body: string;
    directChannelsTitle: string;
    linkedinLabel: string;
    emailLabel: string;
    whatsappLabel: string;
    copyEmail: string;
    copiedEmail: string;
    emailCopiedToast: string;
    close: string;
  };
  report: {
    title: string;
    subtitle: string;
    itemLabel: string;
    placeholder: string;
    cancel: string;
    submit: string;
    submittedToast: string;
    generalContext: string;
  };
  backup: {
    title: string;
    subtitle: string;
    storedItems: string;
    lastSubject: string;
    trackedSubjects: string;
    savedLessons: string;
    exportBtn: string;
    importBtn: string;
    exportToast: string;
    importSuccessToast: string;
    importErrorMsg: string;
    resetLabel: string;
    resetBtn: string;
    resetConfirmPrompt: string;
    resetCancel: string;
    resetConfirmBtn: string;
    resetDoneToast: string;
    close: string;
  };
  compilerPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    presetLabel: string;
    copy: string;
    copied: string;
    reset: string;
    stdinTitle: string;
    stdoutTitle: string;
    runCode: string;
    running: string;
    runningPrefix: string;
    ready: string;
    compiledOk: string;
    compileError: string;
    runtimeError: string;
    emptyPrompt: string;
    phase2Note: string;
    offlineFallbackNote: string;
    offlinePreviewBadge: string;
    loadedFromLearn: (source: string) => string;
    loadedFromNotice: (source: string) => string;
    dismissNotice: string;
    tabCode: string;
    tabInput: string;
    tabOutput: string;
    copyOutput: string;
    outputCopied: string;
    clearOutput: string;
    expandPane: string;
    restorePane: string;
    cachedBadge: string;
    emptyStdinWarning: string;
    stdinPlaceholder: string;
    linesCount: (count: number) => string;
    resizeEditorAria: string;
    resizeIoAria: string;
    cancelRun: string;
    postRunEmptyStdinHint: string;
    focusInputBtn: string;
  };
  leaderboardPage: {
    eyebrow: string;
    title: string;
    subtitle: string;
    privacyBanner: string;
    joinBtn: string;
    editNameBtn: string;
    colRank: string;
    colStudent: string;
    colScore: string;
    colSolved: string;
    colStreak: string;
    colStatus: string;
    youBadge: string;
    localOnlyStatus: string;
    verifiedStatus: string;
    modalTitle: string;
    modalBody: string;
    modalPlaceholder: string;
    modalPhase2Note: string;
    modalCancel: string;
    modalSave: string;
    nameSavedToast: string;
    defaultLocalName: string;
  };
  footer: {
    credit: string;
    reportMistake: string;
    shortcuts: string;
    aboutRaim: string;
  };
  shortcuts: {
    title: string;
    subtitle: string;
    selectOption: string;
    navigate: string;
    toggleHint: string;
    toggleBookmark: string;
    toggleFlag: string;
    openHelp: string;
    openSpotlight: string;
    toggleFocus: string;
    close: string;
  };
  palette: {
    placeholder: (totalQuestions: number) => string;
    emptyTitle: string;
    emptyHint: string;
    tryLabel: string;
    navigateHint: string;
    openHint: string;
    closeHint: string;
    categories: {
      courses: string;
      lessons: string;
      questions: string;
      labs: string;
      actions: string;
    };
  };
  focus: {
    enter: string;
    exit: string;
    pillText: string;
  };
  pulse: {
    title: string;
    streakLabel: (days: number) => string;
    todayCount: (count: number) => string;
    goalMet: string;
    tooltip: (dateLabel: string, count: number) => string;
    less: string;
    more: string;
  };
  lockIn: {
    pillText: string;
  };
  smartSession: {
    title: string;
    shortTitle: string;
    durationBadge: string;
    startBtn: string;
    sessionTitle: (code: string) => string;
    mistakesUnit: (n: number) => string;
    difficultUnit: (n: number) => string;
    unseenUnit: (n: number) => string;
    reviewUnit: (n: number) => string;
    daysToExam: (days: number) => string;
    examToday: string;
  };
  sharing: {
    shareQuestion: string;
    linkCopiedToast: string;
    sharedModalEyebrow: string;
    tryOptionsHint: string;
    revealAnswer: string;
    practiceFullBank: string;
    close: string;
    saveResultCard: string;
    savingResultCard: string;
    resultCardSavedToast: string;
    resultCardSharedToast: string;
  };
  offline: {
    pillText: string;
  };
  formulaDrawer: {
    eyebrow: string;
    searchPlaceholder: string;
    allGroups: string;
    constantsTitle: string;
    trapLabel: string;
    noResults: string;
    close: string;
  };
  workspace: {
    backToCurriculum: string;
    switchSubject: string;
    levelPrefix: string;
    semesterPrefix: string;
    updatedLabel: string;
    mcqLabel: string;
    tfLabel: string;
    pdfsLabel: string;
    continueLesson: string;
    startLearning: string;
    notFoundTitle: string;
    notFoundBody: string;
    comingSoonNotice: string;
    tabs: Record<WorkspaceTab, string>;
    overview: {
      mastery: string;
      lessonsRead: string;
      attemptsLogged: string;
      activeMistakes: string;
      verifiedMcq: string;
      verifiedTf: string;
      vaultTitle: string;
      vaultSubtitle: string;
      filterAll: string;
      categories: Record<PdfCategory, string>;
      viewPdf: string;
      downloadPdf: string;
      openFullPdf: string;
      externalLinkBadge: string;
      emptyPdfs: string;
      emptyFilteredPdfs: string;
      previewTitle: string;
      previewNote: string;
      closePreview: string;
      downloadStartedToast: string;
      newBadge: string;
    };
    learn: {
      chaptersHeading: string;
      overviewAndPdfs: string;
      overviewShort: string;
      copyLink: string;
      linkCopied: string;
      lessonLinkCopiedToast: string;
      practiceUnitHeading: string;
      practiceUnitMatched: (count: number) => string;
      practiceUnitFallback: string;
      practiceThisUnit: string;
      runInLab: string;
      lessonModeEn: string;
      lessonModeMasri: string;
      lessonModeAria: string;
      examTrapsHeading: string;
      masriReferenceBlocksHeading: string;
      formulasBtn: string;
      mobileMenuButton: string;
      closeDrawer: string;
      examPill: string;
      readProgress: (done: number, total: number) => string;
      updatedLabel: string;
      reportMistake: string;
      copyCode: string;
      copiedCode: string;
      tryInCompiler: string;
      openInCompiler: string;
      keyTakeawaysTitle: string;
      comparisonTitle: string;
      formulaSymbolsTitle: string;
      symbolCol: string;
      meaningCol: string;
      unitCol: string;
      workedExampleTitle: string;
      givenLabel: string;
      resultLabel: string;
      trapsTitle: string;
      practiceLectureCta: (count: number) => string;
      examNoteTitle: string;
      rememberTitle: string;
      quickSummaryTitle: string;
      markAsRead: string;
      markedAsRead: string;
      markedToast: string;
      unmarkedToast: string;
      masteredProgress: (done: number, total: number) => string;
      markAsMastered: string;
      masteredLabel: string;
      masteredToast: string;
      unmasteredToast: string;
      practiceInBanks: string;
      saveLecturePdf: string;
      generatingLecturePdf: string;
      lecturePdfSavedToast: string;
      lecturePdfErrorToast: string;
      expandAllSolutions: string;
      collapseAllSolutions: string;
      showSolution: string;
      hideSolution: string;
      revealAnswer: string;
      hideAnswer: string;
      finalAnswerLabel: string;
      traceTableTitle: string;
      selfCheckTitle: string;
      keyTakeawayLabel: string;
      minutesRead: (min: number) => string;
      previousLecture: string;
      nextLecture: string;
      previousLesson: string;
      nextLesson: string;
      emptyTitle: string;
      emptyBody: string;
    };
    examNight: {
      title: string;
      subtitle: string;
      savePdfButton: string;
      generatingPdf: string;
      pdfSavedToast: string;
      pdfErrorToast: string;
      keyNumbersTitle: string;
      distinctionsTitle: string;
      formulasTitle: string;
      examTrapLabel: string;
      emptyTitle: string;
      emptyBody: string;
    };
    banks: {
      topViews: {
        bank: string;
        studio: string;
      };
      rapidFireBtn: string;
      formulasBtn: string;
      milestoneStripStart: (target: number) => string;
      milestoneStripProgress: (
        current: number,
        target: number,
        total: number
      ) => string;
      subViews: {
        models: string;
        builder: string;
        browser: string;
      };
      models: {
        subtitle: string;
        coverageMatrixBtn: string;
        hideMatrixBtn: string;
        matrixTitle: string;
        lectureCol: string;
        totalCol: string;
        modelTitle: (num: number) => string;
        questionsCount: (count: number) => string;
        notStarted: string;
        inProgress: string;
        completed: (pct: number) => string;
        startModel: string;
        resumeModel: string;
        retakeModel: string;
        reviewLast: string;
        modeLabel: string;
        practiceModeShort: string;
        examModeShort: string;
        progressMeta: (answered: number, total: number) => string;
        emptyBank: string;
      };
      builder: {
        title: string;
        subtitle: string;
        modeLabel: string;
        practiceMode: string;
        practiceDesc: string;
        examMode: string;
        examDesc: string;
        scopeLabel: string;
        scopeAll: string;
        scopeMcq: string;
        scopeTf: string;
        scopeDoctor: string;
        scopeMistakes: string;
        scopeBookmarked: string;
        scopeUnsolved: string;
        lecturePrefix: string;
        countLabel: string;
        countAll: string;
        timerLabel: string;
        timerNone: string;
        minutesShort: (m: number) => string;
        optionsLabel: string;
        shuffleQuestions: string;
        shuffleOptions: string;
        matchingCount: (count: number) => string;
        noMatchHint: string;
        startSession: string;
      };
      browser: {
        searchPlaceholder: string;
        clearSearch: string;
        printPdf: string;
        allLectures: string;
        allSources: string;
        allMastery: string;
        masteryMastered: string;
        masteryImproving: string;
        masteryNeedsPractice: string;
        masteryUnsolved: string;
        masteryDifficult: string;
        showAnswers: string;
        showExplanations: string;
        showingCount: (shown: number, total: number) => string;
        noResults: string;
        correctAnswerLabel: string;
        explanationLabel: string;
        verifiedSourcesBadge: string;
        explanationMasriLabel: string;
        explanationEnLabel: string;
        traceTableLabel: string;
        clearFilters: string;
        presetMyMistakes: string;
        presetExamReady: string;
        presetUnsolved: string;
        startQuizCta: (count: number) => string;
        lengthAll: string;
        shuffleToggle: string;
        runInCompiler: string;
        draftBannerTitle: (answered: number, total: number) => string;
        draftResumeBtn: string;
        draftDiscardBtn: string;
        draftDiscardedToast: string;
        draftResumedToast: string;
        essaysHeading: string;
        essaysSubtitle: string;
        essayPromptLabel: string;
        essayExpectedOutputLabel: string;
        essayShowSolution: string;
        essayHideSolution: string;
        essayWalkthroughLabel: string;
        essaySolveInCompiler: string;
        essayNoLinqTag: string;
      };
      badges: {
        mcq: string;
        tf: string;
        doctor: string;
        "past-exam": string;
        "lab-assignment": string;
        lecture: string;
        difficult: string;
        conflictTitle: string;
      };
      runner: {
        backToStudio: string;
        navigatorTitle: string;
        openNavigator: string;
        closeNavigator: string;
        questionCounter: (current: number, total: number) => string;
        answeredCounter: (answered: number, total: number) => string;
        timeLeft: string;
        timeUpToast: string;
        showHint: string;
        hideHint: string;
        hintLabel: string;
        bookmark: string;
        bookmarked: string;
        bookmarkAddedToast: string;
        bookmarkRemovedToast: string;
        flag: string;
        flagged: string;
        fontSmaller: string;
        fontLarger: string;
        shortcutsBtn: string;
        reportMistake: string;
        correctFeedback: string;
        wrongFeedback: string;
        correctAnswerIs: string;
        markAsGuess: string;
        markedForReview: string;
        guessAddedToast: string;
        guessRemovedToast: string;
        rapidFireLabel: string;
        rapidFireToggle: string;
        rapidAutoAdvance: string;
        rapidShowExplanation: string;
        rapidHideExplanation: string;
        formulasShort: string;
        previous: string;
        next: string;
        finishAndSubmit: string;
        finishAndView: string;
        confirmFinishTitle: string;
        confirmFinishBody: (
          answered: number,
          total: number,
          unanswered: number
        ) => string;
        keepSolving: string;
        submitNow: string;
        sessionSavedToast: (score: number, total: number, pct: number) => string;
        unansweredLabel: string;
      };
      results: {
        completedLabel: string;
        gradeLabel: (grade: string) => string;
        correctStat: string;
        incorrectStat: string;
        timeStat: string;
        accuracyStat: string;
        drillMistakes: (count: number) => string;
        retakeSession: string;
        backToStudio: string;
        lectureBreakdownTitle: string;
        reviewTitle: string;
        filterAll: string;
        filterWrong: string;
        filterCorrect: string;
        filterBookmarked: string;
        yourAnswer: string;
        correctAnswer: string;
        unanswered: string;
        noFilterItems: string;
        reviewGradeText: string;
      };
    };
    mistakes: {
      topViews: {
        mistakes: string;
        flashcards: string;
      };
      subViews: {
        analytics: string;
        flashcards: string;
        bookmarks: string;
        history: string;
      };
      kpiSolved: string;
      kpiAccuracy: string;
      kpiHistoricalMistakes: string;
      kpiBestStreak: string;
      masteryRingLabel: string;
      masteryRuleCaption: string;
      lifecycleTitle: string;
      stageNeedsPractice: string;
      stageImproving: string;
      stageMastered: string;
      drillsTitle: string;
      drillAll: string;
      drillUnmastered: string;
      drillDifficult: string;
      drillQuickMix: string;
      lectureInsightsTitle: string;
      strongestLecture: string;
      weakestLecture: string;
      noLectureData: string;
      mistakesListTitle: string;
      missedCount: (n: number) => string;
      streakProgress: (cur: number) => string;
      lastWrongLabel: string;
      correctAnswerLabel: string;
      guessedBadge: string;
      guessedReviewNote: string;
      emptyMistakesTitle: string;
      emptyMistakesBody: string;
      flashcards: {
        scopeAll: string;
        scopeMistakes: string;
        scopeBookmarked: string;
        cardCounter: (idx: number, total: number) => string;
        flipHint: string;
        flipHintTouch: string;
        showOptions: string;
        clickToReveal: string;
        tapToReveal: string;
        clickToFlipBack: string;
        tapToFlipBack: string;
        verifiedAnswer: string;
        previous: string;
        next: string;
        reviewAgain: string;
        gotIt: string;
        againToast: string;
        gotItToast: string;
        emptyScope: string;
      };
      bookmarks: {
        title: string;
        quizBookmarksBtn: (count: number) => string;
        removeBtn: string;
        emptyTitle: string;
        emptyBody: string;
      };
      history: {
        title: string;
        reviewBtn: string;
        scoreLabel: string;
        accuracyLabel: string;
        durationLabel: string;
        emptyTitle: string;
        emptyBody: string;
      };
    };
    practical: {
      filterAll: string;
      filterExpected: string;
      statusAll: string;
      statusSolved: string;
      statusUnsolved: string;
      expectedBadge: string;
      solvedBadge: string;
      unsolvedBadge: string;
      openProblem: string;
      allProblems: string;
      ioContract: string;
      sampleInput: string;
      expectedOutput: string;
      copy: string;
      copied: string;
      showHint: string;
      hideHint: string;
      resetCode: string;
      runSample: string;
      submitSolution: string;
      running: string;
      passedBanner: string;
      failedBanner: string;
      compilerErrorLabel: string;
      testCaseLabel: (index: number) => string;
      hiddenCaseLabel: string;
      actualOutput: string;
      casesSummary: (passed: number, total: number, ms: number) => string;
      solvedToast: string;
      emptyFiltered: string;
    };
    placeholders: {
      banksTitle: string;
      banksBody: string;
      banksStep: string;
      mistakesTitle: string;
      mistakesBody: string;
      mistakesStep: string;
      practicalTitle: string;
      practicalBody: string;
      practicalStep: string;
    };
  };
}

export const UI_COPY: Record<UiLanguage, UiCopy> = {
  en: {
    nav: {
      home: "Home",
      subjects: "Subjects",
      compiler: "Compiler",
      leaderboard: "Leaderboard",
      allSubjects: "All courses",
      termTag: "L1 · S1",
      live: "Active",
      archived: "Archive",
      soon: "Soon",
      intro: "Intro",
      replayIntro: "Replay intro sequence",
      switchThemeToDark: "Switch to dark appearance",
      switchThemeToLight: "Switch to light appearance",
      dataAndBackup: "Data & Backup",
      selectSubject: "Jump to subject",
      langLabel: "Interface language",
      search: "Search",
      tactileSound: "Tactile Sound",
      soundOnToast: "Tactile sound enabled",
      soundOffToast: "Tactile sound muted",
      preferences: "Preferences",
      appearanceLabel: "Appearance",
      themeDarkShort: "Dark",
      themeLightShort: "Light",
      soundOnShort: "On",
      soundOffShort: "Off",
      howRaimWorks: "How Raim Works",
      keyboardShortcuts: "Keyboard Shortcuts",
    },
    intro: {
      caption: "4-Year Computer Science Curriculum",
      founder: "Designed & Built by Ibrahim Awad",
      skip: "Skip",
    },
    hero: {
      eyebrow: "Computing & Engineering · Level 1 – 4",
      title: "Every lecture, bank, and lab. One quiet home.",
      subtitle:
        "Pick a course below for structured notes, verified exam banks, or a quick warmup.",
      continueLearning: "Continue Learning",
      exploreCourses: "Explore Courses",
      statQuestionsLabel: "Verified Questions",
      statYearsValue: "4-Year",
      statYearsLabel: "Architecture",
      statAccessValue: "Zero",
      statAccessLabel: "Login Wall",
      statStorageValue: "Local",
      statStorageLabel: "Offline-First Sync",
      quickPracticeCta: "Quick Practice",
      resumePrefix: "Resume",
      openCompilerCta: "Open Compiler",
      trustQuestions: "Verified Questions",
      trustNoLogin: "No Login Required",
      trustOffline: "Offline Ready",
      trustLab: "Live C# & C++ Lab",
    },
    howItWorks: {
      eyebrow: "Platform Overview",
      title: "Three quiet tools. Zero clutter.",
      subtitle:
        "Everything for the semester lives in one place — no login, no scattered files.",
      step1Title: "Structured Notes",
      step1Body:
        "Textbook-clear modules, boxed formulas, and step-by-step worked examples.",
      step2Title: "Verified Exam Banks",
      step2Body:
        "Official course banks and past sheets with instant grading and clear explanations.",
      step3Title: "Automatic Mistake Mastery",
      step3Body:
        "Every missed question is saved automatically until you answer it right twice in a row.",
      warmupCta: "Start 5-Q Warmup",
      close: "Close",
    },
    quickPractice: {
      eyebrow: "Session Launcher",
      title: "Quick Practice",
      chooseSubject: "Choose Subject",
      chooseMode: "Choose Mode",
      unseenCount: (n) => `${n} unseen`,
      allSeenCount: (total) => `${total} Qs · All seen`,
      lastOpenedTag: "Recent",
      nextExamTag: "Next exam",
      modeWarmupTitle: "5-Question Warmup",
      modeWarmupMeta: "~2 min",
      modeWarmupDesc: "Fastest zero-friction start with 5 targeted questions.",
      modeRapidTitle: "Rapid-Fire",
      modeRapidMeta: "10 Qs · 1-Thumb",
      modeRapidDesc: "Thumb-anchored phone cards for fast late-night drills.",
      modeSmartTitle: "10-Min Smart Session",
      modeSmartMeta: "12 Qs · 10m",
      modeSmartDesc:
        "Prioritizes weak spots and unseen doctor-bank questions.",
      modeMistakesTitle: "Mistake Review",
      modeMistakesActiveMeta: (n) => (n === 1 ? "1 mistake" : `${n} mistakes`),
      modeMistakesEmptyMeta: "No mistakes yet",
      modeMistakesDesc:
        "Clear active mistakes with the 2-streak mastery rule.",
      startCta: "Start Practice",
      warmupSessionTitle: (code) => `${code} · 5-Question Warmup`,
      rapidSessionTitle: (code) => `${code} · Rapid-Fire`,
      mistakesSessionTitle: (code) => `${code} · Mistake Review`,
      close: "Close",
    },
    updates: {
      latestDrops: "Latest drops",
      droppingNext: "Dropping next",
      newBadge: "NEW",
      stripFootnote:
        "Direct links for every lecture, PDF, and exam-night sheet replace scattered chat files.",
    },
    curriculum: {
      sectionEyebrow: "4-Year Curriculum",
      sectionTitle: "Select a course to open its workspace.",
      sectionSubtitle: "Filter subjects by academic level and semester.",
      levelLabel: "Academic level",
      semesterLabel: "Academic semester",
      trackLabel: "Academic track",
      levelShort: (level) => `L${level}`,
      semesterShort: (semester) => `Sem ${semester}`,
      questionsUnit: "questions",
      lecturesUnit: "lectures",
      masteryLabel: "Mastery",
      openSubject: "Open workspace",
      comingSoon: "Coming soon",
      inPreparation: "In preparation",
      readyForDrop: "Workspace ready · Content dropping soon",
      completedArchive: "Completed · Archive",
      completedDrawerTitle: "Completed Courses",
      completedDrawerCount: (count) =>
        count === 1 ? "1 course" : `${count} courses`,
      markDone: "Mark Done",
      restoreCourse: "Restore",
      markedDoneBadge: "Marked done",
      examFinishedBadge: "Exam finished",
      allActiveDoneTitle: "All active exams completed for this track.",
      allActiveDoneBody:
        "Expand Completed Courses below to revise past banks and notes.",
      examDaysRemaining: (days) =>
        days === 1 ? "1 day to exam" : `${days} days to exam`,
      examTomorrow: (time) => `Tomorrow · ${time}`,
      examToday: (time) => (time ? `Exam Today · ${time}` : "Exam Today"),
      emptyTermTitle: "No subjects published for this term yet.",
      emptyTermBody:
        "Level 1, Semester 1 courses are currently active. Additional semesters will appear as materials are verified.",
      updatedLabel: "Updated",
      nativeAr: "AR",
      nativeEn: "EN",
      activeCoursesHeading: "Courses",
      questionsShort: (n) => `${n} Qs`,
      notesMeta: (n) => (n === 1 ? "1 Lecture" : `${n} Lectures`),
      actionNotes: "Notes",
      actionExamBank: "Exam Bank",
      actionWarmup: "5-Q Warmup",
      progressAnswered: (answered, total) => `${answered}/${total} solved`,
      milestoneFirst: (current, target) => `${current} / ${target} to first milestone`,
      milestoneNextGoal: (current, target) =>
        `${current} / ${target} · Next goal: ${target} Qs`,
      milestoneGoalTag: (target) => `Goal ${target}`,
    },
    colophon: {
      eyebrow: "Designed & Built by Ibrahim Awad",
      statement:
        "Built for Computer Science undergraduates to replace scattered files with one calm, verified academic home.",
      universityLine: "Founder & Architect · Computer Science",
      aboutButton: "About Raim",
    },
    about: {
      eyebrow: "Founder Colophon",
      name: "Ibrahim Awad",
      role: "Founder & Architect · Computer Science",
      body: "Raim was engineered to replace buried WhatsApp PDFs and fragmented single-use quiz files with one calm, permanent academic home built to last all four years.",
      directChannelsTitle: "Direct Channels",
      linkedinLabel: "LinkedIn",
      emailLabel: "Email",
      whatsappLabel: "WhatsApp",
      copyEmail: "Copy",
      copiedEmail: "Copied",
      emailCopiedToast: "Email copied to clipboard",
      close: "Close",
    },
    report: {
      title: "Report a mistake",
      subtitle:
        "Flag a typo, wrong key, or unclear explanation so it can be verified and corrected.",
      itemLabel: "Reference",
      placeholder: "Describe the correction briefly...",
      cancel: "Cancel",
      submit: "Save report",
      submittedToast: "Report logged locally",
      generalContext: "General Platform",
    },
    backup: {
      title: "Data & Backup",
      subtitle:
        "All study progress, mistake mastery, bookmarks, and preferences stay stored locally in this browser.",
      storedItems: "Schema version",
      lastSubject: "Last opened course",
      trackedSubjects: "Tracked subjects",
      savedLessons: "Lessons marked read",
      exportBtn: "Export Backup (.json)",
      importBtn: "Import Backup (.json)",
      exportToast: "Backup JSON downloaded",
      importSuccessToast: "Backup restored successfully",
      importErrorMsg:
        "Invalid backup file. Choose a valid Raim backup JSON export.",
      resetLabel: "Clear all local study data",
      resetBtn: "Reset All Data",
      resetConfirmPrompt: "Permanently wipe local progress and history?",
      resetCancel: "Cancel",
      resetConfirmBtn: "Confirm Wipe",
      resetDoneToast: "Local study data reset",
      close: "Done",
    },
    compilerPage: {
      eyebrow: "Sandbox Workbench",
      title: "Interactive Compiler",
      subtitle:
        "Compile and execute real C# (.NET 10) and C++ 20 code with custom stdin input, compiler diagnostics, and automatic offline fallback.",
      presetLabel: "Preset",
      copy: "Copy",
      copied: "Copied",
      reset: "Reset",
      stdinTitle: "Input (stdin)",
      stdoutTitle: "Output (stdout)",
      runCode: "Run",
      running: "Compiling & Running...",
      runningPrefix: "Running…",
      ready: "Ready",
      compiledOk: "Executed",
      compileError: "Compile Error",
      runtimeError: "Runtime Error",
      emptyPrompt: "Press Run (⌘↵ / Ctrl↵) to compile and execute your code.",
      phase2Note:
        "Edge execution via Compiler Explorer (.NET 10 & GCC 14) with 3s hedged Wandbox fallback and instant LRU cache.",
      offlineFallbackNote:
        "Live compiler is temporarily unreachable — showing deterministic offline preview.",
      offlinePreviewBadge: "Offline Preview",
      loadedFromLearn: (source) => `Loaded from ${source} Learn`,
      loadedFromNotice: (source) => `Loaded from ${source}`,
      dismissNotice: "Dismiss",
      tabCode: "Code",
      tabInput: "Input",
      tabOutput: "Output",
      copyOutput: "Copy Output",
      outputCopied: "Output copied",
      clearOutput: "Clear",
      expandPane: "Expand pane",
      restorePane: "Restore split",
      cachedBadge: "0 ms · Cached",
      emptyStdinWarning: "Reads input — stdin is empty",
      stdinPlaceholder: "Provide program stdin values here (one line or token per read)...",
      linesCount: (count) => `${count} lines`,
      resizeEditorAria: "Drag to resize editor and console width",
      resizeIoAria: "Drag to resize input and output height",
      cancelRun: "Cancel",
      postRunEmptyStdinHint:
        "Your program asked for input, but the Input box is empty — enter each input on its own line above, then click Run.",
      focusInputBtn: "Focus Input",
    },
    leaderboardPage: {
      eyebrow: "Optional Rankings",
      title: "Leaderboard",
      subtitle:
        "Privacy-first academic standings without forcing any student to sign in.",
      privacyBanner:
        "Zero PII exposed — only optional display names, solved counts, accuracy, and streaks appear publicly.",
      joinBtn: "Join Leaderboard",
      editNameBtn: "Edit Display Name",
      colRank: "#",
      colStudent: "Student",
      colScore: "Score",
      colSolved: "Solved",
      colStreak: "Best Streak",
      colStatus: "Sync",
      youBadge: "You",
      localOnlyStatus: "Local preview",
      verifiedStatus: "Sample board",
      modalTitle: "Optional Leaderboard Profile",
      modalBody:
        "Studying on Raim never requires an account. Set a display name to preview your local standing; verified cloud sync arrives in Phase 2.",
      modalPlaceholder: "Public display name...",
      modalPhase2Note:
        "Cloud verification and cross-device sync are scheduled for Phase 2.",
      modalCancel: "Cancel",
      modalSave: "Save Name",
      nameSavedToast: "Display name saved locally",
      defaultLocalName: "Your Local Progress",
    },
    footer: {
      credit: "Designed & Built by Ibrahim Awad",
      reportMistake: "Report a mistake",
      shortcuts: "Shortcuts (?)",
      aboutRaim: "About Raim",
    },
    shortcuts: {
      title: "Keyboard Shortcuts",
      subtitle:
        "Navigate and answer questions rapidly without leaving the keyboard.",
      selectOption: "Select option",
      navigate: "Previous / Next question",
      toggleHint: "Toggle Arabic hint",
      toggleBookmark: "Bookmark question",
      toggleFlag: "Flag for review",
      openHelp: "Show shortcuts",
      openSpotlight: "Open Spotlight search",
      toggleFocus: "Toggle Studio Focus Mode",
      close: "Done",
    },
    palette: {
      placeholder: (totalQuestions) =>
        `Search courses, lessons, ${totalQuestions} questions, labs, or actions...`,
      emptyTitle: "No matching results.",
      emptyHint: "Try a course code, concept, or Arabic term without diacritics.",
      tryLabel: "Try",
      navigateHint: "Navigate",
      openHint: "Open",
      closeHint: "Close",
      categories: {
        courses: "Courses",
        lessons: "Lessons & Notes",
        questions: "Questions",
        labs: "Practical Labs",
        actions: "Quick Actions",
      },
    },
    focus: {
      enter: "Focus Mode",
      exit: "Exit Focus",
      pillText: "Focus Mode · Press Esc or Z to exit",
    },
    pulse: {
      title: "14-Day Study Pulse",
      streakLabel: (days) => `${days}-day streak`,
      todayCount: (count) => `Today: ${count}`,
      goalMet: "5+ goal",
      tooltip: (dateLabel, count) =>
        `${dateLabel} · ${count} ${count === 1 ? "question" : "questions"}`,
      less: "0",
      more: "5+",
    },
    lockIn: {
      pillText: "Mastered · Cleared from Mistake Vault",
    },
    smartSession: {
      title: "10-Min Smart Session",
      shortTitle: "10-Min Smart Session",
      durationBadge: "10 min · 12 Qs",
      startBtn: "Start",
      sessionTitle: (code) => `10-Min Smart Session · ${code}`,
      mistakesUnit: (n) => `${n} ${n === 1 ? "mistake" : "mistakes"}`,
      difficultUnit: (n) => `${n} difficult`,
      unseenUnit: (n) => `${n} unseen`,
      reviewUnit: (n) => `${n} review`,
      daysToExam: (days) =>
        days === 1 ? "1 day to exam" : `${days} days to exam`,
      examToday: "Exam today",
    },
    sharing: {
      shareQuestion: "Share question link",
      linkCopiedToast: "Link copied",
      sharedModalEyebrow: "Shared Question",
      tryOptionsHint: "Select an option to test yourself",
      revealAnswer: "Reveal Verified Answer",
      practiceFullBank: "Practice Full Bank",
      close: "Close",
      saveResultCard: "Save Result Card",
      savingResultCard: "Rendering...",
      resultCardSavedToast: "Result card PNG saved",
      resultCardSharedToast: "Result card ready to share",
    },
    offline: {
      pillText: "Offline Mode · Local Progress Active",
    },
    formulaDrawer: {
      eyebrow: "Reference Sheet",
      searchPlaceholder: "Search formulas, symbols, or SI units...",
      allGroups: "All",
      constantsTitle: "Key Physical Constants",
      trapLabel: "Trap",
      noResults: "No matching formulas or units.",
      close: "Close",
    },
    workspace: {
      backToCurriculum: "All subjects",
      switchSubject: "Switch subject",
      levelPrefix: "Level",
      semesterPrefix: "Semester",
      updatedLabel: "Updated",
      mcqLabel: "MCQ",
      tfLabel: "T/F",
      pdfsLabel: "PDFs",
      continueLesson: "Continue Learning",
      startLearning: "Start Learning",
      notFoundTitle: "Subject not found",
      notFoundBody:
        "This course identifier is not registered in the curriculum catalog.",
      comingSoonNotice:
        "Materials for this course are currently being verified and structured.",
      tabs: {
        overview: "Overview & PDFs",
        learn: "Learn",
        practice: "Practice",
        review: "Review",
        banks: "Practice",
        mistakes: "Review",
        "exam-night": "Exam Night",
        practical: "Practical Lab",
      },
      overview: {
        mastery: "Subject Mastery",
        lessonsRead: "Lessons Read",
        attemptsLogged: "Attempts Logged",
        activeMistakes: "Active Mistakes",
        verifiedMcq: "Verified MCQs",
        verifiedTf: "Verified True / False",
        vaultTitle: "PDF & Materials Vault",
        vaultSubtitle:
          "Official lectures, summaries, test banks, and sheets auto-indexed for instant preview or download.",
        filterAll: "All",
        categories: {
          lecture: "Lectures",
          summary: "Summaries",
          bank: "Test Banks",
          sheet: "Sheets",
          resource: "Resources",
        },
        viewPdf: "Preview",
        downloadPdf: "Download",
        openFullPdf: "Open Full PDF",
        externalLinkBadge: "External Drive",
        emptyPdfs: "No PDFs uploaded yet — check back soon",
        emptyFilteredPdfs: "No PDFs match this category.",
        previewTitle: "PDF Preview",
        previewNote:
          "Use Open Full PDF if your mobile browser does not render inline PDF frames.",
        closePreview: "Close",
        downloadStartedToast: "Opening material link",
        newBadge: "NEW",
      },
      learn: {
        chaptersHeading: "Chapters & Lessons",
        overviewAndPdfs: "Overview & All PDFs",
        overviewShort: "Overview & PDFs",
        copyLink: "Copy Link",
        linkCopied: "Copied",
        lessonLinkCopiedToast: "Lesson link copied",
        practiceUnitHeading: "Ready to test this unit?",
        practiceUnitMatched: (count) =>
          `${count} ${count === 1 ? "question" : "questions"} mapped to this unit`,
        practiceUnitFallback: "Quick 5-question practice set for this course",
        practiceThisUnit: "Practice this unit",
        runInLab: "Run in Lab",
        lessonModeEn: "EN",
        lessonModeMasri: "مصري",
        lessonModeAria: "Lesson reading language",
        examTrapsHeading: "Exam Traps",
        masriReferenceBlocksHeading: "Equations, Code & Worked Practice",
        formulasBtn: "Formulas & Units",
        mobileMenuButton: "Chapters",
        closeDrawer: "Close chapters",
        examPill: "Exam",
        readProgress: (done, total) => `${done} of ${total} read`,
        updatedLabel: "Updated",
        reportMistake: "Report a mistake",
        copyCode: "Copy",
        copiedCode: "Copied",
        tryInCompiler: "Open in Compiler →",
        openInCompiler: "Open in Compiler →",
        keyTakeawaysTitle: "Key Takeaways",
        comparisonTitle: "Side-by-Side Comparison",
        formulaSymbolsTitle: "Symbol Legend",
        symbolCol: "Symbol",
        meaningCol: "Quantity",
        unitCol: "Unit",
        workedExampleTitle: "Worked Example",
        givenLabel: "Given",
        resultLabel: "Result",
        trapsTitle: "Professor's Favorite Traps",
        practiceLectureCta: (count) =>
          `Practice Lecture Questions (${count} Qs) →`,
        examNoteTitle: "Exam Note",
        rememberTitle: "Remember / Exam Trick",
        quickSummaryTitle: "Quick Summary",
        markAsRead: "Mark as Read",
        markedAsRead: "Marked as Read",
        markedToast: "Lesson marked as read",
        unmarkedToast: "Read mark cleared",
        masteredProgress: (done, total) => `${done} / ${total} mastered`,
        markAsMastered: "Mark as Mastered",
        masteredLabel: "Mastered",
        masteredToast: "Lecture marked as mastered",
        unmasteredToast: "Lecture mastery cleared",
        practiceInBanks: "Practice in Banks",
        saveLecturePdf: "Save as PDF",
        generatingLecturePdf: "Generating PDF...",
        lecturePdfSavedToast: "Lecture PDF downloaded",
        lecturePdfErrorToast: "Could not generate PDF. Please try again.",
        expandAllSolutions: "Expand All Solutions",
        collapseAllSolutions: "Collapse All",
        showSolution: "Show Step-by-Step Solution",
        hideSolution: "Hide Solution",
        revealAnswer: "Reveal Answer",
        hideAnswer: "Hide Answer",
        finalAnswerLabel: "Final Answer",
        traceTableTitle: "Variable Trace Table",
        selfCheckTitle: "Self-Check",
        keyTakeawayLabel: "Key Takeaway",
        minutesRead: (min) => `${min} min read`,
        previousLecture: "Previous Lecture",
        nextLecture: "Next Lecture",
        previousLesson: "Previous",
        nextLesson: "Next",
        emptyTitle: "No lessons published yet",
        emptyBody: "Structured lecture chapters for this subject are in preparation.",
      },
      examNight: {
        title: "Exam Night Sheet",
        subtitle:
          "High-yield numbers, subtle distinctions, and core patterns for final pre-exam revision.",
        savePdfButton: "Save as PDF",
        generatingPdf: "Generating PDF...",
        pdfSavedToast: "Exam Night PDF downloaded",
        pdfErrorToast: "Could not generate PDF. Please try again.",
        keyNumbersTitle: "Key Numbers & Rules",
        distinctionsTitle: "Subtle Distinctions & Traps",
        formulasTitle: "Key Formulas & Patterns",
        examTrapLabel: "Exam Trap",
        emptyTitle: "Exam Night sheet in preparation",
        emptyBody:
          "High-yield revision tables for this subject will appear here once verified.",
      },
      banks: {
        topViews: {
          bank: "Question Bank",
          studio: "Exam Studio",
        },
        rapidFireBtn: "Rapid-Fire",
        formulasBtn: "Formulas & Units",
        milestoneStripStart: (target) => `First milestone: solve ${target} Qs`,
        milestoneStripProgress: (current, target, total) =>
          `${current} / ${target} to next goal · ${total} total`,
        subViews: {
          models: "Exam Models",
          builder: "Custom Builder",
          browser: "Bank Browser",
        },
        models: {
          subtitle:
            "Balanced, non-repeating exam models distributed evenly across every lecture.",
          coverageMatrixBtn: "Lecture Coverage Matrix",
          hideMatrixBtn: "Hide Coverage Matrix",
          matrixTitle: "Lecture × Model Coverage Matrix",
          lectureCol: "Lecture",
          totalCol: "Total",
          modelTitle: (num) => `Model ${String(num).padStart(2, "0")}`,
          questionsCount: (count) => `${count} questions`,
          notStarted: "Not Started",
          inProgress: "In Progress",
          completed: (pct) => `Completed (${pct}%)`,
          startModel: "Start Model",
          resumeModel: "Resume",
          retakeModel: "Retake",
          reviewLast: "Review Last",
          modeLabel: "Model mode",
          practiceModeShort: "Practice",
          examModeShort: "Timed Exam",
          progressMeta: (answered, total) => `${answered} of ${total} answered`,
          emptyBank: "No questions are registered for this subject yet.",
        },
        builder: {
          title: "Custom Session Builder",
          subtitle:
            "Configure a targeted practice drill or timed exam simulation.",
          modeLabel: "Session Mode",
          practiceMode: "Smart Practice",
          practiceDesc: "Instant feedback & explanation after each answer",
          examMode: "Timed Exam Simulation",
          examDesc: "Answers and explanations revealed only after submit",
          scopeLabel: "Question Scope",
          scopeAll: "All Questions",
          scopeMcq: "MCQ Only",
          scopeTf: "True / False Only",
          scopeDoctor: "Doctor's Bank Only",
          scopeMistakes: "Mistakes Only",
          scopeBookmarked: "Bookmarked",
          scopeUnsolved: "Unsolved",
          lecturePrefix: "Ch",
          countLabel: "Question Count",
          countAll: "All",
          timerLabel: "Timer",
          timerNone: "None",
          minutesShort: (m) => `${m}m`,
          optionsLabel: "Randomization",
          shuffleQuestions: "Shuffle Questions",
          shuffleOptions: "Shuffle Options (Text-Safe)",
          matchingCount: (count) => `${count} matching questions available`,
          noMatchHint:
            "Adjust your scope filter to include at least one question.",
          startSession: "Start Session",
        },
        browser: {
          searchPlaceholder: "Search questions, options, or explanations...",
          clearSearch: "Clear",
          printPdf: "Save as PDF",
          allLectures: "All Lectures",
          allSources: "All Sources",
          allMastery: "All Status",
          masteryMastered: "Mastered",
          masteryImproving: "Improving",
          masteryNeedsPractice: "Needs Practice",
          masteryUnsolved: "Unsolved",
          masteryDifficult: "Difficult",
          showAnswers: "Show Answers",
          showExplanations: "Show Explanations",
          showingCount: (shown, total) => `Showing ${shown} of ${total}`,
          noResults: "No questions match your current search and filters.",
          correctAnswerLabel: "Verified Answer",
          explanationLabel: "Explanation",
          verifiedSourcesBadge: "100% Verified Course Sources",
          explanationMasriLabel: "مصري",
          explanationEnLabel: "EN",
          traceTableLabel: "Variable Trace",
          clearFilters: "Clear Filters",
          presetMyMistakes: "My Mistakes",
          presetExamReady: "Exam Ready",
          presetUnsolved: "Unsolved",
          startQuizCta: (count) => `Start Quiz (${count})`,
          lengthAll: "All",
          shuffleToggle: "Shuffle",
          runInCompiler: "Run in Compiler",
          draftBannerTitle: (answered, total) =>
            `Continue Unfinished Quiz (${answered}/${total} answered)`,
          draftResumeBtn: "Resume",
          draftDiscardBtn: "Discard",
          draftDiscardedToast: "Quiz draft discarded",
          draftResumedToast: "Resumed unfinished quiz",
          essaysHeading: "Verified Coding Essays",
          essaysSubtitle:
            "Doctor's written C# essay problems — pure arrays, zero LINQ.",
          essayPromptLabel: "Problem Statement",
          essayExpectedOutputLabel: "Expected Output",
          essayShowSolution: "Show Verified C# Solution",
          essayHideSolution: "Hide Verified C# Solution",
          essayWalkthroughLabel: "Walkthrough",
          essaySolveInCompiler: "Solve in Live Compiler",
          essayNoLinqTag: "Pure Arrays · No LINQ",
        },
        badges: {
          mcq: "MCQ",
          tf: "True / False",
          doctor: "Doctor's Bank",
          "past-exam": "Past Exam",
          "lab-assignment": "Lab / Assignment",
          lecture: "Lecture",
          difficult: "Difficult",
          conflictTitle: "Conflict Warning",
        },
        runner: {
          backToStudio: "Back to Studio",
          navigatorTitle: "Question Navigator",
          openNavigator: "Navigator",
          closeNavigator: "Close navigator",
          questionCounter: (current, total) => `Question ${current} of ${total}`,
          answeredCounter: (answered, total) => `${answered} / ${total} answered`,
          timeLeft: "Time Left",
          timeUpToast: "Time is up — submitting session",
          showHint: "Hint",
          hideHint: "Hide Hint",
          hintLabel: "تلميح",
          bookmark: "Bookmark",
          bookmarked: "Bookmarked",
          bookmarkAddedToast: "Question bookmarked",
          bookmarkRemovedToast: "Bookmark removed",
          flag: "Flag",
          flagged: "Flagged",
          fontSmaller: "Decrease text size",
          fontLarger: "Increase text size",
          shortcutsBtn: "Shortcuts",
          reportMistake: "Report a mistake",
          correctFeedback: "Correct",
          wrongFeedback: "Incorrect · Logged to Mistake Vault",
          correctAnswerIs: "Correct answer",
          markAsGuess: "Mark as guess",
          markedForReview: "Marked for review",
          guessAddedToast: "Added to Review queue",
          guessRemovedToast: "Removed guess mark",
          rapidFireLabel: "Rapid-Fire",
          rapidFireToggle: "1-Thumb",
          rapidAutoAdvance: "Auto-next",
          rapidShowExplanation: "Why?",
          rapidHideExplanation: "Hide",
          formulasShort: "Formulas",
          previous: "Previous",
          next: "Next",
          finishAndSubmit: "Finish & Submit",
          finishAndView: "Finish & View Results",
          confirmFinishTitle: "Submit session?",
          confirmFinishBody: (answered, total, unanswered) =>
            `You answered ${answered} of ${total} questions (${unanswered} unanswered). Unanswered items will be graded as incorrect.`,
          keepSolving: "Keep Solving",
          submitNow: "Submit & View Results",
          sessionSavedToast: (score, total, pct) =>
            `Session saved · ${score}/${total} (${pct}%)`,
          unansweredLabel: "Unanswered",
        },
        results: {
          completedLabel: "Session Completed",
          gradeLabel: (grade) => `Grade ${grade}`,
          correctStat: "Correct",
          incorrectStat: "Incorrect",
          timeStat: "Time Taken",
          accuracyStat: "Accuracy",
          drillMistakes: (count) => `Drill Mistakes from This Exam (${count})`,
          retakeSession: "Retake",
          backToStudio: "Back to Studio",
          lectureBreakdownTitle: "Accuracy by Lecture",
          reviewTitle: "Question Review",
          filterAll: "All",
          filterWrong: "Wrong",
          filterCorrect: "Correct",
          filterBookmarked: "Bookmarked",
          yourAnswer: "Your answer",
          correctAnswer: "Correct answer",
          unanswered: "Not answered",
          noFilterItems: "No questions match this review filter.",
          reviewGradeText: "Review",
        },
      },
      mistakes: {
        topViews: {
          mistakes: "Mistakes",
          flashcards: "Flashcards",
        },
        subViews: {
          analytics: "Mistakes & Analytics",
          flashcards: "3D Flashcards",
          bookmarks: "Bookmarks",
          history: "Attempt History",
        },
        kpiSolved: "Total Solved",
        kpiAccuracy: "Current Accuracy",
        kpiHistoricalMistakes: "Historical Mistakes",
        kpiBestStreak: "Best Streak",
        masteryRingLabel: "Mastery",
        masteryRuleCaption:
          "Two consecutive correct answers move a mistake to Mastered.",
        lifecycleTitle: "2-Streak Mastery Lifecycle",
        stageNeedsPractice: "Needs Practice",
        stageImproving: "Improving",
        stageMastered: "Mastered",
        drillsTitle: "Targeted Mistake Drills",
        drillAll: "Drill All Mistakes",
        drillUnmastered: "Unmastered Only",
        drillDifficult: "Difficult (≥2)",
        drillQuickMix: "Quick Random Mix (15 Qs)",
        lectureInsightsTitle: "Lecture Performance",
        strongestLecture: "Strongest",
        weakestLecture: "Needs Focus",
        noLectureData: "Complete a session to unlock lecture-by-lecture analytics.",
        mistakesListTitle: "Recorded Mistakes",
        missedCount: (n) => `Missed ${n}x`,
        streakProgress: (cur) => `${Math.min(2, cur)} / 2 streak`,
        lastWrongLabel: "Last wrong",
        correctAnswerLabel: "Correct answer",
        guessedBadge: "Marked as guess",
        guessedReviewNote: "Answered right — saved for review",
        emptyMistakesTitle: "No mistakes recorded yet",
        emptyMistakesBody:
          "Any missed question from Practice or Timed Exam sessions is logged permanently here for targeted revision.",
        flashcards: {
          scopeAll: "All Questions",
          scopeMistakes: "Mistakes",
          scopeBookmarked: "Bookmarked",
          cardCounter: (idx, total) => `Card ${idx} of ${total}`,
          flipHint: "Press Space to flip",
          flipHintTouch: "Tap card to flip",
          showOptions: "Show Options",
          clickToReveal: "Click card or press Space to reveal answer",
          tapToReveal: "Tap card to reveal answer",
          clickToFlipBack: "Click card or press Space to flip back",
          tapToFlipBack: "Tap card to flip back",
          verifiedAnswer: "Verified Answer",
          previous: "Previous",
          next: "Next",
          reviewAgain: "Review Again",
          gotIt: "Got It",
          againToast: "Logged for review",
          gotItToast: "Progress updated",
          emptyScope: "No flashcards available in this scope.",
        },
        bookmarks: {
          title: "Bookmarked Questions",
          quizBookmarksBtn: (count) => `Quiz My Bookmarks (${count})`,
          removeBtn: "Remove",
          emptyTitle: "No bookmarks saved",
          emptyBody:
            "Use the bookmark action (or press F) in any quiz or browser card to collect key questions here.",
        },
        history: {
          title: "Attempt History",
          reviewBtn: "Review",
          scoreLabel: "Score",
          accuracyLabel: "Accuracy",
          durationLabel: "Duration",
          emptyTitle: "No completed sessions yet",
          emptyBody:
            "Finish any Exam Model or Custom Builder session to review detailed results here.",
        },
      },
      practical: {
        filterAll: "All",
        filterExpected: "Expected Question",
        statusAll: "All",
        statusSolved: "Solved",
        statusUnsolved: "Unsolved",
        expectedBadge: "Expected Question",
        solvedBadge: "Solved",
        unsolvedBadge: "Unsolved",
        openProblem: "Open Problem",
        allProblems: "All Problems",
        ioContract: "I/O Contract",
        sampleInput: "Sample Input",
        expectedOutput: "Expected Output",
        copy: "Copy",
        copied: "Copied",
        showHint: "Show Hint",
        hideHint: "Hide Hint",
        resetCode: "Reset Code",
        runSample: "Run Sample",
        submitSolution: "Submit Solution",
        running: "Running...",
        passedBanner: "Accepted",
        failedBanner: "Check Solution",
        compilerErrorLabel: "Compiler Diagnostics",
        testCaseLabel: (index) => `Case #${index}`,
        hiddenCaseLabel: "Edge Case",
        actualOutput: "Actual Output",
        casesSummary: (passed, total, ms) =>
          `${passed}/${total} cases passed · ${ms} ms`,
        solvedToast: "Problem marked as solved",
        emptyFiltered: "No practical problems match this filter.",
      },
      placeholders: {
        banksTitle: "Banks & Exam Studio",
        banksBody:
          "Balanced exam models, custom timed sessions, source filters, and the interactive question runner will be connected here.",
        banksStep: "Scheduled for Step 3",
        mistakesTitle: "Mistakes & Flashcards",
        mistakesBody:
          "Automatic mistake logging, 2-streak mastery drills, attempt history, and flip flashcards will be connected here.",
        mistakesStep: "Scheduled for Step 4",
        practicalTitle: "Practical Lab",
        practicalBody:
          "Hands-on C++ coding problems, expected practical exam prompts, and sample I/O test suites will be connected here.",
        practicalStep: "Scheduled for Step 4",
      },
    },
  },
  ar: {
    nav: {
      home: "الرئيسية",
      subjects: "المواد",
      compiler: "المترجم",
      leaderboard: "الترتيب",
      allSubjects: "جميع المواد",
      termTag: "ف1 · ت1",
      live: "نشط",
      archived: "أرشيف",
      soon: "قريبًا",
      intro: "المقدمة",
      replayIntro: "إعادة عرض المقدمة",
      switchThemeToDark: "التبديل إلى الوضع الداكن",
      switchThemeToLight: "التبديل إلى الوضع الفاتح",
      dataAndBackup: "البيانات والنسخ الاحتياطي",
      selectSubject: "الانتقال إلى مادة",
      langLabel: "لغة الواجهة",
      search: "بحث",
      tactileSound: "الأصوات اللمسية",
      soundOnToast: "تم تفعيل الأصوات اللمسية",
      soundOffToast: "تم كتم الأصوات اللمسية",
      preferences: "التفضيلات",
      appearanceLabel: "المظهر",
      themeDarkShort: "داكن",
      themeLightShort: "فاتح",
      soundOnShort: "مفعّل",
      soundOffShort: "صامت",
      howRaimWorks: "كيف تعمل Raim",
      keyboardShortcuts: "اختصارات لوحة المفاتيح",
    },
    intro: {
      caption: "منهج علوم الحاسب لأربع سنوات",
      founder: "تصميم وبناء إبراهيم عوض",
      skip: "تخطي",
    },
    hero: {
      eyebrow: "الحاسبات والهندسة · الفرق 1 – 4",
      title: "كل محاضرة وبنك ومعمل. في مكان واحد هادئ.",
      subtitle:
        "اختر مقررًا بالأسفل للشرح المنظّم أو بنوك الأسئلة الموثّقة أو جلسة إحماء سريعة.",
      continueLearning: "متابعة المذاكرة",
      exploreCourses: "استكشف المواد",
      statQuestionsLabel: "سؤال موثّق",
      statYearsValue: "4 سنوات",
      statYearsLabel: "هيكلة المنهج",
      statAccessValue: "دون",
      statAccessLabel: "تسجيل دخول",
      statStorageValue: "محلي",
      statStorageLabel: "حفظ دون اتصال",
      quickPracticeCta: "تدريب سريع",
      resumePrefix: "متابعة",
      openCompilerCta: "افتح المترجم",
      trustQuestions: "سؤال موثّق",
      trustNoLogin: "دون تسجيل دخول",
      trustOffline: "يعمل دون اتصال",
      trustLab: "مترجم C# و C++ مباشر",
    },
    howItWorks: {
      eyebrow: "نظرة سريعة",
      title: "ثلاث أدوات متكاملة بهدوء تام.",
      subtitle:
        "كل ما تحتاجه للفصل الدراسي في مكان واحد — دون تسجيل حساب أو ملفات مبعثرة.",
      step1Title: "ملخصات وشرح منظّم",
      step1Body:
        "وحدات دراسية واضحة، قوانين مؤطّرة، وأمثلة محلولة خطوة بخطوة.",
      step2Title: "بنوك أسئلة موثّقة",
      step2Body:
        "بنوك المادة الرسمية والشيتات السابقة مع تصحيح فوري وشرح دقيق.",
      step3Title: "إتقان تلقائي للأخطاء",
      step3Body:
        "يُحفظ كل سؤال تخطئ فيه تلقائيًا حتى تجيب عنه إجابة صحيحة مرتين متتاليتين.",
      warmupCta: "ابدأ إحماء 5 أسئلة",
      close: "إغلاق",
    },
    quickPractice: {
      eyebrow: "بدء جلسة سريعة",
      title: "تدريب سريع",
      chooseSubject: "اختر المقرر",
      chooseMode: "اختر نمط الجلسة",
      unseenCount: (n) => `${n} غير محلول`,
      allSeenCount: (total) => `${total} سؤال · مكتمل`,
      lastOpenedTag: "الأخير",
      nextExamTag: "الامتحان الأقرب",
      modeWarmupTitle: "إحماء 5 أسئلة",
      modeWarmupMeta: "~دقيقتان",
      modeWarmupDesc: "بداية سريعة وخفيفة من 5 أسئلة منتقاة.",
      modeRapidTitle: "سريع بيد واحدة",
      modeRapidMeta: "10 أسئلة · للموبايل",
      modeRapidDesc: "بطاقات سريعة ومريحة بيد واحدة للمذاكرة الليلية من الهاتف.",
      modeSmartTitle: "جلسة ذكية (10 دقائق)",
      modeSmartMeta: "12 سؤال · 10 د",
      modeSmartDesc: "تركّز على نقاط الضعف وأسئلة البنك غير المحلولة.",
      modeMistakesTitle: "مراجعة الأخطاء",
      modeMistakesActiveMeta: (n) =>
        n === 1
          ? "خطأ واحد"
          : n === 2
            ? "خطآن"
            : n >= 3 && n <= 10
              ? `${n} أخطاء`
              : `${n} خطأ`,
      modeMistakesEmptyMeta: "لا توجد أخطاء بعد",
      modeMistakesDesc: "صفِّ أخطاءك المسجّلة بقاعدة الإجابتين المتتاليتين.",
      startCta: "ابدأ التدريب",
      warmupSessionTitle: (code) => `${code} · إحماء 5 أسئلة`,
      rapidSessionTitle: (code) => `${code} · تدريب سريع`,
      mistakesSessionTitle: (code) => `${code} · مراجعة الأخطاء`,
      close: "إغلاق",
    },
    updates: {
      latestDrops: "أحدث الإضافات",
      droppingNext: "القادم قريبًا",
      newBadge: "جديد",
      stripFootnote:
        "روابط مباشرة لكل محاضرة وملف وملخص بدلًا من البحث داخل المحادثات.",
    },
    curriculum: {
      sectionEyebrow: "منهج الأربع سنوات",
      sectionTitle: "اختر مادة لفتح مساحتها الدراسية.",
      sectionSubtitle: "صفّي المواد حسب الفرقة والفصل الدراسي.",
      levelLabel: "الفرقة الدراسية",
      semesterLabel: "الفصل الدراسي",
      trackLabel: "التخصص الأكاديمي",
      levelShort: (level) => `ف${level}`,
      semesterShort: (semester) => `الفصل ${semester}`,
      questionsUnit: "سؤال",
      lecturesUnit: "محاضرة",
      masteryLabel: "نسبة الإتقان",
      openSubject: "فتح المادة",
      comingSoon: "قريبًا",
      inPreparation: "قيد الإعداد",
      readyForDrop: "المساحة جاهزة · يُرفع المحتوى قريبًا",
      completedArchive: "مكتمل · أرشيف",
      completedDrawerTitle: "المقررات المنتهية",
      completedDrawerCount: (count) =>
        count === 1
          ? "مقرر واحد"
          : count === 2
            ? "مقرران"
            : count >= 3 && count <= 10
              ? `${count} مقررات`
              : `${count} مقررًا`,
      markDone: "تم الانتهاء",
      restoreCourse: "استعادة",
      markedDoneBadge: "مكتمل يدويًا",
      examFinishedBadge: "انتهى الامتحان",
      allActiveDoneTitle: "اكتملت جميع الامتحانات النشطة لهذا التخصص.",
      allActiveDoneBody:
        "افتح قسم المقررات المنتهية بالأسفل لمراجعة البنوك والملخصات السابقة.",
      examDaysRemaining: (days) =>
        days === 1
          ? "متبقي يوم واحد على الامتحان"
          : days === 2
            ? "متبقي يومان على الامتحان"
            : days >= 3 && days <= 10
              ? `متبقي ${days} أيام على الامتحان`
              : `متبقي ${days} يومًا على الامتحان`,
      examTomorrow: (time) => `غدًا · ${time}`,
      examToday: (time) =>
        time ? `الامتحان اليوم · ${time}` : "الامتحان اليوم",
      emptyTermTitle: "لا توجد مواد منشورة لهذا الفصل بعد.",
      emptyTermBody:
        "مواد الفرقة الأولى — الفصل الأول متاحة حاليًا، وستُضاف بقية الفصول فور مراجعة محتواها.",
      updatedLabel: "آخر تحديث",
      nativeAr: "عربي",
      nativeEn: "إنجليزي",
      activeCoursesHeading: "المقررات الدراسية",
      questionsShort: (n) => `${n} سؤال`,
      notesMeta: (n) =>
        n === 1
          ? "محاضرة واحدة"
          : n === 2
            ? "محاضرتان"
            : n >= 3 && n <= 10
              ? `${n} محاضرات`
              : `${n} محاضرة`,
      actionNotes: "الشرح",
      actionExamBank: "بنك الأسئلة",
      actionWarmup: "إحماء 5 أسئلة",
      progressAnswered: (answered, total) => `${answered}/${total} محلول`,
      milestoneFirst: (current, target) => `${current} / ${target} لأول هدف`,
      milestoneNextGoal: (current, target) =>
        `${current} / ${target} · الهدف القادم: ${target} أسئلة`,
      milestoneGoalTag: (target) => `هدف ${target}`,
    },
    colophon: {
      eyebrow: "تصميم وبناء إبراهيم عوض",
      statement:
        "مبنية لطلبة علوم الحاسب لتوحيد المحاضرات والملفات والبنوك المراجَعة في مساحة هادئة واحدة.",
      universityLine: "المؤسس ومهندس المنصة · علوم الحاسب",
      aboutButton: "عن Raim",
    },
    about: {
      eyebrow: "عن المنصة",
      name: "إبراهيم عوض",
      role: "المؤسس ومهندس المنصة · علوم الحاسب",
      body: "صُممت Raim لتحلّ محل ملفات PDF التائهة في محادثات واتساب وملفات الاختبارات المتفرقة، وتجمعها في منصة أكاديمية هادئة ودائمة مبنية لتستمر طوال سنوات الدراسة الأربع.",
      directChannelsTitle: "التواصل المباشر",
      linkedinLabel: "لينكدإن",
      emailLabel: "البريد الإلكتروني",
      whatsappLabel: "واتساب",
      copyEmail: "نسخ",
      copiedEmail: "تم النسخ",
      emailCopiedToast: "تم نسخ البريد الإلكتروني",
      close: "إغلاق",
    },
    report: {
      title: "الإبلاغ عن خطأ",
      subtitle:
        "أشِر إلى أي خطأ إملائي أو إجابة غير دقيقة أو شرح يحتاج توضيحًا ليتم مراجعته.",
      itemLabel: "المرجع",
      placeholder: "اكتب وصفًا مختصرًا للملاحظة...",
      cancel: "إلغاء",
      submit: "حفظ البلاغ",
      submittedToast: "تم حفظ البلاغ محليًا",
      generalContext: "المنصة بشكل عام",
    },
    backup: {
      title: "البيانات والنسخ الاحتياطي",
      subtitle:
        "يتم حفظ تقدمك الدراسي وخزنة الأخطاء والمفضلة والإعدادات محليًا داخل هذا المتصفح.",
      storedItems: "إصدار التخزين",
      lastSubject: "آخر مادة مفتوحة",
      trackedSubjects: "المواد المتابَعة",
      savedLessons: "الدروس المقروءة",
      exportBtn: "تصدير نسخة احتياطية (.json)",
      importBtn: "استيراد نسخة احتياطية (.json)",
      exportToast: "تم تنزيل ملف النسخة الاحتياطية",
      importSuccessToast: "تمت استعادة البيانات بنجاح",
      importErrorMsg:
        "ملف غير صالح. اختر ملف نسخة احتياطية صحيحًا بصيغة JSON من ريم.",
      resetLabel: "مسح جميع البيانات الدراسية المحلية",
      resetBtn: "إعادة تعيين البيانات",
      resetConfirmPrompt: "هل تؤكد المسح الدائم للتقدم وسجل المحاولات؟",
      resetCancel: "إلغاء",
      resetConfirmBtn: "تأكيد المسح",
      resetDoneToast: "تمت إعادة تعيين البيانات المحلية",
      close: "تم",
    },
    compilerPage: {
      eyebrow: "بيئة التجربة البرمجية",
      title: "المترجم التفاعلي",
      subtitle:
        "ترجمة وتشغيل حقيقي لأكواد C# (.NET 10) و C++ 20 مع مدخلات مخصصة وتشخيص أخطاء المترجم ووضع احتياطي دون اتصال.",
      presetLabel: "مثال جاهز",
      copy: "نسخ",
      copied: "تم النسخ",
      reset: "إعادة ضبط",
      stdinTitle: "المدخلات (stdin)",
      stdoutTitle: "المخرجات (stdout)",
      runCode: "تشغيل",
      running: "جارٍ الترجمة والتشغيل...",
      runningPrefix: "جارٍ التشغيل…",
      ready: "جاهز",
      compiledOk: "تم التنفيذ",
      compileError: "خطأ في الترجمة",
      runtimeError: "خطأ أثناء التشغيل",
      emptyPrompt: "اضغط تشغيل (⌘↵ / Ctrl↵) لترجمة وتنفيذ البرنامج.",
      phase2Note:
        "تنفيذ سحابي سريع عبر Compiler Explorer (.NET 10 و GCC 14) مع إسناد فوري عبر Wandbox وذاكرة تخزين مؤقتة.",
      offlineFallbackNote:
        "تعذّر الوصول لخادم الترجمة المباشر حاليًا — يتم عرض المعاينة المحلية الاحتياطية.",
      offlinePreviewBadge: "معاينة دون اتصال",
      loadedFromLearn: (source) => `تم التحميل من شرح ${source}`,
      loadedFromNotice: (source) => `تم التحميل من ${source}`,
      dismissNotice: "إغلاق",
      tabCode: "الكود",
      tabInput: "المدخلات",
      tabOutput: "المخرجات",
      copyOutput: "نسخ المخرجات",
      outputCopied: "تم نسخ المخرجات",
      clearOutput: "مسح",
      expandPane: "تكبير اللوحة",
      restorePane: "استعادة التقسيم",
      cachedBadge: "فوري · مخزّن",
      emptyStdinWarning: "الكود يقرأ مدخلات — الحقل فارغ",
      stdinPlaceholder: "أدخل قيم الإدخال للبرنامج هنا (سطر لكل عملية قراءة)...",
      linesCount: (count) => `${count} سطر`,
      resizeEditorAria: "اسحب لتغيير عرض المحرر والطرفية",
      resizeIoAria: "اسحب لتغيير ارتفاع المدخلات والمخرجات",
      cancelRun: "إلغاء",
      postRunEmptyStdinHint:
        "طلب برنامجك قراءة مدخلات، لكن صندوق المدخلات فارغ — أدخل كل قيمة في سطر مستقل بالأعلى، ثم اضغط تشغيل.",
      focusInputBtn: "الانتقال للمدخلات",
    },
    leaderboardPage: {
      eyebrow: "تصنيف اختياري",
      title: "لوحة الترتيب",
      subtitle:
        "ترتيب طلابي يحترم الخصوصية دون إجبار أي طالب على إنشاء حساب.",
      privacyBanner:
        "لا تُعرض أي بيانات شخصية حساسة — فقط الاسم الاختياري وعدد الأسئلة المحلولة والدقة وأطول سلسلة.",
      joinBtn: "الانضمام للوحة الترتيب",
      editNameBtn: "تعديل الاسم الظاهر",
      colRank: "#",
      colStudent: "الطالب",
      colScore: "النقاط",
      colSolved: "المحلول",
      colStreak: "أفضل سلسلة",
      colStatus: "الحالة",
      youBadge: "أنت",
      localOnlyStatus: "معاينة محلية",
      verifiedStatus: "لوحة تجريبية",
      modalTitle: "الاسم الظاهر في الترتيب",
      modalBody:
        "المذاكرة على ريم لا تتطلب حسابًا أبدًا. اختر اسمًا اختياريًا لمعاينة ترتيبك المحلي؛ وستُضاف المزامنة السحابية في المرحلة الثانية.",
      modalPlaceholder: "اكتب اسمك الظاهر...",
      modalPhase2Note: "المزامنة السحابية والتحقق الخادمي مجدولان للمرحلة الثانية.",
      modalCancel: "إلغاء",
      modalSave: "حفظ الاسم",
      nameSavedToast: "تم حفظ الاسم محليًا",
      defaultLocalName: "تقدمك المحلي",
    },
    footer: {
      credit: "تصميم وبناء إبراهيم عوض",
      reportMistake: "الإبلاغ عن خطأ",
      shortcuts: "الاختصارات (?)",
      aboutRaim: "عن Raim",
    },
    shortcuts: {
      title: "اختصارات لوحة المفاتيح",
      subtitle: "تنقّل وأجب عن الأسئلة بسرعة مباشرة من لوحة المفاتيح.",
      selectOption: "اختيار إجابة",
      navigate: "السؤال السابق / التالي",
      toggleHint: "إظهار أو إخفاء التلميح",
      toggleBookmark: "حفظ السؤال في المفضلة",
      toggleFlag: "تمييز السؤال للمراجعة",
      openHelp: "عرض الاختصارات",
      openSpotlight: "فتح البحث السريع",
      toggleFocus: "تبديل وضع التركيز",
      close: "تم",
    },
    palette: {
      placeholder: (totalQuestions) =>
        `ابحث في المواد، الدروس، ${totalQuestions} سؤالًا، المعامل، أو الإجراءات...`,
      emptyTitle: "لا توجد نتائج مطابقة.",
      emptyHint: "جرّب كود المادة أو مصطلحًا عربيًا دون تشكيل أو همزات.",
      tryLabel: "جرّب",
      navigateHint: "تنقّل",
      openHint: "فتح",
      closeHint: "إغلاق",
      categories: {
        courses: "المواد",
        lessons: "الدروس والملخصات",
        questions: "الأسئلة",
        labs: "المعامل العملية",
        actions: "إجراءات سريعة",
      },
    },
    focus: {
      enter: "وضع التركيز",
      exit: "إنهاء التركيز",
      pillText: "وضع التركيز · اضغط Esc أو Z للخروج",
    },
    pulse: {
      title: "نبض المذاكرة · 14 يومًا",
      streakLabel: (days) => `${days} أيام متتالية`,
      todayCount: (count) => `اليوم: ${count}`,
      goalMet: "الهدف +5",
      tooltip: (dateLabel, count) => `${dateLabel} · ${count} سؤال`,
      less: "0",
      more: "+5",
    },
    lockIn: {
      pillText: "تم الإتقان · أُزيلت من الأخطاء النشطة",
    },
    smartSession: {
      title: "جلسة ذكية · 10 دقائق",
      shortTitle: "جلسة ذكية · 10 دقائق",
      durationBadge: "10 دقائق · 12 سؤالًا",
      startBtn: "ابدأ الآن",
      sessionTitle: (code) => `جلسة ذكية (10 دقائق) · ${code}`,
      mistakesUnit: (n) => `${n} أخطاء`,
      difficultUnit: (n) => `${n} صعبة`,
      unseenUnit: (n) => `${n} جديدة`,
      reviewUnit: (n) => `${n} مراجعة`,
      daysToExam: (days) => `متبقي ${days} يوم على الامتحان`,
      examToday: "الامتحان اليوم",
    },
    sharing: {
      shareQuestion: "مشاركة رابط السؤال",
      linkCopiedToast: "تم نسخ الرابط",
      sharedModalEyebrow: "سؤال مُشارَك",
      tryOptionsHint: "اختر إجابة لاختبار نفسك",
      revealAnswer: "إظهار الإجابة الموثّقة",
      practiceFullBank: "تدرّب على البنك الكامل",
      close: "إغلاق",
      saveResultCard: "حفظ بطاقة النتيجة",
      savingResultCard: "جارٍ التجهيز...",
      resultCardSavedToast: "تم حفظ بطاقة النتيجة PNG",
      resultCardSharedToast: "بطاقة النتيجة جاهزة للمشاركة",
    },
    offline: {
      pillText: "وضع عدم الاتصال · التقدم محفوظ محلياً",
    },
    formulaDrawer: {
      eyebrow: "مرجع سريع",
      searchPlaceholder: "ابحث في القوانين أو الرموز أو الوحدات...",
      allGroups: "الكل",
      constantsTitle: "الثوابت الفيزيائية الأساسية",
      trapLabel: "فخ",
      noResults: "لا توجد قوانين مطابقة للبحث.",
      close: "إغلاق",
    },
    workspace: {
      backToCurriculum: "جميع المواد",
      switchSubject: "تبديل المادة",
      levelPrefix: "الفرقة",
      semesterPrefix: "الفصل",
      updatedLabel: "آخر تحديث",
      mcqLabel: "اختيار من متعدد",
      tfLabel: "صح / خطأ",
      pdfsLabel: "ملفات",
      continueLesson: "متابعة المذاكرة",
      startLearning: "ابدأ الشرح",
      notFoundTitle: "المادة غير موجودة",
      notFoundBody: "معرّف هذه المادة غير مسجّل ضمن المنهج الحالي.",
      comingSoonNotice: "محتوى هذه المادة قيد المراجعة والتجهيز حاليًا.",
      tabs: {
        overview: "نظرة عامة والملفات",
        learn: "الشرح",
        practice: "تدريب",
        review: "مراجعة",
        banks: "تدريب",
        mistakes: "مراجعة",
        "exam-night": "ليلة الامتحان",
        practical: "المعمل العملي",
      },
      overview: {
        mastery: "إتقان المادة",
        lessonsRead: "الدروس المقروءة",
        attemptsLogged: "المحاولات المسجّلة",
        activeMistakes: "الأخطاء النشطة",
        verifiedMcq: "أسئلة اختيار من متعدد",
        verifiedTf: "أسئلة صح وخطأ",
        vaultTitle: "خزنة الملفات والمحاضرات",
        vaultSubtitle:
          "المحاضرات الرسمية والملخصات وبنوك الأسئلة والشيتات مفهرسة تلقائيًا للمعاينة والتنزيل المباشر.",
        filterAll: "الكل",
        categories: {
          lecture: "المحاضرات",
          summary: "الملخصات",
          bank: "بنوك الأسئلة",
          sheet: "الشيتات",
          resource: "مراجع إضافية",
        },
        viewPdf: "معاينة",
        downloadPdf: "تنزيل",
        openFullPdf: "فتح الملف كاملًا",
        externalLinkBadge: "رابط خارجي",
        emptyPdfs: "لم يتم رفع ملفات PDF بعد",
        emptyFilteredPdfs: "لا توجد ملفات مطابقة لهذا التصنيف.",
        previewTitle: "معاينة ملف PDF",
        previewNote:
          "اضغط فتح الملف كاملًا إذا لم يدعم متصفح الهاتف العرض المدمج.",
        closePreview: "إغلاق",
        downloadStartedToast: "جارٍ فتح رابط الملف",
        newBadge: "جديد",
      },
      learn: {
        chaptersHeading: "الفصول والدروس",
        overviewAndPdfs: "نظرة عامة والملفات",
        overviewShort: "الملفات",
        copyLink: "نسخ الرابط",
        linkCopied: "تم النسخ",
        lessonLinkCopiedToast: "تم نسخ رابط الدرس",
        practiceUnitHeading: "جاهز لاختبار هذه الوحدة؟",
        practiceUnitMatched: (count) =>
          count === 1
            ? "سؤال واحد مرتبط بهذه الوحدة"
            : count === 2
              ? "سؤالان مرتبطان بهذه الوحدة"
              : count >= 3 && count <= 10
                ? `${count} أسئلة مرتبطة بهذه الوحدة`
                : `${count} سؤالًا مرتبطًا بهذه الوحدة`,
        practiceUnitFallback: "جلسة تدريب سريعة من 5 أسئلة لهذه المادة",
        practiceThisUnit: "تدرّب على هذه الوحدة",
        runInLab: "شغّل في المعمل",
        lessonModeEn: "EN",
        lessonModeMasri: "مصري",
        lessonModeAria: "لغة قراءة الدرس",
        examTrapsHeading: "أشهر خدع الامتحان",
        masriReferenceBlocksHeading: "القوانين والأكواد والأمثلة المحلولة",
        formulasBtn: "القوانين والوحدات",
        mobileMenuButton: "الفصول",
        closeDrawer: "إغلاق الفصول",
        examPill: "امتحان",
        readProgress: (done, total) => `قُرئ ${done} من ${total}`,
        updatedLabel: "آخر تحديث",
        reportMistake: "الإبلاغ عن خطأ",
        copyCode: "نسخ",
        copiedCode: "تم النسخ",
        tryInCompiler: "فتح في المترجم ←",
        openInCompiler: "فتح في المترجم ←",
        keyTakeawaysTitle: "أهم النقاط المركّزة",
        comparisonTitle: "مقارنة تفصيلية",
        formulaSymbolsTitle: "دليل الرموز والوحدات",
        symbolCol: "الرمز",
        meaningCol: "الدلالة",
        unitCol: "الوحدة",
        workedExampleTitle: "مثال تطبيقي محلول",
        givenLabel: "المعطيات",
        resultLabel: "الناتج",
        trapsTitle: "أشهر خدع الامتحان",
        practiceLectureCta: (count) =>
          `تدرّب على أسئلة المحاضرة (${count} سؤال) ←`,
        examNoteTitle: "ملاحظة امتحان",
        rememberTitle: "تذكّر / خدعة امتحان",
        quickSummaryTitle: "ملخص سريع",
        markAsRead: "تحديد كمقروء",
        markedAsRead: "تمت القراءة",
        markedToast: "تم تحديد الدرس كمقروء",
        unmarkedToast: "تم إلغاء علامة القراءة",
        masteredProgress: (done, total) => `أُتقِن ${done} / ${total}`,
        markAsMastered: "تحديد كمُتقَن",
        masteredLabel: "تم الإتقان",
        masteredToast: "تم تحديد المحاضرة كمُتقَنة",
        unmasteredToast: "تم إلغاء علامة الإتقان",
        practiceInBanks: "تدرّب في بنك الأسئلة",
        saveLecturePdf: "حفظ كـ PDF",
        generatingLecturePdf: "جارٍ إنشاء ملف PDF...",
        lecturePdfSavedToast: "تم تنزيل ملف المحاضرة بصيغة PDF",
        lecturePdfErrorToast: "تعذّر إنشاء ملف PDF. حاول مرة أخرى.",
        expandAllSolutions: "إظهار كل الحلول",
        collapseAllSolutions: "إخفاء الكل",
        showSolution: "عرض الحل خطوة بخطوة",
        hideSolution: "إخفاء الحل",
        revealAnswer: "إظهار الإجابة",
        hideAnswer: "إخفاء الإجابة",
        finalAnswerLabel: "الإجابة النهائية",
        traceTableTitle: "جدول تتبّع المتغيرات",
        selfCheckTitle: "اختبر فهمك",
        keyTakeawayLabel: "الخلاصة",
        minutesRead: (min) => `${min} دقيقة قراءة`,
        previousLecture: "المحاضرة السابقة",
        nextLecture: "المحاضرة التالية",
        previousLesson: "السابق",
        nextLesson: "التالي",
        emptyTitle: "لا توجد دروس منشورة بعد",
        emptyBody: "جارٍ تجهيز فصول الشرح المنظّم لهذه المادة.",
      },
      examNight: {
        title: "ورقة ليلة الامتحان",
        subtitle:
          "أهم الأرقام والقواعد والفروق الدقيقة والأنماط الأساسية للمراجعة السريعة قبل الامتحان.",
        savePdfButton: "حفظ كـ PDF",
        generatingPdf: "جارٍ إنشاء ملف PDF...",
        pdfSavedToast: "تم تنزيل ورقة ليلة الامتحان بصيغة PDF",
        pdfErrorToast: "تعذّر إنشاء ملف PDF. حاول مرة أخرى.",
        keyNumbersTitle: "أرقام وقواعد محورية",
        distinctionsTitle: "فروق دقيقة وخدع الامتحان",
        formulasTitle: "قواعد وصيغ أساسية",
        examTrapLabel: "خدعة امتحان",
        emptyTitle: "ورقة ليلة الامتحان قيد التجهيز",
        emptyBody: "ستظهر جداول المراجعة السريعة لهذه المادة فور اعتمادها.",
      },
      banks: {
        topViews: {
          bank: "بنك الأسئلة",
          studio: "استوديو الامتحانات",
        },
        rapidFireBtn: "سريع بيد واحدة",
        formulasBtn: "القوانين والوحدات",
        milestoneStripStart: (target) => `الهدف الأول: حل ${target} أسئلة`,
        milestoneStripProgress: (current, target, total) =>
          `${current} / ${target} للهدف القادم · من أصل ${total}`,
        subViews: {
          models: "نماذج الامتحانات",
          builder: "بناء جلسة مخصصة",
          browser: "متصفح البنك",
        },
        models: {
          subtitle:
            "نماذج متوازنة غير متكررة موزّعة بالتساوي على جميع فصول ومحاضرات المادة.",
          coverageMatrixBtn: "مصفوفة تغطية المحاضرات",
          hideMatrixBtn: "إخفاء مصفوفة التغطية",
          matrixTitle: "مصفوفة تغطية المحاضرات × النماذج",
          lectureCol: "المحاضرة / الفصل",
          totalCol: "المجموع",
          modelTitle: (num) => `النموذج ${String(num).padStart(2, "0")}`,
          questionsCount: (count) => `${count} سؤال`,
          notStarted: "لم يبدأ",
          inProgress: "قيد الحل",
          completed: (pct) => `مكتمل (${pct}%)`,
          startModel: "بدء النموذج",
          resumeModel: "استكمال",
          retakeModel: "إعادة المحاولة",
          reviewLast: "مراجعة آخر محاولة",
          modeLabel: "وضع النموذج",
          practiceModeShort: "تدريب ذكي",
          examModeShort: "امتحان بوقت",
          progressMeta: (answered, total) => `أُجيب ${answered} من ${total}`,
          emptyBank: "لا توجد أسئلة مسجّلة لهذه المادة بعد.",
        },
        builder: {
          title: "بناء جلسة مخصصة",
          subtitle: "اضبط جلسة تدريب موجّهة أو محاكاة امتحان محددة بوقت.",
          modeLabel: "وضع الجلسة",
          practiceMode: "تدريب ذكي",
          practiceDesc: "تصحيح فوري وشرح مباشر بعد كل إجابة",
          examMode: "محاكاة امتحان بوقت",
          examDesc: "تظهر الإجابات والشرح فقط بعد تسليم الامتحان",
          scopeLabel: "نطاق الأسئلة",
          scopeAll: "جميع الأسئلة",
          scopeMcq: "اختيار من متعدد فقط",
          scopeTf: "صح وخطأ فقط",
          scopeDoctor: "بنك الدكتور فقط",
          scopeMistakes: "الأخطاء فقط",
          scopeBookmarked: "المحفوظة فقط",
          scopeUnsolved: "غير المحلولة",
          lecturePrefix: "فصل",
          countLabel: "عدد الأسئلة",
          countAll: "الكل",
          timerLabel: "المؤقّت",
          timerNone: "بدون وقت",
          minutesShort: (m) => `${m} د`,
          optionsLabel: "العشوائية",
          shuffleQuestions: "خلط ترتيب الأسئلة",
          shuffleOptions: "خلط ترتيب الاختيارات (آمن بالنص)",
          matchingCount: (count) => `يتطابق ${count} سؤال مع اختياراتك`,
          noMatchHint: "عدّل نطاق الأسئلة لتشمل سؤالًا واحدًا على الأقل.",
          startSession: "بدء الجلسة",
        },
        browser: {
          searchPlaceholder: "ابحث في نص السؤال أو الاختيارات أو الشرح...",
          clearSearch: "مسح",
          printPdf: "حفظ كـ PDF",
          allLectures: "كل المحاضرات",
          allSources: "كل المصادر",
          allMastery: "كل الحالات",
          masteryMastered: "متقَن",
          masteryImproving: "في تحسّن",
          masteryNeedsPractice: "يحتاج تدريبًا",
          masteryUnsolved: "غير محلول",
          masteryDifficult: "صعب",
          showAnswers: "إظهار الإجابات",
          showExplanations: "إظهار الشرح",
          showingCount: (shown, total) => `عرض ${shown} من ${total}`,
          noResults: "لا توجد أسئلة تطابق البحث والفلاتر الحالية.",
          correctAnswerLabel: "الإجابة الصحيحة",
          explanationLabel: "الشرح",
          verifiedSourcesBadge: "مصادر المقرر الموثّقة 100%",
          explanationMasriLabel: "مصري",
          explanationEnLabel: "EN",
          traceTableLabel: "جدول تتبّع المتغيرات",
          clearFilters: "مسح الفلاتر",
          presetMyMistakes: "أخطائي",
          presetExamReady: "جاهز للامتحان",
          presetUnsolved: "غير المحلول",
          startQuizCta: (count) => `ابدأ الاختبار (${count})`,
          lengthAll: "الكل",
          shuffleToggle: "خلط",
          runInCompiler: "تشغيل في المترجم",
          draftBannerTitle: (answered, total) =>
            `استكمال اختبار غير مكتمل (${answered}/${total} محلول)`,
          draftResumeBtn: "استكمال",
          draftDiscardBtn: "تجاهل",
          draftDiscardedToast: "تم مسح مسودة الاختبار",
          draftResumedToast: "تم استكمال الاختبار من حيث توقفت",
          essaysHeading: "مسائل البرمجة المقالية الموثّقة",
          essaysSubtitle:
            "مسائل الدكتور المقالية بلغة C# — مصفوفات صافية بدون LINQ.",
          essayPromptLabel: "نص المسألة",
          essayExpectedOutputLabel: "المخرجات المتوقعة",
          essayShowSolution: "عرض الحل الموثّق (C#)",
          essayHideSolution: "إخفاء الحل الموثّق",
          essayWalkthroughLabel: "شرح خطوة بخطوة",
          essaySolveInCompiler: "حل في المترجم المباشر",
          essayNoLinqTag: "مصفوفات صافية · بدون LINQ",
        },
        badges: {
          mcq: "اختيار من متعدد",
          tf: "صح / خطأ",
          doctor: "بنك الدكتور",
          "past-exam": "امتحان سابق",
          "lab-assignment": "معمل / شيت",
          lecture: "محاضرة",
          difficult: "سؤال صعب",
          conflictTitle: "تنبيه خلاف / دقة",
        },
        runner: {
          backToStudio: "العودة للاستوديو",
          navigatorTitle: "خريطة الأسئلة",
          openNavigator: "الأسئلة",
          closeNavigator: "إغلاق خريطة الأسئلة",
          questionCounter: (current, total) => `سؤال ${current} من ${total}`,
          answeredCounter: (answered, total) => `أُجيب ${answered} من ${total}`,
          timeLeft: "الوقت المتبقي",
          timeUpToast: "انتهى الوقت — جارٍ تسليم الجلسة",
          showHint: "تلميح",
          hideHint: "إخفاء التلميح",
          hintLabel: "تلميح",
          bookmark: "حفظ",
          bookmarked: "محفوظ",
          bookmarkAddedToast: "تم حفظ السؤال في المفضلة",
          bookmarkRemovedToast: "تمت إزالة الحفظ",
          flag: "تمييز",
          flagged: "مميز للمراجعة",
          fontSmaller: "تصغير الخط",
          fontLarger: "تكبير الخط",
          shortcutsBtn: "الاختصارات",
          reportMistake: "الإبلاغ عن خطأ",
          correctFeedback: "إجابة صحيحة",
          wrongFeedback: "إجابة خاطئة · سُجّلت في خزنة الأخطاء",
          correctAnswerIs: "الإجابة الصحيحة",
          markAsGuess: "تحديد كتخمين",
          markedForReview: "مُضاف للمراجعة",
          guessAddedToast: "أُضيف لقائمة المراجعة",
          guessRemovedToast: "تمت إزالة علامة التخمين",
          rapidFireLabel: "سريع بيد واحدة",
          rapidFireToggle: "بيد واحدة",
          rapidAutoAdvance: "انتقال تلقائي",
          rapidShowExplanation: "ليه؟",
          rapidHideExplanation: "إخفاء",
          formulasShort: "القوانين",
          previous: "السابق",
          next: "التالي",
          finishAndSubmit: "إنهاء وتسليم",
          finishAndView: "إنهاء وعرض النتيجة",
          confirmFinishTitle: "تأكيد تسليم الجلسة؟",
          confirmFinishBody: (answered, total, unanswered) =>
            `أجبت عن ${answered} من ${total} سؤال (${unanswered} بدون إجابة). تُحتسب الأسئلة غير المجاب عنها خاطئة.`,
          keepSolving: "متابعة الحل",
          submitNow: "تسليم وعرض النتيجة",
          sessionSavedToast: (score, total, pct) =>
            `تم حفظ الجلسة · ${score}/${total} (${pct}%)`,
          unansweredLabel: "لم يُجب",
        },
        results: {
          completedLabel: "اكتملت الجلسة",
          gradeLabel: (grade) => `التقدير ${grade}`,
          correctStat: "صحيح",
          incorrectStat: "خطأ",
          timeStat: "الزمن المستغرق",
          accuracyStat: "الدقة",
          drillMistakes: (count) => `تدرّب على أخطاء هذا الامتحان (${count})`,
          retakeSession: "إعادة المحاولة",
          backToStudio: "العودة للاستوديو",
          lectureBreakdownTitle: "الدقة حسب المحاضرة",
          reviewTitle: "مراجعة الأسئلة",
          filterAll: "الكل",
          filterWrong: "الخاطئة",
          filterCorrect: "الصحيحة",
          filterBookmarked: "المحفوظة",
          yourAnswer: "إجابتك",
          correctAnswer: "الإجابة الصحيحة",
          unanswered: "لم يُجب عنه",
          noFilterItems: "لا توجد أسئلة مطابقة لهذا الفلتر.",
          reviewGradeText: "مراجعة",
        },
      },
      mistakes: {
        topViews: {
          mistakes: "الأخطاء",
          flashcards: "البطاقات",
        },
        subViews: {
          analytics: "الأخطاء والتحليلات",
          flashcards: "البطاقات التفاعلية",
          bookmarks: "المحفوظات",
          history: "سجل المحاولات",
        },
        kpiSolved: "إجمالي المحلول",
        kpiAccuracy: "الدقة الحالية",
        kpiHistoricalMistakes: "الأخطاء المسجّلة",
        kpiBestStreak: "أطول سلسلة",
        masteryRingLabel: "الإتقان",
        masteryRuleCaption: "إجابتان صحيحتان متتاليتان تنقلان الخطأ إلى متقَن.",
        lifecycleTitle: "دورة إتقان الأخطاء (2 متتالي)",
        stageNeedsPractice: "يحتاج تدريبًا",
        stageImproving: "في تحسّن",
        stageMastered: "متقَن",
        drillsTitle: "تدريبات موجّهة على الأخطاء",
        drillAll: "تدريب على كل الأخطاء",
        drillUnmastered: "غير المتقَنة فقط",
        drillDifficult: "الصعبة (2 فأكثر)",
        drillQuickMix: "مراجعة عشوائية (15 سؤالًا)",
        lectureInsightsTitle: "الأداء حسب المحاضرة",
        strongestLecture: "الأقوى",
        weakestLecture: "يحتاج تركيزًا",
        noLectureData: "أكمل جلسة واحدة لعرض تحليلات الأداء لكل محاضرة.",
        mistakesListTitle: "سجل الأخطاء",
        missedCount: (n) => `أخطأت فيه ${n} مرة`,
        streakProgress: (cur) => `سلسلة ${Math.min(2, cur)} / 2`,
        lastWrongLabel: "آخر إجابة خاطئة",
        correctAnswerLabel: "الإجابة الصحيحة",
        guessedBadge: "تخمين للمراجعة",
        guessedReviewNote: "أُجيب صحيحًا وحُفظ للمراجعة",
        emptyMistakesTitle: "لا توجد أخطاء مسجّلة بعد",
        emptyMistakesBody:
          "أي سؤال تخطئ فيه خلال التدريب أو الامتحان يُسجّل هنا تلقائيًا لمراجعته بتركيز.",
        flashcards: {
          scopeAll: "جميع الأسئلة",
          scopeMistakes: "الأخطاء فقط",
          scopeBookmarked: "المحفوظة",
          cardCounter: (idx, total) => `بطاقة ${idx} من ${total}`,
          flipHint: "اضغط مسافة لقلب البطاقة",
          flipHintTouch: "اضغط على البطاقة لقلبها",
          showOptions: "إظهار الاختيارات",
          clickToReveal: "اضغط البطاقة أو زر المسافة لإظهار الإجابة",
          tapToReveal: "اضغط على البطاقة لإظهار الإجابة",
          clickToFlipBack: "اضغط البطاقة للعودة إلى السؤال",
          tapToFlipBack: "اضغط على البطاقة للعودة إلى السؤال",
          verifiedAnswer: "الإجابة الصحيحة",
          previous: "السابق",
          next: "التالي",
          reviewAgain: "راجع لاحقًا",
          gotIt: "أتقنتها",
          againToast: "أُبقيت البطاقة للمراجعة",
          gotItToast: "تم تحديث مستوى الإتقان",
          emptyScope: "لا توجد بطاقات متاحة ضمن هذا النطاق.",
        },
        bookmarks: {
          title: "الأسئلة المحفوظة",
          quizBookmarksBtn: (count) => `اختبر محفوظاتي (${count})`,
          removeBtn: "إزالة",
          emptyTitle: "لا توجد أسئلة محفوظة",
          emptyBody:
            "استخدم زر الحفظ (أو المفتاح F) أثناء الحل أو التصفح لجمع الأسئلة المهمة هنا.",
        },
        history: {
          title: "سجل المحاولات",
          reviewBtn: "مراجعة",
          scoreLabel: "الدرجة",
          accuracyLabel: "الدقة",
          durationLabel: "المدة",
          emptyTitle: "لا توجد جلسات مكتملة بعد",
          emptyBody:
            "أكمل أي نموذج امتحان أو جلسة مخصصة لتظهر هنا قابلة للمراجعة الكاملة.",
        },
      },
      practical: {
        filterAll: "الكل",
        filterExpected: "سؤال متوقّع",
        statusAll: "الكل",
        statusSolved: "محلول",
        statusUnsolved: "غير محلول",
        expectedBadge: "سؤال متوقّع",
        solvedBadge: "محلول",
        unsolvedBadge: "غير محلول",
        openProblem: "فتح المسألة",
        allProblems: "كل المسائل",
        ioContract: "مواصفات الإدخال والإخراج",
        sampleInput: "مثال الإدخال",
        expectedOutput: "المخرجات المتوقّعة",
        copy: "نسخ",
        copied: "تم النسخ",
        showHint: "إظهار التلميح",
        hideHint: "إخفاء التلميح",
        resetCode: "إعادة الكود",
        runSample: "تشغيل المثال",
        submitSolution: "تسليم الحل",
        running: "جارٍ التشغيل...",
        passedBanner: "مقبول",
        failedBanner: "راجع الحل",
        compilerErrorLabel: "رسالة المترجم",
        testCaseLabel: (index) => `حالة #${index}`,
        hiddenCaseLabel: "حالة إضافية",
        actualOutput: "المخرجات الفعلية",
        casesSummary: (passed, total, ms) =>
          `اجتياز ${passed} من ${total} حالات · ${ms} مللي ثانية`,
        solvedToast: "تم اعتماد المسألة كمحلولة",
        emptyFiltered: "لا توجد مسائل عملية مطابقة لهذا الفلتر.",
      },
      placeholders: {
        banksTitle: "بنوك الأسئلة والامتحانات",
        banksBody:
          "نماذج امتحانات متوازنة وجلسات مخصصة بوقت وفلاتر للمصدر ومُشغّل أسئلة تفاعلي ستُضاف هنا.",
        banksStep: "مجدولة للخطوة 3",
        mistakesTitle: "الأخطاء والبطاقات",
        mistakesBody:
          "تسجيل تلقائي للأخطاء وتدريبات الإتقان وسجل المحاولات وبطاقات المراجعة ستُضاف هنا.",
        mistakesStep: "مجدولة للخطوة 4",
        practicalTitle: "المعمل العملي",
        practicalBody:
          "مسائل برمجة عملية بلغة C++ وأسئلة الامتحان العملي المتوقعة وحالات الاختبار ستُضاف هنا.",
        practicalStep: "مجدولة للخطوة 4",
      },
    },
  },
};
