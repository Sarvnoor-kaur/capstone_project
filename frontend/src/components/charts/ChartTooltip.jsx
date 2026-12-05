/**
 * Shared Recharts tooltip.
 *  - `titleKey`: field of the hovered datum used as the heading (defaults to the axis label)
 *  - `render(datum)`: returns the body line(s)
 */
const ChartTooltip = ({ active, payload, label, titleKey, render }) => {
  if (!active || !payload || !payload.length) return null;
  const datum = payload[0].payload;
  if (!datum) return null;
  const title = titleKey ? datum[titleKey] : label;

  return (
    <div className="chart-tooltip" role="status">
      {title != null && <p className="chart-tooltip__title">{title}</p>}
      <p className="chart-tooltip__body">{render ? render(datum, payload) : payload[0].value}</p>
    </div>
  );
};

export default ChartTooltip;
