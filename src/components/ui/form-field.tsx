"use client";

import { cn } from "@/lib/utils";
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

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
  "w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 transition-colors placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-50 disabled:text-slate-400";

export function FormField(props: FormFieldProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  const hintId = props.hint ? `${id}-hint` : undefined;
  const errorId = props.error ? `${id}-error` : undefined;
  const describedBy = [errorId, !props.error ? hintId : undefined].filter(Boolean).join(" ") || undefined;
  const { label, error, hint, required, className } = props;

  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>

      {props.type === "textarea" ? (
        <textarea
          id={id}
          rows={props.rows ?? 3}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(inputClass, error && "border-rose-300 focus:border-rose-400 focus:ring-rose-100")}
          {...filterProps(props, ["label", "error", "hint", "required", "className", "type", "rows"])}
        />
      ) : props.type === "select" ? (
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(inputClass, error && "border-rose-300 focus:border-rose-400 focus:ring-rose-100")}
          {...filterProps(props, ["label", "error", "hint", "required", "className", "type", "options", "children"])}
        >
          {props.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          {props.children}
        </select>
      ) : (
        <input
          id={id}
          type={props.type ?? "text"}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(inputClass, error && "border-rose-300 focus:border-rose-400 focus:ring-rose-100")}
          {...filterProps(props, ["label", "error", "hint", "required", "className", "type"])}
        />
      )}

      {error ? <p id={errorId} role="alert" className="text-xs text-rose-600">{error}</p> : null}
      {hint && !error ? <p id={hintId} className="text-xs text-slate-400">{hint}</p> : null}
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
