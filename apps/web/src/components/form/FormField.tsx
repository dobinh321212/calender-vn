import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export interface FormFieldAriaProps {
  readonly id: string;
  readonly "aria-required"?: true;
  readonly "aria-invalid"?: true;
  readonly "aria-describedby"?: string;
}

export interface FormFieldProps {
  readonly id: string;
  readonly htmlFor?: string;
  readonly label: string;
  readonly required?: boolean;
  readonly error?: string | null;
  readonly hint?: string | null;
  readonly className?: string;
  readonly children: ReactNode | ((ariaProps: FormFieldAriaProps) => ReactNode);
}

/**
 * Computes deterministic `aria-*` and `id` bindings for an input inside `FormField`.
 */
export function getFormFieldAriaProps(options: {
  readonly id: string;
  readonly required?: boolean;
  readonly error?: string | null;
  readonly hint?: string | null;
}): FormFieldAriaProps {
  const { id, required = false, error, hint } = options;
  const hasError = typeof error === "string" && error.trim().length > 0;
  const hasHint = typeof hint === "string" && hint.trim().length > 0;

  const describedByIds: string[] = [];
  if (hasHint) {
    describedByIds.push(`${id}-hint`);
  }
  if (hasError) {
    describedByIds.push(`${id}-error`);
  }

  return {
    id,
    ...(required ? { "aria-required": true as const } : {}),
    ...(hasError ? { "aria-invalid": true as const } : {}),
    ...(describedByIds.length > 0 ? { "aria-describedby": describedByIds.join(" ") } : {}),
  };
}

/**
 * Accessible form field wrapper with explicit `<label htmlFor>`, required `*`
 * indicator, optional hint text, and inline `role="alert"` error message.
 */
export function FormField({
  id,
  htmlFor,
  label,
  required = false,
  error,
  hint,
  className,
  children,
}: FormFieldProps) {
  const targetId = htmlFor ?? id;
  const hasError = typeof error === "string" && error.trim().length > 0;
  const hasHint = typeof hint === "string" && hint.trim().length > 0;

  const ariaProps = getFormFieldAriaProps({
    id: targetId,
    required,
    error,
    hint,
  });

  const classes = ["lv-form-field", hasError ? "lv-form-field--error" : "", className ?? ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes}>
      <label htmlFor={targetId} className="lv-form-field__label">
        <span>{label}</span>
        {required ? (
          <>
            <span className="lv-form-field__required" aria-hidden="true">
              *
            </span>
            <span className="lv-sr-only"> (bắt buộc)</span>
          </>
        ) : null}
      </label>

      <div className="lv-form-field__control">
        {typeof children === "function" ? children(ariaProps) : children}
      </div>

      {hasHint ? (
        <p id={`${targetId}-hint`} className="lv-form-field__hint">
          {hint}
        </p>
      ) : null}

      {hasError ? (
        <p id={`${targetId}-error`} className="lv-form-field__error" role="alert">
          <AlertCircle
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className="lv-form-field__error-icon"
          />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
