export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekday = (s: string) => parse(s).getDay();
/** Lunes de la semana. */
export const weekStart = (s: string) => addDays(s, -((weekday(s) + 6) % 7));
export const weekOf = (s: string) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(s), i));
export const monthStart = (s: string) => s.slice(0, 8) + "01";
export const monthEnd = (s: string) => { const d = parse(s); return iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };
export const addMonths = (s: string, n: number) => { const d = parse(s); return iso(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
export const nextSchoolDay = (s: string, days: number[], inclusive = false) => {
  let d = inclusive ? s : addDays(s, 1);
  for (let i = 0; i < 8 && !days.includes(weekday(d)); i++) d = addDays(d, 1);
  return d;
};
export const fmt = (s: string, o: Intl.DateTimeFormatOptions) => parse(s).toLocaleDateString("es", o);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const longDay = (s: string) => {
  const t = today();
  if (s === t) return "Hoy";
  if (s === addDays(t, 1)) return "Mañana";
  if (s === addDays(t, -1)) return "Ayer";
  return cap(fmt(s, { weekday: "long", day: "numeric", month: "short" }));
};
export const hrs = (min: number) => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h ? (m ? `${h} h ${m} min` : `${h} h`) : `${m} min`;
};
export const DAY_LETTERS = ["D", "L", "M", "M", "J", "V", "S"];
export const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
