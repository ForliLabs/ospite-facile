"use client";

import { useMemo } from "react";

interface PasswordStrengthMeterProps {
  password: string;
}

type StrengthLevel = "empty" | "weak" | "fair" | "good" | "strong";

interface StrengthResult {
  level: StrengthLevel;
  label: string;
  score: number; // 0-4
}

function evaluateStrength(password: string): StrengthResult {
  if (!password) return { level: "empty", label: "", score: 0 };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  // Cap at 4
  score = Math.min(score, 4);

  const levels: Record<number, { level: StrengthLevel; label: string }> = {
    0: { level: "weak", label: "Molto debole" },
    1: { level: "weak", label: "Debole" },
    2: { level: "fair", label: "Discreta" },
    3: { level: "good", label: "Buona" },
    4: { level: "strong", label: "Ottima" },
  };

  return { ...levels[score], score };
}

const colorMap: Record<StrengthLevel, string> = {
  empty: "bg-slate-200",
  weak: "bg-rose-500",
  fair: "bg-amber-500",
  good: "bg-emerald-400",
  strong: "bg-emerald-600",
};

const textColorMap: Record<StrengthLevel, string> = {
  empty: "text-slate-400",
  weak: "text-rose-600",
  fair: "text-amber-600",
  good: "text-emerald-600",
  strong: "text-emerald-700",
};

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const strength = useMemo(() => evaluateStrength(password), [password]);

  if (strength.level === "empty") return null;

  return (
    <div className="space-y-1" aria-live="polite" aria-atomic="true">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((segment) => (
          <div
            key={segment}
            className={`h-1 flex-1 rounded-full transition-colors duration-200 ${
              segment <= strength.score ? colorMap[strength.level] : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <p className={`text-xs ${textColorMap[strength.level]}`}>{strength.label}</p>
    </div>
  );
}
