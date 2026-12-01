function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

export function generateMarketingBarcode(prefix: '6000' | '7000' | '8000'): string {
  const now = new Date();
  const timestamp = [
    twoDigits(now.getFullYear() % 100),
    twoDigits(now.getMonth() + 1),
    twoDigits(now.getDate()),
    twoDigits(now.getHours()),
    twoDigits(now.getMinutes()),
    twoDigits(now.getSeconds())
  ].join('');
  const randomValue = crypto.getRandomValues(new Uint16Array(1))[0] % 10000;
  return `${prefix}${timestamp}${String(randomValue).padStart(4, '0')}`;
}
