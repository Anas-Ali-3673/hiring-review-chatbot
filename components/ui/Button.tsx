import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

const VARIANT = {
  primary: "bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 active:bg-indigo-700",
  secondary: "border border-slate-300 bg-white text-slate-800 shadow-sm hover:bg-slate-50 active:bg-slate-100",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-500 active:bg-rose-700",
} as const;
const SIZE = {
  sm: "h-8 gap-1.5 px-2.5 text-[13px]",
  md: "h-9 gap-2 px-3.5 text-sm",
} as const;

type Variant = keyof typeof VARIANT;
type Size = keyof typeof SIZE;

export const buttonClass = (variant: Variant = "secondary", size: Size = "md") =>
  `inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]}`;

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
}

export function Button({ variant = "secondary", size = "md", icon, className = "", children, type = "button", ...rest }: Props) {
  return (
    <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** A square button that shows only an icon. The label is read by screen readers and shown as a tooltip. */
export function IconButton({ icon, label, className = "", ...rest }: Omit<Props, "children" | "variant" | "size"> & { icon: IconName; label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-40 ${className}`} {...rest}>
      <Icon name={icon} />
    </button>
  );
}
