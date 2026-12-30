export type Family = {
  id: string; name: string; theme: string; hours_per_day: number;
  school_days: number[]; year_goal_hours: number | null; created_at: string;
};
export type Child = { id: string; family_id: string; name: string; age: number };
export type Subject = { id: string; family_id: string; name: string; color: number };
export type Plan = {
  id: string; family_id: string; title: string; kind: "week" | "month";
  start_date: string; end_date: string; source: "ai" | "template";
};
export type Lesson = {
  id: string; family_id: string; plan_id: string | null; subject_id: string | null;
  child_ids: string[]; date: string; position: number; title: string; description: string;
  materials: string; notes: string; minutes: number; actual_minutes: number | null; done: boolean;
};
export type Entry = {
  id: string; family_id: string; date: string; body: string; mood: number | null;
  child_ids: string[]; photos: string[]; created_at: string;
};
