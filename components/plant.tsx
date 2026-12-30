/** Planta que crece con el progreso (0 a 1). La flor solo abre al 100 %. */
export function Plant({ progress, color, variant = 0, size = 96 }: { progress: number; color: string; variant?: number; size?: number }) {
  const real = Math.max(0, Math.min(1, progress));
  const p = real > 0 && real < 1 ? 0.24 + 0.74 * real : real; // el primer avance ya se nota
  const lean = [0, 7, -6, 4, -8, 9, -3, 6, 0][variant % 9];
  const top = 26;
  const at = (t: number) => ({ x: 50 + lean * Math.sin(t * Math.PI * 0.9), y: 122 - (122 - top) * t });
  const path = `M50 122 C ${50 + lean * 0.6} 95, ${50 + lean * 1.5} 60, ${at(1).x} ${top}`;
  const leaves = [0.18, 0.32, 0.46, 0.6, 0.74];
  const petals = [5, 6, 8, 5, 7, 6, 9, 5, 6][variant % 9];
  return (
    <svg className="plant" width={size} height={size * 1.35} viewBox="0 0 100 135" aria-hidden="true">
      <ellipse cx="50" cy="124" rx={14 + p * 10} ry="3.5" className="soil" />
      <path d={path} pathLength={1} className="stem" style={{ strokeDashoffset: 1 - Math.max(0.12, p) }} />
      {leaves.map((t, i) => {
        const { x, y } = at(t); const s = i % 2 ? 1 : -1; const big = 1 - i * 0.1;
        return (
          <g key={t} transform={`translate(${x} ${y}) scale(${s * big} ${big})`}>
            <path d="M0 0C6-15 20-19 32-15 28-3 15 5 0 0Z" className="leaf"
              style={{ transform: `scale(${p > t ? 1 : 0})`, transitionDelay: `${i * 45}ms`, fillOpacity: 1 - (i % 2) * 0.28 }} />
          </g>
        );
      })}
      <g transform={`translate(${at(1).x} ${top})`}>
        <g className="bloom" style={{ transform: `scale(${p >= 1 ? 1 : real > 0.7 ? 0.34 : 0})` }}>
          {Array.from({ length: petals }, (_, i) => (
            <ellipse key={i} cx="0" cy="-12" rx={34 / petals + 1.2} ry="10" fill={color} transform={`rotate(${(360 / petals) * i})`} />
          ))}
          <circle r="5" fill="#fff" fillOpacity=".92" />
        </g>
      </g>
    </svg>
  );
}
export const Logo = () => (
  <span className="logo">
    <svg width="24" height="24" viewBox="8 10 48 46" aria-hidden="true"><path d="M32 52V30" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /><path d="M32 36C32 24 23 17 12 17c0 12 8 19 20 19Z" fill="currentColor" /><path d="M32 30c0-9 7-16 19-17 0 11-7 17-19 17Z" fill="currentColor" opacity=".55" /></svg>
    Homeseed
  </span>
);
