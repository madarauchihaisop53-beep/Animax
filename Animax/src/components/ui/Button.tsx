import Link from "next/link";
import { ReactNode } from "react";

type Variant = "gradient" | "glass" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const styles: Record<Variant, string> = {
  gradient: "btn-gradient",
  glass: "btn-glass",
  ghost: "btn-ghost",
  danger: "btn-danger",
};

const sizes: Record<Size, string> = {
  sm: "px-4 py-2 text-xs",
  md: "px-6 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

export function Button({
  children,
  variant = "gradient",
  size = "md",
  className = "",
  type = "button",
  disabled,
  onClick,
  href,
  target,
  rel,
  ariaLabel,
  title,
}: {
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
  href?: string;
  target?: string;
  rel?: string;
  ariaLabel?: string;
  title?: string;
}) {
  const cls = `app-button ${styles[variant]} ${sizes[size]} ${disabled ? "pointer-events-none opacity-55" : ""} ${className}`;

  if (href && !disabled) {
    return (
      <Link href={href} target={target} rel={rel} className={cls} aria-label={ariaLabel} title={title}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={cls}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      title={title}
    >
      {children}
    </button>
  );
}

export function LinkButton({
  children,
  href,
  variant = "gradient",
  size = "md",
  className = "",
  ariaLabel,
  title,
}: {
  children: ReactNode;
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  ariaLabel?: string;
  title?: string;
}) {
  return (
    <Link
      href={href}
      className={`app-button ${styles[variant]} ${sizes[size]} ${className}`}
      aria-label={ariaLabel}
      title={title}
    >
      {children}
    </Link>
  );
}
