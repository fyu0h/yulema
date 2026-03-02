import { EntryExit, CalcResult } from '../types/visa';

function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function diffDays(from: string, to: string): number {
  const ms = parseDate(to).getTime() - parseDate(from).getTime();
  return Math.round(ms / 86400000);
}

export function today(): string {
  return formatDate(new Date());
}

export function calcSingle(
  entryDate: string,
  exitDate: string,
  allowedDays: number
): CalcResult {
  if (allowedDays < 0) {
    return {
      actualDays: diffDays(entryDate, exitDate),
      allowedDays: -1,
      isOverstay: false,
      overstayDays: 0,
      deadline: '无期限',
    };
  }

  const actual = diffDays(entryDate, exitDate);
  const deadlineDate = new Date(parseDate(entryDate));
  deadlineDate.setDate(deadlineDate.getDate() + allowedDays);
  const deadline = formatDate(deadlineDate);

  const isOverstay = actual > allowedDays;
  const overstayDays = isOverstay ? actual - allowedDays : 0;

  return { actualDays: actual, allowedDays, isOverstay, overstayDays, deadline };
}

export function calcMulti(
  entries: EntryExit[],
  periodDays: number,
  maxStayDays: number
): CalcResult {
  if (entries.length === 0) {
    return {
      actualDays: 0,
      allowedDays: maxStayDays,
      isOverstay: false,
      overstayDays: 0,
      deadline: '',
    };
  }

  const sorted = [...entries].sort(
    (a, b) => parseDate(a.entryDate).getTime() - parseDate(b.entryDate).getTime()
  );

  const lastExit = sorted[sorted.length - 1].exitDate;
  const windowEnd = parseDate(lastExit);
  const windowStart = new Date(windowEnd);
  windowStart.setDate(windowStart.getDate() - periodDays);

  let totalDays = 0;
  for (const entry of sorted) {
    const entryStart = parseDate(entry.entryDate);
    const entryEnd = parseDate(entry.exitDate);

    const clampedStart = entryStart < windowStart ? windowStart : entryStart;
    const clampedEnd = entryEnd > windowEnd ? windowEnd : entryEnd;

    if (clampedStart <= clampedEnd) {
      totalDays += Math.round(
        (clampedEnd.getTime() - clampedStart.getTime()) / 86400000
      );
    }
  }

  const isOverstay = totalDays > maxStayDays;
  const overstayDays = isOverstay ? totalDays - maxStayDays : 0;

  const firstInWindow = sorted.find(
    e => parseDate(e.entryDate) >= windowStart
  );
  let deadline = '';
  if (firstInWindow) {
    const dl = new Date(parseDate(firstInWindow.entryDate));
    dl.setDate(dl.getDate() + maxStayDays);
    deadline = formatDate(dl);
  }

  return {
    actualDays: totalDays,
    allowedDays: maxStayDays,
    isOverstay,
    overstayDays,
    deadline,
  };
}
