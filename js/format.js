const MOSCOW_TZ = "Europe/Moscow";

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

const moneyCompact = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  notation: "compact",
  maximumFractionDigits: 1,
});

const dateShortWithYear = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: MOSCOW_TZ,
});

const dateTime = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: MOSCOW_TZ,
});

export function formatMoney(value, { compact = false } = {}) {
  return (compact ? moneyCompact : money).format(value);
}

export function formatDateWithYear(isoDate) {
  return dateShortWithYear.format(new Date(isoDate));
}

export function formatDateTime(isoDate) {
  return dateTime.format(new Date(isoDate));
}

export function datePart(isoDate) {
  return isoDate.slice(0, 10);
}

export function pluralize(count, forms) {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;

  if (abs > 10 && abs < 20) return forms[2];
  if (last > 1 && last < 5) return forms[1];
  if (last === 1) return forms[0];
  return forms[2];
}

export function countLabel(count, forms) {
  return `${count} ${pluralize(count, forms)}`;
}

export function initials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function telHref(phone) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function percent(value) {
  return `${Math.round(value)}%`;
}
