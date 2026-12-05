import { useMemo, useState } from "react";
import { format, startOfWeek, addDays, subWeeks, startOfDay } from "date-fns";
import { MOOD_SCALE, getMood } from "../theme/chartTheme";
import "./MoodHeatmap.css";

const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

/** Calendar grid of the last `weeks` weeks, one cell per day, coloured by average mood. */
const MoodHeatmap = ({ entries = [], weeks = 12 }) => {
  const [hover, setHover] = useState(null);

  const { columns, daysWithData } = useMemo(() => {
    const byDay = new Map();
    entries.forEach((entry) => {
      const key = format(new Date(entry.date), "yyyy-MM-dd");
      const bucket = byDay.get(key) || [];
      bucket.push(entry.mood);
      byDay.set(key, bucket);
    });

    const today = startOfDay(new Date());
    const firstWeek = startOfWeek(subWeeks(today, weeks - 1), { weekStartsOn: 1 });
    let count = 0;
    const cols = Array.from({ length: weeks }, (_, w) => {
      const weekStart = addDays(firstWeek, w * 7);
      return {
        month: weekStart.getDate() <= 7 || w === 0 ? format(weekStart, "MMM") : "",
        days: Array.from({ length: 7 }, (_, d) => {
          const date = addDays(weekStart, d);
          const moods = byDay.get(format(date, "yyyy-MM-dd")) || [];
          if (moods.length) count++;
          return {
            date,
            future: date > today,
            mood: moods.length ? moods.reduce((s, m) => s + m, 0) / moods.length : null,
            count: moods.length,
          };
        }),
      };
    });
    return { columns: cols, daysWithData: count };
  }, [entries, weeks]);

  return (
    <div className="mood-calendar">
      <div
        className="mood-calendar__grid"
        style={{ "--weeks": weeks }}
        role="img"
        aria-label={`Mood calendar for the last ${weeks} weeks: ${daysWithData} ${
          daysWithData === 1 ? "day" : "days"
        } with check-ins.`}
        onMouseLeave={() => setHover(null)}
      >
        <span />
        {columns.map((col, i) => (
          <span key={`m-${i}`} className="mood-calendar__month">
            {col.month}
          </span>
        ))}
        {DAY_LABELS.map((dayLabel, row) => (
          <div key={`row-${row}`} className="mood-calendar__row">
            <span className="mood-calendar__day">{dayLabel}</span>
            {columns.map((col, c) => {
              const day = col.days[row];
              const mood = day.mood != null ? getMood(day.mood) : null;
              return (
                <span
                  key={`c-${c}`}
                  className={`mood-calendar__cell ${day.future ? "is-future" : ""} ${mood ? "has-data" : ""}`}
                  style={mood ? { background: mood.color } : undefined}
                  onMouseEnter={(event) => {
                    if (day.future) return setHover(null);
                    const grid = event.currentTarget.closest(".mood-calendar__grid").getBoundingClientRect();
                    const cell = event.currentTarget.getBoundingClientRect();
                    setHover({
                      day,
                      mood,
                      x: cell.left - grid.left + cell.width / 2,
                      y: cell.top - grid.top,
                    });
                  }}
                />
              );
            })}
          </div>
        ))}

        {hover && (
          <div className="chart-tooltip mood-calendar__tooltip" style={{ left: hover.x, top: hover.y }}>
            <p className="chart-tooltip__title">{format(hover.day.date, "EEE, MMM d")}</p>
            <p className="chart-tooltip__body">
              {hover.mood ? (
                <>
                  <strong>{hover.day.mood.toFixed(1)} / 5</strong> · {hover.mood.label}
                  <br />
                  {hover.day.count} check-in{hover.day.count === 1 ? "" : "s"}
                </>
              ) : (
                "No check-in"
              )}
            </p>
          </div>
        )}
      </div>

      <div className="chart-legend mood-calendar__legend">
        {MOOD_SCALE.map((m) => (
          <span key={m.value} className="chart-legend__item">
            <span className="chart-legend__swatch" style={{ background: m.color }} />
            {m.label}
          </span>
        ))}
        <span className="chart-legend__item">
          <span className="chart-legend__swatch mood-calendar__swatch-empty" />
          No check-in
        </span>
      </div>
    </div>
  );
};

export default MoodHeatmap;
