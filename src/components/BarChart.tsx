'use client';

type BarItem = {
  label: string;
  value: number;
  display?: string;
  color?: string;
};

export default function BarChart({ data, height = 160 }: { data: BarItem[]; height?: number }) {
  if (data.length === 0) {
    return <p className="text-sm text-dark-400 py-6 text-center">Belum ada data untuk ditampilkan.</p>;
  }

  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className="w-full">
      <div className="flex items-end gap-3 border-b border-white/10 pb-2" style={{ height }}>
        {data.map((item) => (
          <div key={item.label} className="flex-1 h-full flex flex-col items-center justify-end gap-2 min-w-0">
            <span className="text-[11px] font-semibold text-white truncate max-w-full">
              {item.display ?? item.value}
            </span>
            <div
              className="w-full max-w-[52px] rounded-t-lg transition-all duration-500"
              style={{
                height: `${Math.max((item.value / max) * 100, 5)}%`,
                background: item.color || 'linear-gradient(180deg, #818cf8, #4f46e5)',
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3 mt-2">
        {data.map((item) => (
          <div key={item.label} className="flex-1 text-center text-[10px] text-dark-400 truncate">
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}
