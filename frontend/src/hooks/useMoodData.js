import { useCallback, useEffect, useState } from "react";
import axios from "../api/axiosClient";

/**
 * Loads the student's mood entries and the server-side summary together.
 * The entry list endpoint returns only the most recent entries, so totals and
 * streaks come from /mood/stats, which counts every entry.
 */
const useMoodData = (enabled = true) => {
  const [entries, setEntries] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reload = useCallback(
    () =>
      Promise.allSettled([axios.get("/mood"), axios.get("/mood/stats")]).then(([entriesRes, statsRes]) => {
        if (entriesRes.status === "fulfilled" && Array.isArray(entriesRes.value.data)) {
          setEntries(entriesRes.value.data);
          setError(false);
        } else {
          console.error("Failed to fetch mood entries", entriesRes.reason);
          setError(true);
        }
        setSummary(statsRes.status === "fulfilled" ? statsRes.value.data : null);
        setLoading(false);
      }),
    []
  );

  useEffect(() => {
    if (enabled) reload();
  }, [enabled, reload]);

  return { entries, summary, loading, error, reload };
};

export default useMoodData;
