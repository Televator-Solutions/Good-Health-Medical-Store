import React from "react";
import { safeImageSrc } from "@/lib/validation";

interface BrandLogoProps {
  storeName: string;
  logoPath?: string | null;
  dark?: boolean;
  size?: "sm" | "md" | "lg";
  subtitle?: string | null;
}

export function BrandLogo({
  storeName,
  logoPath,
  dark = false,
  size = "md",
  subtitle,
}: BrandLogoProps) {
  const safeLogo = safeImageSrc(logoPath);
  const boxClass =
    size === "sm" ? "h-9 w-9" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const titleClass =
    size === "sm"
      ? "text-base font-bold leading-tight"
      : size === "lg"
      ? "text-xl font-bold leading-tight"
      : "text-[17px] font-bold leading-tight";

  return (
    <span className="inline-flex items-center gap-3">
      {safeLogo ? (
        <img
          src={safeLogo}
          alt={`${storeName} logo`}
          className={`${boxClass} shrink-0 rounded-xl object-contain bg-white p-1 border border-slate-200`}
        />
      ) : (
        <span
          className={`${boxClass} relative shrink-0 inline-flex items-center justify-center rounded-xl bg-[#087F5B] shadow-sm ring-1 ring-[#D4A94D]/45`}
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 36 36"
            className="h-6 w-6"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="14.5" y="6" width="7" height="24" rx="2" fill="#FFFFFF" />
            <rect x="6" y="14.5" width="24" height="7" rx="2" fill="#FFFFFF" />
            <circle cx="18" cy="18" r="2.2" fill="#D4A94D" />
          </svg>
        </span>
      )}
      <span className="flex flex-col text-left">
        <span
          className={`${titleClass} tracking-tight ${
            dark ? "text-white" : "text-[#0B2545]"
          }`}
        >
          {storeName}
        </span>
        {subtitle ? (
          <span
            className={`text-[11px] font-medium tracking-wide uppercase ${
              dark ? "text-[#C4E5D5]" : "text-[#087F5B]"
            }`}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  );
}
