import {
  forwardRef,
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type InputHTMLAttributes,
} from 'react';
import { cn } from '@/utils/cn';

export interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  invalid?: boolean;
}

const normalizeDate = (value: string) => {
  const isoMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!isoMatch) return '';

  const [, yearString, monthString, dayString] = isoMatch;
  const year = Number(yearString);
  const month = Number(monthString);
  const day = Number(dayString);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return '';
  }

  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
};

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, invalid, value, defaultValue, onChange, onBlur, name, disabled, ...rest }, ref) => {
    const textInputRef = useRef<HTMLInputElement>(null);
    const calendarInputRef = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => textInputRef.current!, []);

    const handleTextChange = (event: ChangeEvent<HTMLInputElement>) => {
      const normalized = normalizeDate(event.currentTarget.value);
      const isEmpty = event.currentTarget.value.trim() === '';
      event.currentTarget.setCustomValidity(
        isEmpty || normalized ? '' : 'Enter a valid date as YYYY-MM-DD.',
      );
      if (calendarInputRef.current) calendarInputRef.current.value = normalized;
      if (normalized) event.currentTarget.value = normalized;
      onChange?.(event);
    };

    const handleCalendarChange = (event: ChangeEvent<HTMLInputElement>) => {
      const input = textInputRef.current;
      if (!input) return;

      input.value = event.currentTarget.value;
      input.setCustomValidity('');
      event.currentTarget.name = name || '';
      onChange?.(event);
      event.currentTarget.name = '';
    };

    const openCalendar = () => {
      const calendarInput = calendarInputRef.current;
      if (!calendarInput) return;

      calendarInput.value = normalizeDate(textInputRef.current?.value || '');
      if (typeof calendarInput.showPicker === 'function') {
        calendarInput.showPicker();
      } else {
        calendarInput.click();
      }
    };

    return (
      <div className="relative">
        <input
          {...rest}
          ref={textInputRef}
          type="text"
          name={name}
          value={value}
          defaultValue={defaultValue}
          onChange={handleTextChange}
          onBlur={onBlur}
          disabled={disabled}
          placeholder={rest.placeholder || 'YYYY-MM-DD'}
          className={cn(
            'h-10 w-full rounded border border-border bg-surface px-3 pr-12 text-sm text-text',
            'placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary',
            'disabled:cursor-not-allowed disabled:opacity-60',
            invalid && 'border-danger focus:ring-danger',
            className,
          )}
        />
        <button
          type="button"
          aria-label="Choose date from calendar"
          title="Choose date from calendar"
          disabled={disabled}
          onClick={openCalendar}
          className="absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center rounded-r text-text-muted hover:text-text focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
          >
            <rect x="3.5" y="5" width="17" height="16" rx="2" />
            <path d="M7.5 3v4M16.5 3v4M3.5 9.5h17" />
          </svg>
        </button>
        <input
          ref={calendarInputRef}
          type="date"
          aria-hidden="true"
          tabIndex={-1}
          onChange={handleCalendarChange}
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            width: 1,
            height: 1,
            opacity: 0,
            pointerEvents: 'none',
          }}
        />
      </div>
    );
  },
);

DatePicker.displayName = 'DatePicker';

export default DatePicker;
