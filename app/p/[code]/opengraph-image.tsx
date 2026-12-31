import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { colorOf } from "@/lib/plan";
import { describe, subjectsOf } from "@/lib/share";
import { getShared } from "./data";

export const alt = "Plan de homeschool compartido en Homeseed";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const plan = await getShared((await params).code).catch(() => null);
  const d = plan && describe(plan);
  const names = plan ? subjectsOf(plan).slice(0, 6) : [];
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#e3f0e8", color: "#17211c", padding: 72 }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 72, color: "#1c6b47", letterSpacing: -2, lineHeight: 1.1 }}>{d?.title ?? "Plan de homeschool"}</div>
        {d?.ages ? <div style={{ display: "flex", fontSize: 36, marginTop: 16, color: "#5d6963" }}>{d.ages}</div> : null}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap" }}>
        {names.map((n) => (
          <div key={n} style={{ display: "flex", alignItems: "center", background: "#fff", borderRadius: 99, padding: "14px 30px", margin: "0 16px 16px 0", fontSize: 34 }}>
            <div style={{ width: 20, height: 20, borderRadius: 20, marginRight: 16, background: colorOf(plan!.lessons.find((l) => l.subject === n)?.color) }} />{n.length > 28 ? `${n.slice(0, 27)}…` : n}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", fontSize: 38, color: "#1c6b47" }}>
        <svg width="60" height="60" viewBox="8 10 48 46"><path d="M32 52V30" stroke="#1c6b47" strokeWidth="5" strokeLinecap="round" /><path d="M32 36C32 24 23 17 12 17c0 12 8 19 20 19Z" fill="#1c6b47" /><path d="M32 30c0-9 7-16 19-17 0 11-7 17-19 17Z" fill="#3c9663" /></svg>
        <div style={{ display: "flex", marginLeft: 14 }}>Homeseed</div>
      </div>
    </div>, size);
}
