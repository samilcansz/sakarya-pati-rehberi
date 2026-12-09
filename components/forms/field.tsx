"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

export const inputClass =
  "min-h-12 w-full rounded-full border-2 bg-cream px-4 text-ink placeholder:text-ink-muted aria-[invalid=true]:border-danger";

type FieldProps = {
  label: string;
  name: string;
  error?: string;
  hint?: ReactNode;
  children?: (props: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "children">;

/** Etiketli metin alanı; hata ve yardım metni ekran okuyucuya bağlanır. */
export function Field({ label, name, error, hint, children, className, ...input }: FieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      <label htmlFor={id} className="font-bold text-forest">
        {label}
      </label>
      {children ? (
        children({ id, describedBy, invalid: !!error })
      ) : (
        <input
          id={id}
          name={name}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`${inputClass} border-mint`}
          {...input}
        />
      )}
      {hint && (
        <p id={hintId} className="px-2 text-sm text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="px-2 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

/** Şifre alanı: göster/gizle düğmeli. */
export function PasswordField(props: Omit<FieldProps, "type" | "children">) {
  const [visible, setVisible] = useState(false);
  const { name, error, label, hint, ...input } = props;
  return (
    <Field label={label} name={name} error={error} hint={hint}>
      {({ id, describedBy, invalid }) => (
        <div className="relative">
          <input
            id={id}
            name={name}
            type={visible ? "text" : "password"}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={`${inputClass} border-mint pr-14`}
            {...input}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:text-forest"
          >
            {visible ? <EyeOff className="size-5" strokeWidth={2} aria-hidden="true" /> : <Eye className="size-5" strokeWidth={2} aria-hidden="true" />}
            <span className="sr-only">{visible ? "Şifreyi gizle" : "Şifreyi göster"}</span>
          </button>
        </div>
      )}
    </Field>
  );
}
