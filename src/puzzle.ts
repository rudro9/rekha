export const cities: [string, number, number][] = [
  ["Dhaka", 90.39, 23.75], ["Chattogram", 91.82, 22.34], ["Sylhet", 91.87, 24.9], ["Rajshahi", 88.6, 24.37], ["Kolkata", 88.36, 22.56],
  ["Delhi", 77.22, 28.63], ["Mumbai", 72.84, 18.97], ["Karachi", 67.03, 24.87], ["Bangkok", 100.52, 13.75], ["Singapore", 103.85, 1.3],
  ["Tokyo", 139.76, 35.68], ["Beijing", 116.39, 39.91], ["Istanbul", 28.97, 41.02], ["Cairo", 31.24, 30.05], ["Dubai", 55.3, 25.2],
  ["Paris", 2.35, 48.857], ["London", -0.12, 51.51], ["Rome", 12.49, 41.9], ["Amsterdam", 4.9, 52.37], ["Barcelona", 2.17, 41.39],
  ["Venice", 12.335, 45.438], ["Moscow", 37.62, 55.75], ["New York", -73.98, 40.75], ["Chicago", -87.63, 41.88], ["San Francisco", -122.42, 37.77],
  ["Mexico City", -99.13, 19.43], ["Buenos Aires", -58.42, -34.6], ["Rio de Janeiro", -43.19, -22.91], ["Sydney", 151.21, -33.87], ["Nairobi", 36.82, -1.29],
];

export const dayNumber = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 26)) / 864e5);
/** Steps through every city before repeating (7 and 30 share no factor). */
export const cityOfDay = (n: number) => cities[(((n * 7) % cities.length) + cities.length) % cities.length];

/** Street directions in 18 bins of 10 degrees, weighted by length. */
export function directions(lines: number[][][]) {
  const bins = new Array<number>(18).fill(0);
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const x = (line[i][0] - line[i - 1][0]) * Math.cos((line[i][1] * Math.PI) / 180), y = line[i][1] - line[i - 1][1];
      const angle = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 180;
      bins[Math.floor(angle / 10) % 18] += Math.hypot(x, y);
    }
  return bins;
}

/** 0 to 100. Rotating a city doesn't change its pattern, so every rotation is tried. */
export function likeness(a: number[], b: number[]) {
  const size = (v: number[]) => v.reduce((s, x) => s + x, 0);
  const sa = size(a), sb = size(b);
  if (!sa || !sb) return 0;
  const gap = Math.min(...a.map((_, r) => a.reduce((s, x, i) => s + Math.abs(x / sa - b[(i + r) % b.length] / sb), 0))) / 2;
  return Math.round(100 * (0.7 * (1 - gap) + 0.3 * (Math.min(sa, sb) / Math.max(sa, sb))));
}

export const seasons = [
  { name: "New Year", date: "2027-01-01", theme: "Midnight Blue", note: "Happy New Year 2027", font: "Cinzel" },
  { name: "Ekushey February", date: "2027-02-21", theme: "Noir", note: "অমর একুশে", font: "Noto Serif Bengali" },
  { name: "Eid al-Fitr (date depends on the moon)", date: "2027-03-10", theme: "Emerald City", note: "ঈদ মোবারক", font: "Galada" },
  { name: "Pohela Boishakh", date: "2027-04-14", theme: "Coral", note: "শুভ নববর্ষ", font: "Galada" },
  { name: "Eid al-Adha (date depends on the moon)", date: "2027-05-17", theme: "Sage", note: "ঈদ মোবারক", font: "Galada" },
];
