import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { NotebookPen, LifeBuoy, BarChart3, Heart } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import axios from "../api/axiosClient";
import PageHeader from "../components/ui/PageHeader";
import DailyMoodCheck from "../components/dashboard/DailyMoodCheck";
import MoodAnalytics from "../components/dashboard/MoodAnalytics";
import WellnessActivities from "../components/dashboard/WellnessActivities";
import WellnessResources from "../components/dashboard/WellnessResources";
import RecentActivity from "../components/dashboard/RecentActivity";
import "./DashboardPage.css";

const getGreeting = (date = new Date()) => {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const DashboardPage = () => {
  const { user } = useAuth();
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
          setCounselorSharingEnabled(response.data.profile?.shareMoodWithCounselor === true);
        }
      })
      .catch((err) => {
        console.error("Failed to load mood sharing preference", err);
        if (active) {
          setSharingPreferenceError("The sharing preference could not be loaded.");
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
      setMoodEntries(Array.isArray(entriesResponse.data) ? entriesResponse.data : []);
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
      if (err.response?.status === 409) {
        await loadMoodData();
      }
      throw err;
    }
  };

  const firstName = (user?.name || "there").split(" ")[0];
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="dashboard">
      <PageHeader
        title={`${getGreeting()}, ${firstName}`}
        subtitle={today}
        actions={
          <>
            <Link to="/journal" className="btn btn-secondary">
              <NotebookPen size={16} /> New journal entry
            </Link>
            <Link to="/wellness-plan" className="btn btn-secondary">
              <Heart size={16} /> Wellness plan
            </Link>
            <Link to="/support" className="btn btn-primary">
              <LifeBuoy size={16} /> Talk to a counselor
            </Link>
          </>
        }
      />

      {moodError && (
        <div className="alert alert-danger" role="alert">
          {moodError}
        </div>
      )}

      <div className="dashboard__stack">
        <DailyMoodCheck
          onMoodSubmit={handleMoodSubmit}
          weeklyStats={moodStats}
          statsLoading={moodLoading}
          statsError={Boolean(moodError)}
          counselorSharingEnabled={counselorSharingEnabled}
          sharingPreferenceLoading={sharingPreferenceLoading}
          sharingPreferenceError={sharingPreferenceError}
        />

        <MoodAnalytics
          moods={moodEntries}
          loading={moodLoading}
          error={moodError}
          action={
            <Link to="/analytics" className="btn btn-secondary btn-sm">
              <BarChart3 size={14} /> Full analytics
            </Link>
          }
        />

        <div className="dashboard__split">
          <RecentActivity moods={moodEntries} loading={moodLoading} error={moodError} />
          <WellnessActivities />
        </div>

        <WellnessResources />
      </div>
    </div>
  );
};

export default DashboardPage;
