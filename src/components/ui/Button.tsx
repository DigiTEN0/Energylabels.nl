import type { ButtonHTMLAttributes } from "react";
import clsx from "clsx";

export function Button({ className, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const isWhite = typeof className === "string" && className.includes("bg-white");
  return (
    <button
      {...props}
      className={clsx(
        "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200",
        isWhite
          ? "bg-white text-slate-900 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm hover:shadow-md"
          : "bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900 shadow-sm hover:shadow-md",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
    />
  );
}
