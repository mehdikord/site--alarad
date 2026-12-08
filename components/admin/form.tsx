'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUi } from '@/lib/store';
import type { ActionState } from '@/lib/admin/action';
import { adminBtn, adminInput, type BtnSize, type BtnVariant } from '@/components/admin/styles';
import { Modal, useModal, type ModalProps } from '@/components/admin/modal';
import { useConfirm, type ConfirmOptions } from '@/components/admin/confirm';

export { adminBtn, adminInput };

/* ───────────────────────── action form ───────────────────────── */

export type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

const FormErrors = React.createContext<Record<string, string> | undefined>(undefined);
export const useFieldError = (name?: string) => {
  const errors = React.useContext(FormErrors);
  return name ? errors?.[name] : undefined;
};

/**
 * <form> bound to a server action: toast with the result, refresh on success,
 * follow `redirect`, close the surrounding modal, optional styled confirm.
 */
export function ActionForm({
  action,
  children,
  className,
  onSuccess,
  resetOnSuccess,
  confirm,
  id,
  keepOpen,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  onSuccess?: (state: NonNullable<ActionState>) => void;
  resetOnSuccess?: boolean;
  confirm?: string | ConfirmOptions;
  id?: string;
  /** don't close the surrounding modal on success */
  keepOpen?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const notify = useUi((s) => s.notify);
  const router = useRouter();
  const modal = useModal();
  const ask = useConfirm();
  const ref = React.useRef<HTMLFormElement>(null);
  const confirmed = React.useRef(false);

  React.useEffect(() => {
    if (!state) return;
    notify(state.message, state.ok ? 'success' : 'error');
    if (state.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
      if (!keepOpen) modal?.close();
      if (state.redirect) router.push(state.redirect);
      else router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <FormErrors.Provider value={state?.ok ? undefined : state?.errors}>
      <form
        ref={ref}
        id={id}
        action={formAction}
        className={className}
        aria-busy={pending}
        onSubmit={(e) => {
          if (!confirm || confirmed.current) {
            confirmed.current = false;
            return;
          }
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
          void ask(confirm).then((yes) => {
            if (!yes) return;
            confirmed.current = true;
            ref.current?.requestSubmit((submitter as HTMLButtonElement | null) ?? undefined);
          });
        }}
      >
        {children}
      </form>
    </FormErrors.Provider>
  );
}

/* ───────────────────────── modal form ───────────────────────── */

/**
 * Modal whose body is a server-action form (create / edit dialogs of small
 * entities). Closes itself on success; footer holds cancel + submit.
 */
export function ModalForm({
  action,
  submitLabel = 'ذخیره',
  children,
  footerStart,
  formClassName,
  ...modal
}: Omit<ModalProps, 'children' | 'footer'> & {
  action: Action;
  submitLabel?: string;
  children: React.ReactNode;
  footerStart?: React.ReactNode;
  formClassName?: string;
}) {
  return (
    <Modal {...modal} bare>
      <ActionForm action={action} className="flex min-h-full flex-col">
        <div className={cn('flex-1 px-5 py-5 sm:px-6', formClassName)}>{children}</div>
        <div data-tour="modal-footer" className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t border-line-soft bg-white/95 px-5 py-3.5 backdrop-blur sm:px-6">
          <div className="me-auto flex items-center gap-2">{footerStart}</div>
          <button type="button" onClick={modal.onClose} className={adminBtn('ghost')}>
            انصراف
          </button>
          <SubmitButton>{submitLabel}</SubmitButton>
        </div>
      </ActionForm>
    </Modal>
  );
}

/** button that opens a ModalForm (keeps its own open state) */
export function ModalFormButton({
  label,
  icon,
  variant = 'primary',
  size = 'md',
  className,
  title,
  modalSize,
  tour,
  ...rest
}: Omit<React.ComponentProps<typeof ModalForm>, 'open' | 'onClose' | 'size'> & {
  /** `data-tour` anchor on the trigger button (a tour can `reveal` the form through it) */
  tour?: string;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  variant?: BtnVariant;
  /** size of the trigger button */
  size?: BtnSize;
  /** size of the dialog */
  modalSize?: ModalProps['size'];
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button type="button" data-tour={tour} onClick={() => setOpen(true)} className={cn(adminBtn(variant, size), className)} title={typeof title === 'string' && !label ? title : undefined}>
        {icon}
        {label}
      </button>
      <ModalForm {...rest} size={modalSize} title={title} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/* ───────────────────────── buttons ───────────────────────── */

export function SubmitButton({
  children,
  variant = 'primary',
  size = 'md',
  className,
  name,
  value,
  formAction,
}: {
  children: React.ReactNode;
  variant?: BtnVariant;
  size?: BtnSize;
  className?: string;
  name?: string;
  value?: string;
  formAction?: (fd: FormData) => void;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} formAction={formAction} disabled={pending} className={cn(adminBtn(variant, size), className)}>
      {pending && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/* ───────────────────────── fields ───────────────────────── */

export function FieldShell({
  label,
  hint,
  error,
  children,
  className,
  required,
  htmlFor,
  aside,
  tour,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
  required?: boolean;
  htmlFor?: string;
  aside?: React.ReactNode;
  /** `data-tour` anchor for the guided tour (wraps label + control + hint) */
  tour?: string;
}) {
  return (
    <div data-tour={tour} className={cn('block', className)}>
      {(label || aside) && (
        <div className="mb-1.5 flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={htmlFor} className="text-[0.75rem] font-medium text-ink-700">
              {label}
              {required && <span className="ms-0.5 text-blush-500">*</span>}
            </label>
          )}
          {aside && <span className="text-[0.6875rem] text-ink-300">{aside}</span>}
        </div>
      )}
      {children}
      {error ? (
        <p role="alert" className="mt-1.5 text-[0.6875rem] text-blush-500">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[0.6875rem] leading-5 text-ink-300">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  hint,
  className,
  ltr,
  aside,
  tour,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: React.ReactNode; ltr?: boolean; aside?: React.ReactNode; tour?: string }) {
  const error = useFieldError(props.name);
  const id = React.useId();
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} required={props.required} htmlFor={props.id ?? id} aside={aside} tour={tour}>
      <input
        id={props.id ?? id}
        {...props}
        aria-invalid={!!error || undefined}
        dir={ltr ? 'ltr' : props.dir}
        className={cn(adminInput, ltr && 'text-left')}
      />
    </FieldShell>
  );
}

export function TextArea({
  label,
  hint,
  className,
  aside,
  tour,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string; hint?: React.ReactNode; aside?: React.ReactNode; tour?: string }) {
  const error = useFieldError(props.name);
  const id = React.useId();
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} required={props.required} htmlFor={props.id ?? id} aside={aside} tour={tour}>
      <textarea id={props.id ?? id} {...props} aria-invalid={!!error || undefined} className={cn(adminInput, 'h-auto min-h-24 py-2.5 leading-7')} />
    </FieldShell>
  );
}

export function SelectField({
  label,
  hint,
  className,
  options,
  placeholder,
  tour,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  hint?: React.ReactNode;
  placeholder?: string;
  options: { value: string | number; label: string; disabled?: boolean }[];
  tour?: string;
}) {
  const error = useFieldError(props.name);
  const id = React.useId();
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} required={props.required} htmlFor={props.id ?? id} tour={tour}>
      <select id={props.id ?? id} {...props} aria-invalid={!!error || undefined} className={cn(adminInput, 'pe-8')}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/** checkbox styled as a switch; submits "on" when checked */
export function Toggle({
  name,
  label,
  defaultChecked,
  checked,
  onChange,
  hint,
  className,
  tour,
}: {
  name?: string;
  label: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (v: boolean) => void;
  hint?: string;
  className?: string;
  tour?: string;
}) {
  return (
    <label data-tour={tour} className={cn('flex cursor-pointer items-start gap-3', className)}>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          name={name}
          defaultChecked={defaultChecked}
          checked={checked}
          onChange={(e) => onChange?.(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-[22px] w-10 rounded-full bg-cream-300 transition-colors duration-200 peer-checked:bg-sage-500 peer-focus-visible:ring-2 peer-focus-visible:ring-sage-400 peer-focus-visible:ring-offset-2" />
        <span className="absolute start-[3px] top-[3px] size-4 rounded-full bg-white shadow-[0_1px_3px_rgba(48,44,41,.3)] transition-transform duration-200 ease-silk peer-checked:-translate-x-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block text-[0.8125rem] text-ink-800">{label}</span>
        {hint && <span className="block text-[0.6875rem] leading-5 text-ink-400">{hint}</span>}
      </span>
    </label>
  );
}

/** inline button that submits a server action after a styled confirm */
export function ConfirmAction({
  action,
  fields,
  label,
  confirm = 'آیا مطمئن هستید؟',
  variant = 'danger',
  size = 'sm',
  className,
  children,
  title,
}: {
  action: Action;
  fields: Record<string, string | number>;
  label?: string;
  confirm?: string | ConfirmOptions | false;
  variant?: BtnVariant;
  size?: BtnSize;
  className?: string;
  children?: React.ReactNode;
  title?: string;
}) {
  return (
    <ActionForm action={action} confirm={confirm || undefined} className="inline" keepOpen>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton variant={variant} size={size} className={className}>
        {children ?? label}
        {title && <span className="sr-only">{title}</span>}
      </SubmitButton>
    </ActionForm>
  );
}

/** small titled group inside long forms */
export function FormSection({
  title,
  description,
  children,
  className,
  tour,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  tour?: string;
}) {
  return (
    <fieldset data-tour={tour} className={cn('space-y-3', className)}>
      <legend className="mb-1 w-full">
        <span className="block text-[0.75rem] font-semibold text-ink-900">{title}</span>
        {description && <span className="mt-0.5 block text-[0.6875rem] leading-5 text-ink-400">{description}</span>}
      </legend>
      {children}
    </fieldset>
  );
}
