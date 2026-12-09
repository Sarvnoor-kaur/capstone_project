import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Wind,
  Play,
  Pause,
  RotateCcw,
  Square,
  ArrowLeft,
  Clock,
  CheckCircle2,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  Info,
  RefreshCw,
  Lightbulb,
  Check,
  Layers,
} from "lucide-react";
import {
  WELLNESS_CATEGORIES,
  BREATHING_EXERCISES,
  GUIDED_WELLNESS_EXERCISES,
} from "../data/wellnessExercises";
import PostureVisual from "../components/PostureVisual";
import PageHeader from "../components/ui/PageHeader";
import { completePlanActivity } from "../services/wellnessPlanService";
import "./BreathingExercisePage.css";

const DURATION_OPTIONS = [
  { value: 1, label: "1 min", seconds: 60 },
  { value: 3, label: "3 min", seconds: 180 },
  { value: 5, label: "5 min", seconds: 300 },
];

const BreathingExercisePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planActivityId = searchParams.get("planActivityId");
  const scheduledDate = searchParams.get("scheduledDate");
  const [planProgressMessage, setPlanProgressMessage] = useState("");

  const reportPlannedExerciseCompletion = useCallback(async () => {
    if (!planActivityId || !scheduledDate) return;
    try {
      await completePlanActivity(planActivityId, scheduledDate);
      setPlanProgressMessage("Your planned activity is marked complete.");
    } catch (error) {
      console.error("Could not update wellness plan after breathing exercise:", error);
      setPlanProgressMessage(
        "Your session is complete. The plan could not be updated, but you can mark it complete from your plan."
      );
    }
  }, [planActivityId, scheduledDate]);

  // Active Category: 'breathing' | 'yoga' | 'stretching' | 'meditation' | 'relaxation'
  const [activeCategory, setActiveCategory] = useState("breathing");

  // Navigation states: 'select' | 'breathing-session' | 'guided-session' | 'completed'
  const [viewState, setViewState] = useState("select");

  // Selection state for breathing
  const [selectedBreathing, setSelectedBreathing] = useState(BREATHING_EXERCISES[0]);
  const [selectedDuration, setSelectedDuration] = useState(3);
  const [skipHolds, setSkipHolds] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);

  // Active Breathing Session Engine state
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [isBreathingPaused, setIsBreathingPaused] = useState(false);
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState(4);
  const phaseSecondsLeftRef = useRef(4);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [totalSecondsLeft, setTotalSecondsLeft] = useState(180);
  const totalSecondsLeftRef = useRef(180);
  const [completedCycles, setCompletedCycles] = useState(0);

  // Active Guided Activity State (Yoga, Stretching, Meditation, PMR)
  const [selectedGuided, setSelectedGuided] = useState(GUIDED_WELLNESS_EXERCISES[0]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [stepSecondsLeft, setStepSecondsLeft] = useState(45);
  const [isStepTimerRunning, setIsStepTimerRunning] = useState(true);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [completedSteps, setCompletedSteps] = useState(new Set());
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [totalGuidedDurationPracticed, setTotalGuidedDurationPracticed] = useState(0);

  // Completed item memory for celebration screen
  const [lastCompletedExercise, setLastCompletedExercise] = useState(null);

  // Audio tone context (optional gentle ambient chime)
  const audioContextRef = useRef(null);

  const playChime = useCallback(
    (frequency = 440) => {
      if (!soundEnabled) return;
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        if (!audioContextRef.current) {
          audioContextRef.current = new AudioContext();
        }
        const ctx = audioContextRef.current;
        if (ctx.state === "suspended") {
          ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(frequency, ctx.currentTime);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.8);
      } catch {
        // Audio playback silently disabled if not allowed
      }
    },
    [soundEnabled]
  );

  // ══════════════════════════════════════════════════════════════
  // BREATHING ENGINE (100% PRESERVED)
  // ══════════════════════════════════════════════════════════════
  const getActivePattern = useCallback(() => {
    if (!selectedBreathing) return [];
    if (skipHolds) {
      return selectedBreathing.pattern.filter(
        (p) => p.phase === "inhale" || p.phase === "exhale"
      );
    }
    return selectedBreathing.pattern;
  }, [selectedBreathing, skipHolds]);

  const handleStartBreathing = (exercise, durationMin = selectedDuration) => {
    setSelectedBreathing(exercise);
    setSelectedDuration(durationMin);
    const pattern = skipHolds
      ? exercise.pattern.filter((p) => p.phase === "inhale" || p.phase === "exhale")
      : exercise.pattern;
    const initialPhaseDuration = pattern[0]?.duration || 4;
    setCurrentPhaseIndex(0);
    setPhaseSecondsLeft(initialPhaseDuration);
    phaseSecondsLeftRef.current = initialPhaseDuration;
    setPhaseProgress(0);
    setTotalSecondsLeft(durationMin * 60);
    totalSecondsLeftRef.current = durationMin * 60;
    setCompletedCycles(0);
    setIsBreathingActive(true);
    setIsBreathingPaused(false);
    setViewState("breathing-session");
    playChime(520);
  };

  const handlePauseBreathing = () => setIsBreathingPaused(true);
  const handleResumeBreathing = () => setIsBreathingPaused(false);

  const handleRestartBreathing = () => {
    const pattern = getActivePattern();
    const initialPhaseDuration = pattern[0]?.duration || 4;
    setCurrentPhaseIndex(0);
    setPhaseSecondsLeft(initialPhaseDuration);
    phaseSecondsLeftRef.current = initialPhaseDuration;
    setPhaseProgress(0);
    setTotalSecondsLeft(selectedDuration * 60);
    totalSecondsLeftRef.current = selectedDuration * 60;
    setCompletedCycles(0);
    setIsBreathingPaused(false);
    setIsBreathingActive(true);
    playChime(520);
  };

  const handleEndBreathing = () => {
    setIsBreathingActive(false);
    setIsBreathingPaused(false);
    setViewState("select");
  };

  useEffect(() => {
    if (viewState !== "breathing-session" || !isBreathingActive || isBreathingPaused)
      return;

    const pattern = getActivePattern();
    if (!pattern.length) return;

    const tickIntervalMs = 100;
    const interval = setInterval(() => {
      const nextTotalSeconds = Math.max(
        0,
        totalSecondsLeftRef.current - tickIntervalMs / 1000
      );
      totalSecondsLeftRef.current = nextTotalSeconds;
      setTotalSecondsLeft(nextTotalSeconds);

      if (nextTotalSeconds <= 0) {
        setIsBreathingActive(false);
        setLastCompletedExercise({
          name: selectedBreathing.name,
          category: "breathing",
          duration: `${selectedDuration} min`,
          detail: `${completedCycles} ${completedCycles === 1 ? "cycle" : "cycles"}`,
          tagline: selectedBreathing.tagline,
        });
        void reportPlannedExerciseCompletion();
        setViewState("completed");
        playChime(587);
        return;
      }

      const currentPhase = pattern[currentPhaseIndex];
      const nextPhaseSeconds =
        phaseSecondsLeftRef.current - tickIntervalMs / 1000;

      if (nextPhaseSeconds <= 0.05) {
        const nextIndex = (currentPhaseIndex + 1) % pattern.length;
        const nextPhase = pattern[nextIndex];
        phaseSecondsLeftRef.current = nextPhase.duration;
        setCurrentPhaseIndex(nextIndex);
        setPhaseSecondsLeft(nextPhase.duration);
        setPhaseProgress(0);

        if (nextIndex === 0) {
          setCompletedCycles((count) => count + 1);
        }

        if (nextPhase.phase === "inhale") {
          playChime(440);
        } else if (nextPhase.phase === "exhale") {
          playChime(370);
        } else {
          playChime(415);
        }
      } else {
        phaseSecondsLeftRef.current = nextPhaseSeconds;
        setPhaseSecondsLeft(nextPhaseSeconds);
        const elapsed = currentPhase.duration - nextPhaseSeconds;
        setPhaseProgress(
          Math.min(1, Math.max(0, elapsed / currentPhase.duration))
        );
      }
    }, tickIntervalMs);

    return () => clearInterval(interval);
  }, [
    viewState,
    isBreathingActive,
    isBreathingPaused,
    currentPhaseIndex,
    getActivePattern,
    playChime,
    selectedBreathing,
    selectedDuration,
    completedCycles,
    reportPlannedExerciseCompletion,
  ]);

  // Breathing circle calculations
  const breathingPattern = getActivePattern();
  const currentBreathingPhase = breathingPattern[currentPhaseIndex] || {
    phase: "inhale",
    label: "Breathe In",
    duration: 4,
  };

  let circleScale = 1;
  if (currentBreathingPhase.phase === "inhale") {
    circleScale = 1 + phaseProgress * 0.45;
  } else if (currentBreathingPhase.phase === "exhale") {
    circleScale = 1.45 - phaseProgress * 0.45;
  } else {
    circleScale = currentBreathingPhase.phase === "hold-in" ? 1.45 : 1.0;
  }

  // ══════════════════════════════════════════════════════════════
  // STEP-BY-STEP GUIDED EXERCISES ENGINE (YOGA, STRETCHING, ETC.)
  // ══════════════════════════════════════════════════════════════
  const handleStartGuided = (exercise) => {
    setSelectedGuided(exercise);
    setCurrentStepIndex(0);
    const initialDuration = exercise.steps[0]?.durationSec || 45;
    setStepSecondsLeft(initialDuration);
    setIsStepTimerRunning(true);
    setCompletedSteps(new Set());
    setSessionStartTime(Date.now());
    setViewState("guided-session");
    playChime(520);
  };

  const currentStep = useMemo(() => {
    if (!selectedGuided || !selectedGuided.steps) return null;
    return selectedGuided.steps[currentStepIndex] || selectedGuided.steps[0];
  }, [selectedGuided, currentStepIndex]);

  // Step countdown timer tick (1 second)
  useEffect(() => {
    if (viewState !== "guided-session" || !isStepTimerRunning) return;

    const timer = setInterval(() => {
      setStepSecondsLeft((prev) => {
        if (prev <= 1) {
          playChime(480);
          setCompletedSteps((prevSet) => new Set(prevSet).add(currentStepIndex));

          if (autoAdvance) {
            if (currentStepIndex < selectedGuided.steps.length - 1) {
              const nextIdx = currentStepIndex + 1;
              setCurrentStepIndex(nextIdx);
              return selectedGuided.steps[nextIdx]?.durationSec || 45;
            } else {
              handleCompleteGuidedExercise();
              return 0;
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [viewState, isStepTimerRunning, currentStepIndex, selectedGuided, autoAdvance, playChime]);

  const handleNextStep = () => {
    if (!selectedGuided) return;
    setCompletedSteps((prev) => new Set(prev).add(currentStepIndex));
    if (currentStepIndex < selectedGuided.steps.length - 1) {
      const nextIdx = currentStepIndex + 1;
      setCurrentStepIndex(nextIdx);
      setStepSecondsLeft(selectedGuided.steps[nextIdx]?.durationSec || 45);
      setIsStepTimerRunning(true);
      playChime(440);
    } else {
      handleCompleteGuidedExercise();
    }
  };

  const handlePreviousStep = () => {
    if (currentStepIndex > 0) {
      const prevIdx = currentStepIndex - 1;
      setCurrentStepIndex(prevIdx);
      setStepSecondsLeft(selectedGuided.steps[prevIdx]?.durationSec || 45);
      setIsStepTimerRunning(true);
    }
  };

  const handleJumpToStep = (index) => {
    if (!selectedGuided || index < 0 || index >= selectedGuided.steps.length) return;
    setCurrentStepIndex(index);
    setStepSecondsLeft(selectedGuided.steps[index]?.durationSec || 45);
    setIsStepTimerRunning(true);
  };

  const handleRestartStep = () => {
    if (!currentStep) return;
    setStepSecondsLeft(currentStep.durationSec || 45);
    setIsStepTimerRunning(true);
    playChime(520);
  };

  const handleRestartFullExercise = () => {
    setCurrentStepIndex(0);
    setStepSecondsLeft(selectedGuided.steps[0]?.durationSec || 45);
    setIsStepTimerRunning(true);
    setCompletedSteps(new Set());
    playChime(520);
  };

  const handleExitGuided = () => {
    setIsStepTimerRunning(false);
    setViewState("select");
  };

  const handleCompleteGuidedExercise = () => {
    setIsStepTimerRunning(false);
    const durationSpentSec = sessionStartTime
      ? Math.max(1, Math.round((Date.now() - sessionStartTime) / 1000))
      : 180;
    const durationMinFormatted = Math.max(1, Math.round(durationSpentSec / 60));
    setTotalGuidedDurationPracticed(durationMinFormatted);

    setLastCompletedExercise({
      name: selectedGuided.name,
      category: selectedGuided.category,
      duration: `${durationMinFormatted} min`,
      detail: `${selectedGuided.steps.length} of ${selectedGuided.steps.length} steps`,
      tagline: selectedGuided.tagline,
    });
    void reportPlannedExerciseCompletion();
    setViewState("completed");
    playChime(587);
  };

  // Format seconds to mm:ss
  const formatTime = (totalSec) => {
    const sec = Math.ceil(totalSec);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const totalBreathingSessionSec = selectedDuration * 60;
  const breathingProgressPercent = Math.min(
    100,
    Math.max(
      0,
      ((totalBreathingSessionSec - totalSecondsLeft) / totalBreathingSessionSec) * 100
    )
  );

  // Filter guided exercises by selected category
  const activeGuidedList = useMemo(() => {
    return GUIDED_WELLNESS_EXERCISES.filter((ex) => ex.category === activeCategory);
  }, [activeCategory]);

  const activeCategoryInfo = WELLNESS_CATEGORIES.find((c) => c.id === activeCategory);

  const soundButton = (
    <button
      type="button"
      className="btn btn-ghost btn-icon"
      onClick={() => setSoundEnabled(!soundEnabled)}
      aria-pressed={soundEnabled}
      aria-label={soundEnabled ? "Turn off audio chimes" : "Turn on audio chimes"}
      title={soundEnabled ? "Turn off audio chimes" : "Turn on audio chimes"}
    >
      {soundEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
    </button>
  );

  /* ------------------------------------------------------------ Catalogue */
  if (viewState === "select") {
    return (
      <div className="page breathing">
        <PageHeader
          eyebrow="Wellbeing"
          title="Breathing and movement"
          subtitle="Short guided exercises to help you settle, stretch and reset between classes."
        />

        <div className="tabs" role="tablist" aria-label="Exercise type">
          {WELLNESS_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              className="tab"
              aria-selected={activeCategory === cat.id}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
              <span className="tab__count">{cat.count}</span>
            </button>
          ))}
        </div>

        {activeCategory === "breathing" ? (
          <>
            <div className="card breathing-options">
              <div className="breathing-options__group">
                <span className="form-label" id="duration-label">
                  Session length
                </span>
                <div className="segmented" role="group" aria-labelledby="duration-label">
                  {DURATION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={selectedDuration === opt.value ? "active" : ""}
                      aria-pressed={selectedDuration === opt.value}
                      onClick={() => setSelectedDuration(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={skipHolds}
                  onChange={(e) => setSkipHolds(e.target.checked)}
                />
                <span className="switch__track" aria-hidden="true" />
                <span>
                  Gentle mode <span className="text-muted">(skip breath holds)</span>
                </span>
              </label>
            </div>

            <div className="exercise-grid">
              {BREATHING_EXERCISES.map((exercise) => (
                <article key={exercise.id} className="card exercise-card">
                  <div className="exercise-card__head">
                    <span className="exercise-card__icon" aria-hidden="true">
                      <Wind size={18} />
                    </span>
                    <span className="badge">{exercise.tagline}</span>
                  </div>
                  <h2 className="exercise-card__title">{exercise.name}</h2>
                  <p className="exercise-card__desc">{exercise.description}</p>
                  <dl className="exercise-card__pattern">
                    <dt>Rhythm</dt>
                    <dd>{exercise.patternDisplay}</dd>
                  </dl>
                  <ul className="exercise-card__benefits">
                    {exercise.benefits.map((b) => (
                      <li key={b}>
                        <Check size={14} aria-hidden="true" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn btn-primary btn-block exercise-card__start"
                    onClick={() => handleStartBreathing(exercise)}
                  >
                    <Play size={16} aria-hidden="true" />
                    Start {exercise.name.toLowerCase()}
                  </button>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            {activeCategoryInfo?.description && (
              <p className="breathing__intro">{activeCategoryInfo.description}</p>
            )}
            <div className="exercise-grid">
              {activeGuidedList.map((exercise) => (
                <article key={exercise.id} className="card exercise-card exercise-card--guided">
                  <div className="exercise-card__visual">
                    <PostureVisual exerciseId={exercise.id} stepNumber={1} />
                  </div>
                  <div className="exercise-card__meta">
                    <span className="badge">{exercise.difficulty}</span>
                    <span>
                      <Clock size={14} aria-hidden="true" />
                      {exercise.estimatedDuration}
                    </span>
                    <span>
                      <Layers size={14} aria-hidden="true" />
                      {exercise.steps.length} steps
                    </span>
                  </div>
                  <h2 className="exercise-card__title">{exercise.name}</h2>
                  <p className="exercise-card__desc">{exercise.description}</p>
                  <ul className="exercise-card__benefits">
                    {exercise.benefits.slice(0, 3).map((b) => (
                      <li key={b}>
                        <Check size={14} aria-hidden="true" />
                        {b}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn btn-primary btn-block exercise-card__start"
                    onClick={() => handleStartGuided(exercise)}
                  >
                    <Play size={16} aria-hidden="true" />
                    Start exercise
                  </button>
                </article>
              ))}
            </div>
          </>
        )}

        <div className="alert alert-info breathing__notice">
          <Info size={16} aria-hidden="true" />
          <span>
            These exercises should feel comfortable. If you feel pain, strain or light-headedness, stop
            and return to a natural, resting position.
          </span>
        </div>
      </div>
    );
  }

  /* ----------------------------------------------------- Breathing session */
  if (viewState === "breathing-session") {
    const seconds = Math.max(1, Math.ceil(phaseSecondsLeft));
    return (
      <div className="page breathing">
        <div className="session-bar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleEndBreathing}>
            <ArrowLeft size={16} aria-hidden="true" />
            End session
          </button>
          <div className="session-bar__title">
            <strong>{selectedBreathing.name}</strong>
            <span>Cycle {completedCycles + 1}</span>
          </div>
          {soundButton}
        </div>

        <section className="card session" aria-label="Breathing session">
          <div className="session__progress">
            <div className="session__progress-row">
              <span>
                <strong>{formatTime(totalSecondsLeft)}</strong> left
              </span>
              <span>{Math.round(breathingProgressPercent)}%</span>
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-label="Session progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(breathingProgressPercent)}
            >
              <div className="progress__fill" style={{ width: `${breathingProgressPercent}%` }} />
            </div>
          </div>

          <div className={`breath ${isBreathingPaused ? "is-paused" : ""}`}>
            <div className="breath__ring" style={{ transform: `scale(${circleScale * 1.12})` }} />
            <div
              className={`breath__circle is-${currentBreathingPhase.phase}`}
              style={{ transform: `scale(${circleScale})` }}
            />
            <div className="breath__label" aria-live="polite">
              <span className="breath__phase">{currentBreathingPhase.label}</span>
              <span className="breath__count" aria-hidden="true">
                {seconds}
              </span>
            </div>
          </div>

          <p className="session__status" role="status">
            {isBreathingPaused ? "Paused. Take a natural breath, then resume when you're ready." : " "}
          </p>

          <div className="session__controls">
            {!isBreathingPaused ? (
              <button type="button" className="btn btn-primary btn-lg" onClick={handlePauseBreathing}>
                <Pause size={18} aria-hidden="true" />
                Pause
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-lg" onClick={handleResumeBreathing}>
                <Play size={18} aria-hidden="true" />
                Resume
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-lg" onClick={handleRestartBreathing}>
              <RotateCcw size={18} aria-hidden="true" />
              Restart
            </button>
            <button type="button" className="btn btn-secondary btn-lg" onClick={handleEndBreathing}>
              <Square size={16} aria-hidden="true" />
              End
            </button>
          </div>

          <p className="session__note">
            Pause or stop at any time if you feel uncomfortable or light-headed.
          </p>
        </section>
      </div>
    );
  }

  /* ------------------------------------------------------- Guided session */
  if (viewState === "guided-session" && currentStep) {
    const isLast = currentStepIndex === selectedGuided.steps.length - 1;
    return (
      <div className="page breathing">
        <div className="session-bar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleExitGuided}>
            <ArrowLeft size={16} aria-hidden="true" />
            Exit
          </button>
          <div className="session-bar__title">
            <strong>{selectedGuided.name}</strong>
            <span>{selectedGuided.tagline}</span>
          </div>
          {soundButton}
        </div>

        <nav className="stepper" aria-label="Exercise steps">
          {selectedGuided.steps.map((st, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isDone = completedSteps.has(idx) || idx < currentStepIndex;
            return (
              <button
                key={st.stepNumber}
                type="button"
                className={`stepper__step ${isCurrent ? "is-current" : ""} ${isDone ? "is-done" : ""}`}
                onClick={() => handleJumpToStep(idx)}
                aria-current={isCurrent ? "step" : undefined}
                title={st.title}
              >
                <span className="stepper__dot">{isDone && !isCurrent ? <Check size={12} aria-hidden="true" /> : idx + 1}</span>
                <span className="stepper__label">Step {idx + 1}</span>
              </button>
            );
          })}
        </nav>

        <section className="card guided">
          <div className="guided__visual">
            <PostureVisual exerciseId={selectedGuided.id} stepNumber={currentStep.stepNumber} />
            <div className="guided__timer">
              <Clock size={14} aria-hidden="true" />
              <strong>{formatTime(stepSecondsLeft)}</strong>
            </div>
          </div>

          <div className="guided__content">
            <p className="page-eyebrow">
              Step {currentStepIndex + 1} of {selectedGuided.steps.length}
              {currentStep.subtitle ? ` · ${currentStep.subtitle}` : ""}
            </p>
            <h1 className="guided__title">{currentStep.title}</h1>
            <p className="guided__instruction">{currentStep.instruction}</p>

            <div className="guided__note">
              <Wind size={16} aria-hidden="true" />
              <div>
                <p className="guided__note-label">Breathing</p>
                <p>{currentStep.breathingCue}</p>
              </div>
            </div>

            {currentStep.tip && (
              <div className="guided__note">
                <Lightbulb size={16} aria-hidden="true" />
                <div>
                  <p className="guided__note-label">Tip</p>
                  <p>{currentStep.tip}</p>
                </div>
              </div>
            )}
          </div>
        </section>

        <div className="guided__controls">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handlePreviousStep}
            disabled={currentStepIndex === 0}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Previous
          </button>

          <div className="guided__controls-center">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsStepTimerRunning(!isStepTimerRunning)}
            >
              {isStepTimerRunning ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
              {isStepTimerRunning ? "Pause timer" : "Resume timer"}
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleRestartStep}>
              <RotateCcw size={16} aria-hidden="true" />
              Restart step
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleRestartFullExercise}>
              <RefreshCw size={16} aria-hidden="true" />
              Start over
            </button>
          </div>

          {isLast ? (
            <button type="button" className="btn btn-primary" onClick={handleCompleteGuidedExercise}>
              Finish
              <CheckCircle2 size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleNextStep}>
              Next step
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------------ Completed */
  if (viewState !== "completed") return null;

  return (
    <div className="page breathing">
      <section className="card completed">
        <span className="completed__icon" aria-hidden="true">
          <CheckCircle2 size={28} />
        </span>
        <h1 className="completed__title">Session complete</h1>
        <p className="completed__text">
          Nice work taking a few minutes for yourself. Short breaks like this can help you reset and
          refocus.
        </p>
        {planProgressMessage && (
          <p className="completed__text" role="status">{planProgressMessage}</p>
        )}

        <dl className="completed__stats">
          <div>
            <dt>Exercise</dt>
            <dd>{lastCompletedExercise?.name || selectedGuided?.name || selectedBreathing?.name}</dd>
          </div>
          <div>
            <dt>Duration</dt>
            <dd>{lastCompletedExercise?.duration || "—"}</dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>{lastCompletedExercise?.detail || "—"}</dd>
          </div>
        </dl>

        <div className="completed__actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              if (lastCompletedExercise?.category === "breathing") {
                handleStartBreathing(selectedBreathing);
              } else if (selectedGuided) {
                handleStartGuided(selectedGuided);
              }
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            Practice again
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setViewState("select")}>
            More exercises
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => navigate("/dashboard")}>
            Back to dashboard
          </button>
        </div>
      </section>
    </div>
  );
};

export default BreathingExercisePage;
