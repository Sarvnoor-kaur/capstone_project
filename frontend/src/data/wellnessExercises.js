// Breathing-only wellness activities for Mentovya

export const WELLNESS_CATEGORIES = [
  {
    id: "breathing",
    label: "Breathing Exercises",
    shortLabel: "Breathing",
    iconName: "Wind",
    emoji: "💨",
    count: 3,
    description: "Rhythmic breathwork patterns to regulate your nervous system and steady your heartbeat.",
    badge: "Breathwork",
  },
];

export const BREATHING_EXERCISES = [
  {
    id: "box",
    name: "Box Breathing",
    tagline: "Equal Ratio Technique",
    category: "breathing",
    description:
      "A structured breathing pattern used by wellness practitioners and athletes to pause, reset your nervous system, and regain mental clarity.",
    pattern: [
      { phase: "inhale", label: "Breathe In", duration: 4 },
      { phase: "hold-in", label: "Hold", duration: 4 },
      { phase: "exhale", label: "Breathe Out", duration: 4 },
      { phase: "hold-out", label: "Hold", duration: 4 },
    ],
    patternDisplay: "4s Inhale • 4s Hold • 4s Exhale • 4s Hold",
    defaultDuration: 3,
    difficulty: "Beginner",
    estimatedDuration: "3 min",
    color: "#A99BEA",
    gradient: "linear-gradient(135deg, #A99BEA 0%, #DCD6F7 100%)",
    iconColor: "#6B58CD",
    accentBg: "rgba(169, 155, 234, 0.15)",
    benefits: ["Regulates nervous system", "Sharpens mental focus", "Reduces acute stress"],
  },
  {
    id: "deep",
    name: "Deep Breathing",
    tagline: "Extended Exhale",
    category: "breathing",
    description:
      "A gentle rhythm featuring an extended exhalation that activates your parasympathetic nervous system for a deeply relaxing mental break.",
    pattern: [
      { phase: "inhale", label: "Breathe In", duration: 4 },
      { phase: "exhale", label: "Breathe Out", duration: 6 },
    ],
    patternDisplay: "4s Inhale • 6s Exhale",
    defaultDuration: 3,
    difficulty: "Gentle",
    estimatedDuration: "3 min",
    color: "#B8E6D5",
    gradient: "linear-gradient(135deg, #B8E6D5 0%, #8FE3C7 100%)",
    iconColor: "#2D8A68",
    accentBg: "rgba(184, 230, 213, 0.2)",
    benefits: ["Lowers heart rate", "Calms racing thoughts", "Great for study pauses"],
  },
  {
    id: "relaxation",
    name: "Relaxation Breathing",
    tagline: "Gentle Harmony",
    category: "breathing",
    description:
      "A smooth, balanced breathing exercise tailored for beginners to release tension and settle into comfortable, relaxed presence.",
    pattern: [
      { phase: "inhale", label: "Breathe In", duration: 4 },
      { phase: "exhale", label: "Breathe Out", duration: 4 },
    ],
    patternDisplay: "4s Inhale • 4s Exhale",
    defaultDuration: 3,
    difficulty: "All Levels",
    estimatedDuration: "3 min",
    color: "#F4CDBB",
    gradient: "linear-gradient(135deg, #F4CDBB 0%, #FFE5D9 100%)",
    iconColor: "#C96D46",
    accentBg: "rgba(244, 205, 187, 0.25)",
    benefits: ["Beginner friendly", "Eases physical tension", "Promotes emotional peace"],
  },
];

export const GUIDED_WELLNESS_EXERCISES = [];
