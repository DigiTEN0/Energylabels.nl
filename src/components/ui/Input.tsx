import type { InputHTMLAttributes } from "react";
import clsx from "clsx";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        "w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-sm",
        "focus:outline-none focus:ring-2 focus:ring-black/25",
        className
      )}
    />
  );
}
