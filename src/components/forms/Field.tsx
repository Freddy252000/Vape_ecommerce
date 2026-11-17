import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/format';

interface Wrap { label: string; error?: string; hint?: ReactNode; className?: string; id: string }

function FieldWrap({ label, error, hint, className, id, children }: Wrap & { children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error ? <p id={`${id}-err`} role="alert" className="mt-1.5 text-sm text-red-300">{error}</p> : hint ? <p className="mt-1.5 text-sm text-fg-3">{hint}</p> : null}
    </div>
  );
}

type InputProps = Omit<Wrap, 'id'> & InputHTMLAttributes<HTMLInputElement> & { id?: string; name: string };
export const TextField = forwardRef<HTMLInputElement, InputProps>(({ label, error, hint, className, id, ...rest }, ref) => {
  const fid = id ?? `f-${rest.name}`;
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className} id={fid}>
      <input ref={ref} id={fid} aria-invalid={!!error} aria-describedby={error ? `${fid}-err` : undefined} className={cn('input', error && 'input-error')} {...rest} />
    </FieldWrap>
  );
});
TextField.displayName = 'TextField';

type SelectProps = Omit<Wrap, 'id'> & SelectHTMLAttributes<HTMLSelectElement> & { id?: string; name: string; options: readonly string[] | { value: string; label: string }[] };
export const SelectField = forwardRef<HTMLSelectElement, SelectProps>(({ label, error, hint, className, id, options, ...rest }, ref) => {
  const fid = id ?? `f-${rest.name}`;
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className} id={fid}>
      <select ref={ref} id={fid} aria-invalid={!!error} className={cn('input appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2716%27 height=%2716%27 fill=%27none%27 stroke=%27%23c6c0f2%27 stroke-width=%272%27%3E%3Cpath d=%27M4 6l4 4 4-4%27/%3E%3C/svg%3E")] bg-[right_12px_center] bg-no-repeat pr-10', error && 'input-error')} {...rest}>
        {options.map((o) => typeof o === 'string' ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </FieldWrap>
  );
});
SelectField.displayName = 'SelectField';

type AreaProps = Omit<Wrap, 'id'> & TextareaHTMLAttributes<HTMLTextAreaElement> & { id?: string; name: string };
export const TextAreaField = forwardRef<HTMLTextAreaElement, AreaProps>(({ label, error, hint, className, id, ...rest }, ref) => {
  const fid = id ?? `f-${rest.name}`;
  return (
    <FieldWrap label={label} error={error} hint={hint} className={className} id={fid}>
      <textarea ref={ref} id={fid} aria-invalid={!!error} className={cn('input h-auto min-h-[120px] py-3', error && 'input-error')} {...rest} />
    </FieldWrap>
  );
});
TextAreaField.displayName = 'TextAreaField';

type CheckProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; error?: string; name: string };
export const CheckboxField = forwardRef<HTMLInputElement, CheckProps>(({ label, error, className, id, ...rest }, ref) => (
  <div className={className}>
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-fg-2">
      <input ref={ref} id={id ?? `f-${rest.name}`} aria-invalid={!!error} type="checkbox" className="mt-0.5 h-[18px] w-[18px] shrink-0 rounded accent-lime" {...rest} />
      <span>{label}</span>
    </label>
    {error && <p role="alert" className="mt-1.5 text-sm text-red-300">{error}</p>}
  </div>
));
CheckboxField.displayName = 'CheckboxField';
