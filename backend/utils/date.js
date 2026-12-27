const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

function toJakartaDateParts(date = new Date()) {
  const shifted = new Date(date.getTime() + JAKARTA_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function getJakartaTodayString(date = new Date()) {
  const { year, month, day } = toJakartaDateParts(date);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getJakartaMonthYear(date = new Date()) {
  const { year, month } = toJakartaDateParts(date);
  return { month, year };
}

function getJakartaDayBounds(dateString) {
  const start = new Date(`${dateString}T00:00:00.000+07:00`);
  const end = new Date(`${dateString}T23:59:59.999+07:00`);
  return { start, end };
}

function getJakartaMonthBounds(month, year) {
  const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0) - JAKARTA_OFFSET_MS);
  const nextMonthStart = new Date(Date.UTC(year, month, 1, 0, 0, 0) - JAKARTA_OFFSET_MS);
  const end = new Date(nextMonthStart.getTime() - 1);
  return { start, end };
}

function getDaysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * SRS FR-REC-6: Deterministik pembaruan next_run_date tanpa date drift
 * untuk tanggal 29/30/31 pada frekuensi MONTHLY menggunakan min(anchor_day, last_day_of_month).
 */
function advanceNextRunDate(currentDateStr, frequency, anchorDay = null) {
  const [y, m, d] = currentDateStr.split("-").map(Number);

  if (frequency === "DAILY") {
    const dt = new Date(Date.UTC(y, m - 1, d + 1));
    return dt.toISOString().slice(0, 10);
  }

  if (frequency === "WEEKLY") {
    const dt = new Date(Date.UTC(y, m - 1, d + 7));
    return dt.toISOString().slice(0, 10);
  }

  if (frequency === "MONTHLY") {
    const nextMonthIndex = m; // 0-indexed next month
    const targetYear = y + Math.floor(nextMonthIndex / 12);
    const targetMonth = (nextMonthIndex % 12) + 1;
    const anchor = anchorDay || d;
    const clampedDay = Math.min(anchor, getDaysInMonth(targetYear, targetMonth));
    return `${targetYear}-${String(targetMonth).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
  }

  return currentDateStr;
}

module.exports = {
  toJakartaDateParts,
  getJakartaTodayString,
  getJakartaMonthYear,
  getJakartaDayBounds,
  getJakartaMonthBounds,
  advanceNextRunDate,
};
