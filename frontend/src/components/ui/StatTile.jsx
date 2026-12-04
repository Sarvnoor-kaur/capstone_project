/**
 * A single headline number with a label and optional context line.
 * `icon` is a lucide-react component.
 */
const StatTile = ({ label, value, meta, icon: Icon }) => (
  <div className="stat-tile">
    <div className="stat-tile__head">
      <span>{label}</span>
      {Icon && (
        <span className="stat-tile__icon" aria-hidden="true">
          <Icon size={16} />
        </span>
      )}
    </div>
    <div className="stat-tile__value">{value}</div>
    {meta && <div className="stat-tile__meta">{meta}</div>}
  </div>
);

export default StatTile;
