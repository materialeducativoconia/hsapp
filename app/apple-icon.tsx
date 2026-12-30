import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#1c6b47" }}>
      <svg width="180" height="180" viewBox="0 0 64 64">
        <path d="M32 52V30" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M32 36C32 24 23 17 12 17c0 12 8 19 20 19Z" fill="#fff" />
        <path d="M32 30c0-9 7-16 19-17 0 11-7 17-19 17Z" fill="#a9dcb9" />
      </svg>
    </div>, size);
}
