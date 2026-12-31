// Date and booking rules. All calculations use Bangladesh time.
(function (root) {
  const WEEKEND = [0, 6]; // Sunday, Saturday
  const toDate = d => new Date(d + "T00:00:00Z");
  const addDays = (d, n) => { const x = toDate(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const today = now => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
  const holidayOn = (d, cfg) => cfg.holidays.find(h => d >= h.from && d <= h.to);
  const isWorking = (d, cfg) => !WEEKEND.includes(toDate(d).getUTCDay()) && !holidayOn(d, cfg);
  function deadline(d, cfg) {
    let p = addDays(d, -1);
    for (let i = 0; i < 90 && !isWorking(p, cfg); i++) p = addDays(p, -1);
    return new Date(`${p}T${cfg.cutoff}:00+06:00`);
  }
  // Lunch is served on weekends too (no auto-book). Closed on holidays.
  const isServed = (d, cfg) => !holidayOn(d, cfg);
  const isOpen = (d, cfg, now) => isServed(d, cfg) && now < deadline(d, cfg);
  // anchor = the Monday on which Week-1 starts.
  function menuSlot(d, anchor) {
    const weeks = Math.floor((toDate(d) - toDate(anchor)) / 6048e5);
    const day = (toDate(d).getUTCDay() + 6) % 7;
    return { week: ((weeks % 4) + 4) % 4, day: Math.min(day, 5) };
  }
  function nextOpen(cfg, now) {
    let d = today(now);
    for (let i = 0; i < 120; i++) { d = addDays(d, 1); if (isWorking(d, cfg) && isOpen(d, cfg, now)) return d; }
    return null;
  }
  const autoOn = (periods, d) => periods.some(p => d >= p.from && (!p.to || d <= p.to));
  // The user's own Yes/No wins; otherwise auto-book applies.
  const isBooked = (d, cfg, booking, periods) =>
    isServed(d, cfg) && (booking ? booking.booked : isWorking(d, cfg) && autoOn(periods, d));
  function setAuto(periods, on, from) {
    const kept = periods.filter(p => p.from < from)
      .map(p => (!p.to || p.to >= from) ? { from: p.from, to: addDays(from, -1) } : p);
    if (on) kept.push({ from, to: null });
    return kept.slice(-20);
  }
  // The location in effect on a date: the latest choice made from that date or earlier.
  const placeOn = (places, d, lounges) => {
    const hit = [...places].reverse().find(p => d >= p.from);
    return hit && lounges.includes(hit.name) ? hit.name : lounges[0];
  };
  const setPlace = (places, name, from) => [...places.filter(p => p.from < from), { from, name }].slice(-20);
  function parseHolidays(text) {
    return text.split("\n").map(s => s.trim()).filter(Boolean).map(line => {
      const m = line.match(/^(\d{4}-\d{2}-\d{2})(?:\.\.(\d{4}-\d{2}-\d{2}))?\s+(.+)$/);
      const valid = d => !isNaN(toDate(d)) && toDate(d).toISOString().startsWith(d);
      if (!m || !valid(m[1]) || !valid(m[2] || m[1]) || (m[2] || m[1]) < m[1]) throw new Error("Invalid holiday line: " + line);
      return { from: m[1], to: m[2] || m[1], name: m[3] };
    });
  }
  const api = { addDays, today, toDate, holidayOn, isWorking, isServed, menuSlot, deadline, isOpen, nextOpen, autoOn, isBooked, setAuto, placeOn, setPlace, parseHolidays };
  if (typeof module !== "undefined") module.exports = api; else root.L = api;
})(this);
