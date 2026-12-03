import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import WelcomeHero from "../components/dashboard/WelcomeHero";
import DailyMoodCheck from "../components/dashboard/DailyMoodCheck";
import AICompanionPromo from "../components/dashboard/AICompanionPromo";
import WellnessCarousel from "../components/dashboard/WellnessCarousel";
import WellnessGallery from "../components/dashboard/WellnessGallery";
import MoodAnalytics from "../components/dashboard/MoodAnalytics";
import WellnessActivities from "../components/dashboard/WellnessActivities";
import WellnessResources from "../components/dashboard/WellnessResources";
import RecentActivity from "../components/dashboard/RecentActivity";
import {
  TrendingUp,
  Wind,
  Sparkles,
  Compass,
  Image,
  BookOpen,
  Clock,
  BookHeart,
} from "lucide-react";
import "../styles/premium-base.css";
import "./DashboardPage.css";

const DashboardPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [moodEntries, setMoodEntries] = useState([]);
  const [moodStats, setMoodStats] = useState(null);
  const [moodLoading, setMoodLoading] = useState(true);
  const [moodError, setMoodError] = useState("");
  const [counselorSharingEnabled, setCounselorSharingEnabled] = useState(false);
  const [sharingPreferenceLoading, setSharingPreferenceLoading] = useState(true);
  const [sharingPreferenceError, setSharingPreferenceError] = useState("");

  useEffect(() => {
    let active = true;
    axios
      .get("/students/profile")
      .then((response) => {
        if (active) {
          setCounselorSharingEnabled(
            response.data.profile?.shareMoodWithCounselor === true
          );
        }
      })
      .catch((err) => {
        console.error("Failed to load mood sharing preference", err);
        if (active) {
          setSharingPreferenceError(
            "The sharing preference could not be loaded."
          );
        }
      })
      .finally(() => {
        if (active) setSharingPreferenceLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadMoodData = useCallback(async () => {
    setMoodLoading(true);
    setMoodError("");
    try {
      const [entriesResponse, statsResponse] = await Promise.all([
        axios.get("/mood"),
        axios.get("/mood/stats"),
      ]);
      setMoodEntries(
        Array.isArray(entriesResponse.data) ? entriesResponse.data : []
      );
      setMoodStats(statsResponse.data);
    } catch (err) {
      console.error("Failed to load dashboard mood data", err);
      setMoodError("Mood data could not be loaded. Please try again later.");
    } finally {
      setMoodLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMoodData();
  }, [loadMoodData]);

  const handleMoodSubmit = async (mood, shareWithCounselor = false) => {
    try {
      // Backend Mongoose schema requires `mood` to be a Number (1 to 5)
      await axios.post("/mood", {
        mood: Number(mood.value) || 3,
        note: `Checked in feeling ${mood.label}`,
        shareWithCounselor,
      });
      await loadMoodData();
    } catch (err) {
      console.error("Failed to submit mood", err);
      throw err;
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const quickJumpTabs = [
    { label: "Private Journal", icon: BookHeart, route: "/journal" },
    { label: "Mood Analytics", icon: TrendingUp, targetId: "mood-analytics-section" },
    { label: "Breathing Exercise", icon: Wind, route: "/breathing" },
    { label: "AI Companion", icon: Sparkles, targetId: "ai-companion-section" },
    { label: "Wellness Activities", icon: Compass, targetId: "activities-section" },
    { label: "Inspiration Gallery", icon: Image, targetId: "gallery-section" },
    { label: "Wellness Resources", icon: BookOpen, targetId: "resources-section" },
    { label: "Recent Check-ins", icon: Clock, targetId: "recent-activity-section" },
  ];

  return (
    <div className="premium-dashboard">
      {/* 1. Large Welcome Hero Section with Lifestyle Photography */}
      <WelcomeHero
        userName={user?.name || "Friend"}
        weeklyStats={moodStats}
        todayMood={moodStats?.todayMood}
        statsLoading={moodLoading}
        statsError={Boolean(moodError)}
        counselorSharingEnabled={counselorSharingEnabled}
        sharingPreferenceLoading={sharingPreferenceLoading}
        sharingPreferenceError={sharingPreferenceError}
      />

      {moodError && (
        <div className="alert alert-error" role="alert">
          {moodError}
        </div>
      )}

      {/* Quick Jump Section Pills */}
      <nav className="dashboard-quick-nav" aria-label="Dashboard quick navigation">
        <div className="quick-nav-track">
          {quickJumpTabs.map((tab, idx) => {
            const Icon = tab.icon;
            return (
              <button
                key={idx}
                className="quick-nav-pill"
                onClick={() => {
                  if (tab.route) {
                    navigate(tab.route);
                  } else if (tab.targetId) {
                    scrollToSection(tab.targetId);
                  }
                }}
              >
                <Icon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 2. Interactive Daily Mood Check-in */}
      <div id="mood-checkin-section">
        <DailyMoodCheck
          onMoodSubmit={handleMoodSubmit}
          weeklyStats={moodStats}
          statsLoading={moodLoading}
          statsError={Boolean(moodError)}
        />
      </div>

      {/* 3. PROMINENT: Weekly Mood Analytics & Progress Charts (Moved right after Check-in!) */}
      <div id="mood-analytics-section">
        <MoodAnalytics
          moods={moodEntries}
          loading={moodLoading}
          error={moodError}
        />
        <div style={{ display: "flex", justifyContent: "center", marginTop: "1.25rem", marginBottom: "1.5rem" }}>
          <button
            onClick={() => navigate("/analytics")}
            style={{
              display: "inline-flex", alignItems: "center", gap: "0.5rem",
              padding: "0.85rem 2rem",
              background: "linear-gradient(135deg, #A99BEA 0%, #8B7FD9 100%)",
              color: "white", border: "none", borderRadius: "9999px",
              fontFamily: "var(--font-primary)", fontSize: "0.9375rem", fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 6px 20px rgba(169,155,234,0.4)",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 10px 28px rgba(169,155,234,0.5)"; }}
            onMouseLeave={e => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = "0 6px 20px rgba(169,155,234,0.4)"; }}
          >
            <TrendingUp size={18} />
            View Full Analytics Dashboard →
          </button>
        </div>
      </div>

      {/* 4. AI Companion Promotional Section with 3D Illustration & CTA */}
      <div id="ai-companion-section">
        <AICompanionPromo />
      </div>

      {/* 5. Personalized Wellness Activity Recommendations */}
      <div id="activities-section">
        <WellnessActivities />
      </div>

      {/* 6. Explore Wellness Horizontal Swiper Carousel */}
      <div id="explore-carousel-section">
        <WellnessCarousel />
      </div>

      {/* 7. Masonry-style Wellness Image Gallery with Interactive Lightbox */}
      <div id="gallery-section">
        <WellnessGallery />
      </div>

      {/* 8. Educational Wellness Resources Section */}
      <div id="resources-section">
        <WellnessResources />
      </div>

      {/* 9. Recent Mood Check-ins */}
      <div id="recent-activity-section">
        <RecentActivity
          moods={moodEntries}
          loading={moodLoading}
          error={moodError}
        />
      </div>
    </div>
  );
};

export default DashboardPage;
