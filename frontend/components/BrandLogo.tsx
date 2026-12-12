"use client";

import React from "react";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = "md" }) => {
  const dimensions =
    size === "sm"
      ? "w-7 h-7 rounded-lg"
      : size === "lg"
      ? "w-11 h-11 rounded-xl"
      : "w-9 h-9 rounded-lg";

  const svgSize = size === "sm" ? 16 : size === "lg" ? 24 : 20;

  return (
    <div
      className={`${dimensions} bg-[#113C2D] dark:bg-[#195440] flex items-center justify-center shrink-0 shadow-sm`}
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Document outline / page body */}
        <path
          d="M6 3.5C6 2.94772 6.44772 2.5 7 2.5H14.1716C14.4368 2.5 14.6911 2.60536 14.8787 2.79289L18.2071 6.12132C18.3946 6.30886 18.5 6.56321 18.5 6.82843V20.5C18.5 21.0523 18.0523 21.5 17.5 21.5H7C6.44772 21.5 6 21.0523 6 20.5V3.5Z"
          fill="#FFFFFF"
        />
        {/* Folded corner */}
        <path d="M14 2.5V6.5C14 6.77614 14.2239 7 14.5 7H18.5" fill="#DCE4DF" />
        {/* Warm yellow highlight lines matching screenshot */}
        <rect x="8.5" y="10.5" width="7" height="2" rx="1" fill="#F6DF6C" />
        <rect x="8.5" y="14.5" width="7" height="2" rx="1" fill="#F6DF6C" />
        <rect x="8.5" y="18.2" width="4.5" height="1.5" rx="0.75" fill="#113C2D" opacity="0.35" />
      </svg>
    </div>
  );
};
