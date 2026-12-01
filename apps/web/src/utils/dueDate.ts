// Postgres returns "2026-12-05 14:30:00+00"; turn it into ISO 8601 so every browser can parse it
export const parseDueDate = (value: string) =>
  new Date(value.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));

const pad = (n: number) => String(n).padStart(2, '0');

// <input type="datetime-local"> works with local time in the "YYYY-MM-DDTHH:mm" format
export function toDateTimeInput(value: string | null) {
  if (!value) return '';
  const d = parseDueDate(value);
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `${date}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// A string without a timezone is read as local time, toISOString() converts it to UTC
export const fromDateTimeInput = (value: string) => (value ? new Date(value).toISOString() : null);

const formatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDueDate = (value: string) => formatter.format(parseDueDate(value));

export const isOverdue = (value: string) => parseDueDate(value).getTime() < Date.now();
