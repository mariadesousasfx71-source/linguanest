// Dates are stored at midnight UTC for the day, so "2026-12-14" is the same day everywhere.
export const toDay = (yyyyMmDd) => new Date(`${yyyyMmDd}T00:00:00.000Z`);

export const todayString = () => new Date().toISOString().slice(0, 10);

export const startOfToday = () => toDay(todayString());

export const dayString = (date) => new Date(date).toISOString().slice(0, 10);
