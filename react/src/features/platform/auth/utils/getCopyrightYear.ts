export function getCopyrightYear(date: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en', { timeZone: 'Asia/Baku', year: 'numeric' }).format(date)
  );
}
