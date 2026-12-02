"use client";

import React from "react";
import Link from "next/link";

interface PrimaryButtonProps {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({ href, onClick, children, className }) => {
  const baseClass =
    "inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-primary to-primaryLight hover:from-primaryLight hover:to-primary transition-colors shadow-md";
  const combined = className ? `${baseClass} ${className}` : baseClass;
  if (href) {
    return (
      <Link href={href} className={combined}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={combined}>
      {children}
    </button>
  );
};
