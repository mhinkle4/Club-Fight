import type { PropsWithChildren } from "react";

export function Panel({ children, className = "" }: PropsWithChildren<{ className?: string }>) {
  return <div className={`panel ${className}`}>{children}</div>;
}

export function Title({ children }: PropsWithChildren) {
  return <div className="title">{children}</div>;
}

export function Subtitle({ children }: PropsWithChildren) {
  return <div className="subtitle">{children}</div>;
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled,
}: PropsWithChildren<{ onClick?: () => void; variant?: "primary" | "ghost"; disabled?: boolean }>) {
  return (
    <button className={`btn ${variant}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button className="toggle" onClick={() => onChange(!value)} aria-pressed={value}>
      <span className="toggle-label">{label}</span>
      <span className={`toggle-pill ${value ? "on" : ""}`}>
        <span className="toggle-dot" />
      </span>
    </button>
  );
}

