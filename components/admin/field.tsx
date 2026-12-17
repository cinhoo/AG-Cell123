import type { ReactNode } from "react";
export function Field({
  name,
  label,
  hint,
  error,
  children,
  wide = false,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`form-field${wide ? " field-wide" : ""}`}>
      <label htmlFor={name}>{label}</label>
      {children}
      {hint && <small id={`${name}-hint`}>{hint}</small>}
      {error && (
        <small className="field-error" id={`${name}-error`} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
