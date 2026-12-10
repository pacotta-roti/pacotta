const ORDER_TIME_ZONE = 'Asia/Jakarta';
const ORDER_CUTOFF_HOUR = 19;

function addDaysToDateString(dateString: string, days: number): string {
    const [year, month, day] = dateString.split('-').map(Number);
    const result = new Date(Date.UTC(year, month - 1, day + days));

    return result.toISOString().slice(0, 10);
}

export function getMinimumScheduledDate(now = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: ORDER_TIME_ZONE,
        calendar: 'iso8601',
        numberingSystem: 'latn',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(now);

    const part = (type: Intl.DateTimeFormatPart['type']): string =>
        parts.find((item) => item.type === type)?.value ?? '';

    const today = `${part('year')}-${part('month')}-${part('day')}`;
    const hour = Number(part('hour'));
    const daysAhead = hour >= ORDER_CUTOFF_HOUR ? 2 : 1;

    return addDaysToDateString(today, daysAhead);
}
