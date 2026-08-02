/* Shared constants & helpers for the Day and Week time-block grids.
   Keeping these in one place ensures the two timetables snap, lay out and
   render events identically. */

export const HOURS = Array.from({ length: 22 }, (_, i) => i + 3); // 03:00 → 24:00
export const HOUR_REM = 12; // height of one hour row
export const DAY_START_MIN = HOURS[0] * 60; // 180 (3:00)
export const DAY_END_MIN = (HOURS[HOURS.length - 1] + 1) * 60; // 1500 (end of the 24:00 block)
export const ROWS = HOURS.length; // one hour block per label (22)
export const RANGE_MIN = DAY_END_MIN - DAY_START_MIN; // 1320 (22 hours)
export const SNAP = 15; // move / resize snap to 15-minute increments

export const COLORS = [
  { name: "orange", bg: "#f39c12" },
  { name: "green", bg: "#27ae60" },
  { name: "blue", bg: "#3b82c4" },
  { name: "red", bg: "#e74c3c" },
  { name: "slate", bg: "#5d6d7e" },
];

export const pad = (n) => String(n).padStart(2, "0");
export const isoDay = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => new Date(`${s}T00:00:00`);
export const addDaysISO = (s, n) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return isoDay(d);
};
export const toMin = (t) => {
  const [h, m] = (t || "00:00").split(":").map(Number);
  return h * 60 + m;
};
export const toTime = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
export const clampMin = (m) =>
  Math.max(DAY_START_MIN, Math.min(DAY_END_MIN, m));
export const snapMin = (m) => Math.round(m / SNAP) * SNAP;
// Floor to the slot the cursor is physically over (no half-way rounding).
export const floorSnapMin = (m) => Math.floor(m / SNAP) * SNAP;
export const fmtTime = (t) => {
  const [h, m] = (t || "00:00").split(":").map(Number);
  const ap = h < 12 ? "AM" : "PM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${hr} ${ap}` : `${hr}:${pad(m)} ${ap}`;
};

/* Lay out the events that touch `dayIso` into non-overlapping lanes. */
export function layoutDay(events, dayIso) {
  const segs = events
    .filter((e) => e.start <= dayIso && e.end >= dayIso)
    .map((e) => ({ ev: e, s: toMin(e.startTime), e2: toMin(e.endTime) }))
    .sort((a, b) => a.s - b.s || a.e2 - b.e2);

  const lanes = [];
  segs.forEach((seg) => {
    let lane = 0;
    for (;;) {
      const occ = lanes[lane];
      if (!occ) {
        lanes[lane] = [seg];
        seg.lane = lane;
        break;
      }
      const clash = occ.some((o) => !(seg.s >= o.e2 || seg.e2 <= o.s));
      if (!clash) {
        occ.push(seg);
        seg.lane = lane;
        break;
      }
      lane++;
    }
  });
  const laneCount = Math.max(1, lanes.length);
  segs.forEach((s) => (s.lanes = laneCount));
  return segs;
}
