"use client";
import { Drawer } from "vaul";
import { Check, Minus, Plus } from "lucide-react";
import { DAY_LETTERS, DAY_NAMES, hrs } from "@/lib/dates";
import { colorOf } from "@/lib/plan";
import type { Lesson, Subject } from "@/lib/types";

export function Sheet({ open, onClose, title, children, dismissible = true }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; dismissible?: boolean;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={(o) => !o && onClose()} dismissible={dismissible} repositionInputs={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="overlay" />
        <Drawer.Content className="sheet" aria-describedby={undefined}>
          <Drawer.Handle className="handle" />
          <div className="sheet-body"><Drawer.Title className="h2">{title}</Drawer.Title>{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export function Seg<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: [T, string][]; label: string;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map(([v, l]) => (
        <button type="button" key={v} role="radio" aria-checked={v === value} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min, max, step, format, label }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (n: number) => string; label: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Menos" disabled={value <= min} onClick={() => set(value - step)}><Minus size={20} /></button>
      <output aria-live="polite">{format(value)}</output>
      <button type="button" aria-label="Más" disabled={value >= max} onClick={() => set(value + step)}><Plus size={20} /></button>
    </div>
  );
}

export function DayPicker({ value, onChange }: { value: number[]; onChange: (d: number[]) => void }) {
  return (
    <div className="days" role="group" aria-label="Días de escuela">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => {
        const on = value.includes(d);
        return (
          <button type="button" key={d} aria-pressed={on} aria-label={DAY_NAMES[d]}
            onClick={() => { const next = on ? value.filter((x) => x !== d) : [...value, d].sort(); if (next.length) onChange(next); }}>
            {DAY_LETTERS[d]}
          </button>
        );
      })}
    </div>
  );
}

export function LessonRow({ lesson, subject, who, onToggle, onOpen, big }: {
  lesson: Pick<Lesson, "id" | "title" | "minutes" | "actual_minutes" | "done">; subject?: Pick<Subject, "name" | "color">;
  who?: string; onToggle: () => void; onOpen?: () => void; big?: boolean;
}) {
  const meta = [subject?.name ?? "General", hrs((lesson.done && lesson.actual_minutes) || lesson.minutes), who].filter(Boolean).join(", ");
  const text = <><span className="row-title">{lesson.title}</span><span className="row-meta"><i style={{ background: colorOf(subject?.color) }} />{meta}</span></>;
  return (
    <li className={`row ${lesson.done ? "is-done" : ""} ${big ? "row-big" : ""}`}>
      <button type="button" className="check" role="checkbox" aria-checked={lesson.done} aria-label={`Completar: ${lesson.title}`} onClick={onToggle}
        style={{ "--c": colorOf(subject?.color) } as React.CSSProperties}><span><Check size={big ? 24 : 16} strokeWidth={3.2} /></span></button>
      {onOpen ? <button type="button" className="row-text" onClick={onOpen}>{text}</button> : <div className="row-text">{text}</div>}
    </li>
  );
}
