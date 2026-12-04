import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";

/**
 * Short-lived confirmation message in the corner of the screen.
 * Returns the node to render and a `show(text, tone)` function.
 */
export const useToast = (duration = 4000) => {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), duration);
    return () => clearTimeout(timer);
  }, [toast, duration]);

  const show = useCallback((text, tone = "success") => setToast({ text, tone, id: Date.now() }), []);

  const isError = toast?.tone === "error";
  const node = toast && (
    <div key={toast.id} className={`toast${isError ? " toast--error" : ""}`} role={isError ? "alert" : "status"}>
      {isError ? <AlertCircle size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
      {toast.text}
    </div>
  );

  return [node, show];
};
