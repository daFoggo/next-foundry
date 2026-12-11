import { useId, useState } from "react"

import { buttonVariants } from "@workspace/ui/components/button"

import { inputClass } from "../classes"

type FieldProps = Omit<React.ComponentProps<"input">, "onChange" | "error"> & {
  label: React.ReactNode
  error?: React.ReactNode
  onValueChange?: (value: string) => void
}

/** A labelled text input with its error line. */
export function Field({
  label,
  error,
  onValueChange,
  id,
  className,
  ...props
}: FieldProps) {
  const auto = useId()
  const inputId = id ?? auto
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : props["aria-invalid"]}
        className={className ?? inputClass}
        onChange={(e) => onValueChange?.(e.target.value)}
        {...props}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}

/** Field with a show/hide toggle. */
export function PasswordField({
  showLabel,
  hideLabel,
  ...props
}: FieldProps & { showLabel: string; hideLabel: string }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="relative">
      <Field
        {...props}
        type={shown ? "text" : "password"}
        className={`${inputClass} pr-10`}
      />
      <button
        type="button"
        aria-label={shown ? hideLabel : showLabel}
        onClick={() => setShown(!shown)}
        className={`${buttonVariants({ variant: "ghost", size: "icon-sm" })} absolute top-[1.875rem] right-1`}
      >
        <span className={shown ? "kc-eye-off" : "kc-eye"} />
      </button>
    </div>
  )
}
