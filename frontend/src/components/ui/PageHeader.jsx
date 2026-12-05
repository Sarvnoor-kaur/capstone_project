/**
 * Standard page header used across the app so every screen opens the same way:
 * optional eyebrow, title, one-line description, and right-aligned actions.
 */
const PageHeader = ({ eyebrow, title, subtitle, actions, children }) => (
  <header className="page-header">
    <div className="page-header__text">
      {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="page-subtitle">{subtitle}</p>}
      {children}
    </div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
);

export default PageHeader;
