// The API returns due dates as UTC midnight, e.g. "2026-12-05 00:00:00+00"
export const toDateInput = (value: string | null) => value?.slice(0, 10) ?? '';

export const fromDateInput = (value: string) => (value ? `${value}T00:00:00.000Z` : null);

const formatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export const formatDueDate = (value: string) =>
  formatter.format(new Date(`${toDateInput(value)}T00:00:00Z`));

export function isOverdue(value: string) {
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
  return toDateInput(value) < today;
}
