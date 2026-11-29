import { useState } from "react";
import type { OccupancyHistoryPoint } from "../types/wms";

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[1]}/${parts[2]}`;
}

interface ChartProps {
  data: OccupancyHistoryPoint[];
}

export function OccupancyTrendChart({ data }: ChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No occupancy history recorded yet.
      </div>
    );
  }

  const width = 520;
  const height = 220;
  const padLeft = 38;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const points = data.map((point, idx) => {
    const x =
      data.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (data.length - 1)) * innerW;
    const clampedPct = Math.min(100, Math.max(0, Number(point.occupancy_percentage)));
    const y = padTop + innerH - (clampedPct / 100) * innerH;
    return { x, y, point };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath =
    points.length > 1
      ? `M ${points[0].x},${padTop + innerH} L ${points
          .map((p) => `${p.x},${p.y}`)
          .join(" L ")} L ${points[points.length - 1].x},${padTop + innerH} Z`
      : "";

  const active = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="7-day occupancy percentage trend"
      >
        <defs>
          <linearGradient id="occupancyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B5BDB" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#3B5BDB" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {[0, 25, 50, 75, 100].map((tick) => {
          const y = padTop + innerH - (tick / 100) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#ECE9E1"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {active && (
          <line
            x1={active.x}
            y1={padTop}
            x2={active.x}
            y2={padTop + innerH}
            stroke="#C7D2FE"
            strokeWidth="1.5"
          />
        )}

        {areaPath && <path d={areaPath} fill="url(#occupancyGrad)" />}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#3B5BDB"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}

        {points.map((p, idx) => (
          <g
            key={p.point.date}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === idx ? 5.5 : 3.5}
              className="fill-[#3B5BDB] stroke-white transition-all"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              className="fill-slate-400 font-mono text-[10px] font-medium"
            >
              {formatShortDate(p.point.date)}
            </text>
          </g>
        ))}
      </svg>

      {active && (
        <div className="pointer-events-none absolute right-2 top-1 rounded-xl border border-[#E5E1D8] bg-white px-3 py-2 text-xs shadow-md">
          <div className="font-mono font-semibold text-slate-900">{active.point.date}</div>
          <div className="text-[#3B5BDB]">
            Occupancy: {Number(active.point.occupancy_percentage).toFixed(1)}% (
            {active.point.occupied_count}/{active.point.total_storage_locations} bays)
          </div>
          <div className="text-slate-500">
            Loads: {active.point.loads_count} · Unloads: {active.point.unloads_count}
          </div>
        </div>
      )}
    </div>
  );
}

export function FreeCapacityTrendChart({ data }: ChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-56 items-center justify-center text-sm text-slate-400">
        No capacity history recorded yet.
      </div>
    );
  }

  const width = 520;
  const height = 220;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 20;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;
  const slotW = innerW / data.length;
  const barW = Math.min(34, slotW * 0.54);

  const active = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-56 w-full overflow-visible"
        role="img"
        aria-label="7-day free capacity trend"
      >
        {[0, 6, 12, 18, 24].map((tick) => {
          const y = padTop + innerH - (tick / 24) * innerH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#ECE9E1"
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 font-mono text-[10px]"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {data.map((point, idx) => {
          const free = Math.min(24, Math.max(0, point.free_count));
          const barH = (free / 24) * innerH;
          const x = padLeft + idx * slotW + (slotW - barW) / 2;
          const y = padTop + innerH - barH;
          return (
            <g
              key={point.date}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, barH)}
                rx="6"
                fill={hoveredIdx === idx ? "#16A34A" : "#4ADE80"}
                fillOpacity={hoveredIdx === idx ? 0.95 : 0.78}
              />
              <text
                x={x + barW / 2}
                y={Math.max(padTop + 10, y - 5)}
                textAnchor="middle"
                className="fill-emerald-800 font-mono text-[10px] font-semibold"
              >
                {free}
              </text>
              <text
                x={x + barW / 2}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[10px] font-medium"
              >
                {formatShortDate(point.date)}
              </text>
            </g>
          );
        })}
      </svg>

      {active && (
        <div className="pointer-events-none absolute right-2 top-1 rounded-xl border border-[#E5E1D8] bg-white px-3 py-2 text-xs shadow-md">
          <div className="font-mono font-semibold text-slate-900">{active.date}</div>
          <div className="text-emerald-700">
            Free Bays: {active.free_count} / {active.total_storage_locations}
          </div>
          <div className="text-slate-500">
            Free Capacity: {((active.free_count / active.total_storage_locations) * 100).toFixed(1)}%
          </div>
        </div>
      )}
    </div>
  );
}
