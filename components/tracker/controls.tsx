import { useId, useRef, type ComponentProps, type ReactNode } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { ChevronDown, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { CLAIM_RATE_HELP, parseClaimRate } from "@/lib/mileage/claim-rate"

// Let Radix return focus to the menu button before another dialog takes focus.
export function useMenuAction() {
  const pending = useRef<(() => void) | null>(null)
  const afterClose = (action: () => void) => () => {
    pending.current = action
  }
  const onCloseAutoFocus = () => {
    const action = pending.current
    pending.current = null
    if (action) queueMicrotask(action)
  }
  return { afterClose, onCloseAutoFocus }
}

export function useDialogFocus() {
  const previousFocus = useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus() {
      if (document.activeElement instanceof HTMLElement) previousFocus.current = document.activeElement
    },
    onCloseAutoFocus(event: Event) {
      event.preventDefault()
      previousFocus.current?.focus({ preventScroll: true })
    },
  }
}

export function Button({
  children,
  variant = "primary",
  type = "button",
  className,
  ...props
}: ComponentProps<"button"> & {
  variant?: "primary" | "secondary" | "danger" | "ghost"
}) {
  const styles = {
    primary: "action-primary",
    secondary: "action-secondary",
    danger: "action-danger",
    ghost: "action-ghost",
  }
  return (
    <button type={type} className={cn("action", styles[variant], className)} {...props}>
      {children}
    </button>
  )
}

export function Input({ label, type = "text", className, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className={cn("field", className)}>
      {label}
      <input
        className="control"
        type={type}
        step={type === "number" ? "any" : undefined}
        inputMode={type === "number" ? "decimal" : undefined}
        {...props}
      />
    </label>
  )
}

export function ClaimRateInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const helpId = useId()
  const invalid = parseClaimRate(value) === null
  return (
    <div className="min-w-0">
      <Input
        label="Claim rate (£/mi)"
        inputMode="decimal"
        required
        placeholder="0.21"
        aria-invalid={invalid}
        aria-describedby={invalid ? helpId : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && (
        <p id={helpId} role="alert" className="mt-1 text-xs text-red-700">
          {CLAIM_RATE_HELP}
        </p>
      )}
    </div>
  )
}

export function Select({
  label,
  options,
  placeholder = "Select…",
  className,
  ...props
}: ComponentProps<"select"> & {
  label: string
  options: ReadonlyArray<{ value: string; label: string }>
  placeholder?: string | null
}) {
  const id = useId()
  return (
    <div className={cn("field", className)}>
      <label htmlFor={id}>{label}</label>
      <span className="relative">
        <select id={id} className="control truncate pr-9" {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-subtle"
        />
      </span>
    </div>
  )
}

export function SearchBox({
  value,
  onChange,
  label,
  placeholder,
  className,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  className?: string
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className={cn("relative min-w-0", className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-[17px] -translate-y-1/2 text-subtle"
      />
      <input
        ref={input}
        className="control px-9 [&::-webkit-search-cancel-button]:appearance-none"
        type="search"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder || label}
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          className="icon-btn absolute top-1/2 right-0 w-10 -translate-y-1/2"
          onClick={() => {
            onChange("")
            input.current?.focus()
          }}
        >
          <X aria-hidden />
        </button>
      )}
    </div>
  )
}

export function Modal({
  title,
  description,
  onClose,
  children,
  footer,
  wide = false,
  busy = false,
  protectEdits = false,
}: {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  busy?: boolean
  protectEdits?: boolean
}) {
  const content = useRef<HTMLDivElement>(null)
  const focus = useDialogFocus()
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[#0a251f]/45 backdrop-blur-[2px] animate-in fade-in-0 duration-150" />
        <Dialog.Content
          ref={content}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            focus.onOpenAutoFocus()
            content.current?.focus()
          }}
          onCloseAutoFocus={focus.onCloseAutoFocus}
          onInteractOutside={(event) => {
            if (protectEdits) event.preventDefault()
          }}
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-env(safe-area-inset-top)-1rem)] w-full flex-col overflow-hidden rounded-t-3xl bg-white text-ink shadow-xl outline-none animate-in fade-in-0 slide-in-from-bottom-3 duration-200 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] sm:-translate-1/2 sm:rounded-[20px]",
            wide ? "sm:max-w-[46rem]" : "sm:max-w-[31rem]",
          )}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4 sm:px-6">
            <div>
              <Dialog.Title className="text-xl font-bold tracking-tight">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="mt-1 text-sm text-subtle">{description}</Dialog.Description>
              )}
            </div>
            <Dialog.Close disabled={busy} className="icon-btn -my-2 -mr-2" aria-label="Close">
              <X />
            </Dialog.Close>
          </div>
          <div
            className={cn(
              "min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6",
              !footer && "pb-[max(1.25rem,env(safe-area-inset-bottom))]",
            )}
          >
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-white px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
