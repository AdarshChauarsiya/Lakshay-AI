// Shared dark tooltip for Recharts — text uses text inks; a colored swatch carries identity.
export default function ChartTooltip({ active, payload, label, unit = '' }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-ink-900/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label != null && <p className="mb-1 font-medium text-white">{label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey} className="flex items-center gap-2 text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="font-semibold text-white">{p.value}{unit}</span>
        </p>
      ))}
    </div>
  );
}

export const axisProps = { stroke: '#64748b', fontSize: 11, tickLine: false, axisLine: false };
export const gridProps = { stroke: 'rgb(255 255 255 / 0.05)', vertical: false };
export const SERIES = ['#e76624', '#338ced', '#00a888'];
