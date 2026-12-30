import {
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

const paths = {
  'arrow-right': <path d="M5 12h14M13 6l6 6-6 6" />,
  'arrow-left': <path d="M19 12H5M11 6l-6 6 6 6" />,
  play: <path d="M7 5v14l12-7z" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16.5v.01" />
    </>
  ),
  check: <path d="m5 12 5 5 9-10" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  upload: <path d="M12 16V5M7 9l5-5 5 5M5 20h14" />,
  list: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Só um botão sólido por bloco; o resto é contorno ou link. */
  variant?: 'primary' | 'outline';
  icon?: IconName;
  iconBefore?: IconName;
};

export function Button({ variant = 'primary', icon, iconBefore, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={`btn btn--${variant}`} {...rest}>
      {iconBefore && <Icon name={iconBefore} size={18} />}
      {children}
      {icon && <Icon name={icon} size={18} />}
    </button>
  );
}

export function SectionHeader({ title, kicker, action }: { title: string; kicker?: ReactNode; action?: ReactNode }) {
  return (
    <div className="section-header">
      <h2 className="display-md">{title}</h2>
      {kicker && <span className="section-header__kicker">{kicker}</span>}
      {action && <span className="section-header__action">{action}</span>}
    </div>
  );
}

export function Chip({ tone, children }: { tone: 'verde' | 'amarelo' | 'neutro'; children: ReactNode }) {
  return <span className={`chip chip--${tone}`}>{children}</span>;
}

export function Status({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <span className="status overline">
      <span className={`status__dot${active ? ' status__dot--verde' : ''}`} />
      {children}
    </span>
  );
}

interface FieldProps {
  label: string;
  required?: boolean;
  help?: ReactNode;
  /** Diz o que houve e como corrigir; nunca só a borda vermelha. */
  error?: string;
  short?: boolean;
}

interface ControlProps {
  id: string;
  className: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
}

function Field({
  label,
  required,
  help,
  error,
  short,
  children,
}: FieldProps & { children: (props: ControlProps) => ReactNode }) {
  const id = useId();
  const describedBy = [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={`field${short ? ' field--short' : ''}`}>
      <label className="field__label" htmlFor={id}>
        {label}
        {required && (
          <span className="field__required" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children({
        id,
        className: 'field__control',
        'aria-describedby': describedBy,
        'aria-invalid': error ? true : undefined,
        'aria-required': required ? true : undefined,
      })}
      {error && (
        <p className="field__error" id={`${id}-error`}>
          <Icon name="alert" size={16} />
          {error}
        </p>
      )}
      {help && (
        <p className="field__help" id={`${id}-help`}>
          {help}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  required,
  help,
  error,
  short,
  ...rest
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field {...{ label, required, help, error, short }}>{(control) => <input {...control} {...rest} />}</Field>
  );
}

export function SelectField({
  label,
  required,
  help,
  error,
  short,
  children,
  ...rest
}: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field {...{ label, required, help, error, short }}>
      {(control) => (
        <select {...control} {...rest}>
          {children}
        </select>
      )}
    </Field>
  );
}

export function TextAreaField({
  label,
  required,
  help,
  error,
  short,
  ...rest
}: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field {...{ label, required, help, error, short }}>{(control) => <textarea {...control} {...rest} />}</Field>
  );
}
