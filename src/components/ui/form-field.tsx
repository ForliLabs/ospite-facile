"use client";

import { cn } from "@/lib/utils";
import { type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes, type ReactNode } from "react";

interface BaseFieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
}

type InputFieldProps = BaseFieldProps & {
  type?: "text" | "email" | "password" | "number" | "date" | "tel" | "url";
} & Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">;

type TextareaFieldProps = BaseFieldProps & {
  type: "textarea";
  rows?: number;
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">;

type SelectFieldProps = BaseFieldProps & {
  type: "select";
  options: { value: string; label: string }[];
  children?: ReactNode;
} & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className">;

export type FormFieldProps = InputFieldProps | TextareaFieldProps | SelectFieldProps;

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-400";

export function FormField(props: FormFieldProps) {
  const { label, error, hint, required, className } = props;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>

      {props.type === "textarea" ? (
        <textarea
          rows={props.rows ?? 3}
          className={cn(inputClass, error && "border-rose-300 focus:border-rose-400 focus:ring-rose-100")}
          {...filterProps(props, ["label", "error", "hint", "required", "className", "type", "rows"])}
        />
      ) : props.type === "select" ? (
        <select
          className={cn(inputClass, error && "border-rose-300 focus:border-rose-400 focus:ring-rose-100")}
          {...filterProps(props, ["label", "error", "hint", "required", "className", "type", "options", "children"])}
        >
          {props.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={props.type ?? "text"}
          className={cn(inputClass, error && "border-rose-300 focus:border-rose-400 focus:ring-rose-100")}
          {...filterProps(props, ["label", "error", "hint", "required", "className", "type"])}
        />
      )}

      {error && <p className="text-xs text-rose-600">{error}</p>}
      {hint && !error && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

function filterProps(obj: FormFieldProps, exclude: string[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (!exclude.includes(k)) result[k] = v;
  }
  return result;
}
