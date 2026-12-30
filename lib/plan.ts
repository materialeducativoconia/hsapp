import { addDays, weekday } from "./dates";
import { supabase } from "./supabase";

// Orden validado para daltonismo. La 9.ª materia en adelante usa gris: nunca se repiten colores.
export const COLORS = ["#1f8a5a", "#8b56cf", "#e2703a", "#3b6fd6", "#b98000", "#d14b7d", "#0f8fa3", "#6f7d1f", "#6d7671"];
export const colorOf = (i?: number) => COLORS[Math.min(i ?? 8, 8)];
export const nextColor = (used: number[]) => { for (let i = 0; i < 8; i++) if (!used.includes(i)) return i; return 8; };

export const PRESETS: { name: string; topics: string[] }[] = [
  { name: "Matemáticas", topics: ["Fracciones", "Medidas en la cocina", "Geometría", "Multiplicación"] },
  { name: "Lectura", topics: ["Cuentos y fábulas", "Comprensión lectora", "Poesía"] },
  { name: "Escritura", topics: ["Escribir un cuento", "Cartas", "Ortografía"] },
  { name: "Ciencias", topics: ["El ciclo del agua", "Plantas", "El cuerpo humano", "El sistema solar"] },
  { name: "Historia", topics: ["Antiguo Egipto", "Historia de mi familia", "Civilizaciones antiguas"] },
  { name: "Arte", topics: ["Acuarela", "Van Gogh", "Escultura con barro"] },
  { name: "Inglés", topics: ["La familia", "Los alimentos", "Rutinas diarias"] },
  { name: "Música", topics: ["Ritmo", "Instrumentos", "Compositores"] },
  { name: "Naturaleza", topics: ["Aves de la zona", "Huerto en casa", "Insectos"] },
  { name: "Geografía", topics: ["Mapas", "Continentes", "Mi país"] },
  { name: "Vida práctica", topics: ["Cocinar juntos", "Administrar dinero", "Orden en casa"] },
  { name: "Educación física", topics: ["Equilibrio y fuerza", "Juegos cooperativos", "Yoga"] },
];

export type Pick = { subject: string; topic: string };
export type Slot = { date: string; week: number; subject: string; topic: string; minutes: number; session: number; sessions: number };
export type Written = { title: string; description: string; materials: string };
export type PlanInput = {
  picks: Pick[]; ages: number[]; hours: number; days: number[];
  start: string; kind: "week" | "month"; notes: string;
};

/** Reparte las horas en bloques de ~40 min. Las horas siempre cuadran porque no dependen de la IA. */
export function buildSlots({ picks, hours, days, start, kind }: Omit<PlanInput, "ages" | "notes">): Slot[] {
  const total = Math.round(hours * 60);
  const perDay = Math.max(1, Math.round(total / 40));
  const slots: Slot[] = [];
  let n = 0;
  for (let i = 0; i < (kind === "week" ? 7 : 28); i++) {
    const date = addDays(start, i);
    if (!days.includes(weekday(date))) continue;
    const base = Math.max(5, Math.floor(total / perDay / 5) * 5);
    for (let b = 0; b < perDay; b++) {
      const p = picks[n++ % picks.length];
      const minutes = b === perDay - 1 ? total - base * (perDay - 1) : base;
      slots.push({ date, week: Math.floor(i / 7), subject: p.subject, topic: p.topic, minutes, session: 0, sessions: 0 });
    }
  }
  for (const p of picks) {
    const mine = slots.filter((s) => s.subject === p.subject && s.topic === p.topic);
    mine.forEach((s, i) => { s.session = i + 1; s.sessions = mine.length; });
  }
  return slots;
}

const STEPS = [
  ["Descubrir", "Pregunten qué saben ya y qué les da curiosidad. Lean, vean o exploren juntos y anoten tres ideas.", "Cuaderno, un libro o video sobre el tema"],
  ["Practicar", "Tres ejercicios cortos, de fácil a retador. Háganlo primero juntos y después a solas.", "Cuaderno, lápiz"],
  ["Crear", "Construyan, dibujen o actúen algo que muestre lo aprendido.", "Hojas, colores, materiales de casa"],
  ["En la vida real", "Busquen el tema en casa o en un paseo y registren dos ejemplos.", "Ninguno"],
  ["Contarlo", "Que lo expliquen con sus palabras a alguien de la familia. Celebren lo que ya dominan.", "Ninguno"],
];
export function template(s: Slot): Written {
  const [t, d, m] = STEPS[(s.session - 1) % STEPS.length];
  return { title: `${s.topic || s.subject}: ${t.toLowerCase()}`, description: d, materials: m };
}

async function call(body: unknown) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "error");
  return json;
}

export async function suggestTopics(subjects: string[], ages: number[]): Promise<string[]> {
  const { topics } = await call({ mode: "topics", subjects, ages });
  return topics;
}
export function localTopic(subject: string) {
  const list = PRESETS.find((p) => p.name === subject)?.topics;
  return list ? list[Math.floor(Math.random() * list.length)] : "";
}

/** Una llamada por semana, en paralelo. Si una falla, esa semana usa la guía base y se avisa. */
export async function writePlan(input: PlanInput, onProgress: (done: number, total: number) => void) {
  const picks = input.picks.map((p) => ({ ...p, topic: p.topic.trim() }));
  const blank = picks.filter((p) => !p.topic);
  if (blank.length) {
    const topics = await suggestTopics(blank.map((p) => p.subject), input.ages).catch(() => [] as string[]);
    blank.forEach((p, i) => { p.topic = topics[i] || localTopic(p.subject); });
  }
  const slots = buildSlots({ ...input, picks });
  const weeks = [...new Set(slots.map((s) => s.week))];
  let done = 0, failed = 0;
  onProgress(0, weeks.length);
  const parts = await Promise.all(weeks.map(async (w) => {
    const mine = slots.filter((s) => s.week === w);
    let written: Written[];
    try {
      const { items } = await call({
        mode: "lessons", ages: input.ages, notes: input.notes,
        items: mine.map(({ subject, topic, minutes, session, sessions }) => ({ subject, topic, minutes, session, sessions })),
      });
      written = mine.map((s, i) => items[i] ?? template(s));
    } catch { failed++; written = mine.map(template); }
    onProgress(++done, weeks.length);
    return mine.map((s, i) => ({ ...s, ...written[i] }));
  }));
  return { lessons: parts.flat(), picks, failed, weeks: weeks.length };
}
