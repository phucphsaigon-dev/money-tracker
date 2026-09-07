const COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#84cc16",
  "#06b6d4",
  "#8b5cf6",
  "#ec4899",
  "#3b82f6",
  "#14b8a6",
  "#6b7280",
];

type Slice = { name: string; value: number; color?: string };

export function DonutChart({ data, size = 160 }: { data: Slice[]; size?: number }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = size / 2;
  const stroke = Math.max(8, size / 8);
  const r = radius - stroke / 2 - 2;
  const circumference = 2 * Math.PI * r;

  if (total <= 0) {
    return (
      <div
        className="flex items-center justify-center rounded-full border-4 border-zinc-200 text-zinc-400"
        style={{ width: size, height: size }}
      >
        <span className="text-xs">Chưa có dữ liệu</span>
      </div>
    );
  }

  const entries = data.filter((d) => d.value > 0);
  const fractions = entries.map((d) => d.value / total);
  const segments = fractions.map((fraction, i) => {
    const offset = fractions
      .slice(0, i)
      .reduce((sum, f) => sum + f * circumference, 0);
    return {
      ...entries[i],
      fraction,
      dash: fraction * circumference,
      offset,
    };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="rotate-[-90deg]">
      <circle cx={radius} cy={radius} r={r} fill="none" stroke="#e4e4e7" strokeWidth={stroke} />
      {segments.map((seg, i) => (
        <circle
          key={i}
          cx={radius}
          cy={radius}
          r={r}
          fill="none"
          stroke={seg.color ?? COLORS[i % COLORS.length]}
          strokeWidth={stroke}
          strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
          strokeDashoffset={-seg.offset}
        />
      ))}
    </svg>
  );
}

export function donutColor(i: number) {
  return COLORS[i % COLORS.length];
}