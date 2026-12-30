"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { heatmapQuery } from "@/lib/queries";
import { keyToLocalDate } from "@/lib/dates";
import { useToday } from "@/lib/use-today";
import { CATEGORY_LABEL, heatmapCount, type ExerciseCategory } from "@/types";

const BLAZE_THRESHOLD = 15;
const LEVEL_COLORS = [
  "rgba(196,18,48,0.08)",
  "#fca5a5",
  "#f87171",
  "#ef4444",
  "#dc2626",
  "#9b0e25",
];

function getLevel(count: number): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 6) return 3;
  if (count <= 9) return 4;
  return 5;
}

function getColor(count: number): string {
  return LEVEL_COLORS[getLevel(count)];
}

function formatKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function buildGrid(todayKey: string): Date[][] {
  const today = keyToLocalDate(todayKey);
  const dayOfWeek = today.getDay();
  const endSunday = new Date(today);
  endSunday.setDate(today.getDate() + (6 - dayOfWeek));
  const weeks: Date[][] = [];
  for (let w = 51; w >= 0; w--) {
    const week: Date[] = [];
    for (let d = 0; d < 7; d++) {
      const date = new Date(endSunday);
      date.setDate(endSunday.getDate() - w * 7 - (6 - d));
      week.push(date);
    }
    weeks.push(week);
  }
  return weeks;
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const DAY_LABELS = ["Min", "", "Sel", "", "Kam", "", "Sab"];

// Minimum readable/tappable cell size. Below this the grid scrolls horizontally.
const MIN_CELL = 13;
const GAP = 3;
const DAY_LABEL_W = 28;

interface HeatmapProps {
  selectedDate?: string;
  onSelectDate?: (key: string) => void;
}

export function ActivityHeatmap({ selectedDate, onSelectDate }: HeatmapProps) {
  const [tooltip, setTooltip] = useState<{
    date: string;
    count: number;
    x: number;
    y: number;
  } | null>(null);

  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const today = useToday();
  const { data: heatmapData, isLoading } = useQuery(heatmapQuery);

  const weeks = useMemo(() => buildGrid(today), [today]);

  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [isLoading, today]);

  const selectDate = (key: string) => {
    if (key > today || !onSelectDate) return;
    setTooltip(null);
    onSelectDate(key);
  };

  const monthPositions: { label: string; col: number }[] = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const month = week[0].getMonth();
    if (month !== lastMonth) {
      monthPositions.push({ label: MONTH_LABELS[month], col: wi });
      lastMonth = month;
    }
  });

  if (monthPositions.length > 1 && monthPositions[1].col - monthPositions[0].col < 3) {
    monthPositions.shift();
  }

  const visibleCounts = weeks.flat().map((date) => heatmapCount(heatmapData, formatKey(date), category));
  const totalChecked = visibleCounts.reduce((a, b) => a + b, 0);
  const activeDays = visibleCounts.filter((v) => v > 0).length;

  // Minimum width that keeps every cell ≥ MIN_CELL. When the container is
  // narrower than this the inner content overflows and the row scrolls.
  const minGridW = weeks.length * MIN_CELL + (weeks.length - 1) * GAP;
  const minTotalW = DAY_LABEL_W + minGridW;

  if (isLoading) {
    return (
      <div
        className="bg-white rounded-2xl p-5 animate-pulse"
        style={{ border: "1.5px solid rgba(0,0,0,0.07)", height: 160 }}
      />
    );
  }

  return (
    <div
      className="bg-white rounded-2xl p-5"
      style={{ border: "1.5px solid rgba(0,0,0,0.07)" }}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-4 gap-4 flex-wrap">
        <div>
          <h2 className="font-display text-xl" style={{ color: "#0F0A0B" }}>
            Aktivitas Tahunan
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "#888" }}>
            {activeDays} hari aktif · {totalChecked} total gerakan
          </p>
        </div>
        {/* Legend */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="text-[10px]" style={{ color: "#aaa" }}>
            Sedikit
          </span>
          {LEVEL_COLORS.map((color, i) => (
            <div
              key={i}
              style={{
                width: 11,
                height: 11,
                background: color,
                borderRadius: 2,
                border: i === 0 ? "1px solid rgba(0,0,0,0.1)" : "none",
              }}
            />
          ))}
          <span className="text-[10px]" style={{ color: "#aaa" }}>
            Banyak
          </span>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto scrollbar-hide mb-4">
        {[null, ...(Object.keys(CATEGORY_LABEL) as ExerciseCategory[])].map((value) => (
          <button
            key={value ?? "all"}
            type="button"
            onClick={() => setCategory(value)}
            aria-pressed={category === value}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition"
            style={{
              background: category === value ? "#C41230" : "rgba(0,0,0,0.05)",
              color: category === value ? "#fff" : "#888",
            }}
          >
            {value ? CATEGORY_LABEL[value] : "All"}
          </button>
        ))}
      </div>

      {/* Scrollable graph – always fills available width; scrolls only when too narrow */}
      <div
        ref={scrollRef}
        className="overflow-x-auto scrollbar-hide"
        style={{ WebkitOverflowScrolling: "touch" } as React.CSSProperties}
      >
        <div
          style={{
            width: "100%",
            minWidth: minTotalW,
            padding: "0 2px 4px 0",
            boxSizing: "border-box",
          }}
        >
          {/* Month labels */}
          <div
            style={{
              display: "flex",
              paddingLeft: DAY_LABEL_W,
              marginBottom: 4,
              gap: GAP,
            }}
          >
            {weeks.map((_, wi) => {
              const pos = monthPositions.find((m) => m.col === wi);
              return (
                <div
                  key={wi}
                  style={{ flex: "1 1 0", minWidth: MIN_CELL, whiteSpace: "nowrap" }}
                >
                  {pos && (
                    <span
                      style={{
                        fontSize: 9,
                        color: "#aaa",
                        fontWeight: 500,
                      }}
                    >
                      {pos.label}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Day labels + grid */}
          <div style={{ display: "flex" }}>
            {/* Day labels – stretch to the same height as the cells */}
            <div
              style={{
                width: DAY_LABEL_W,
                flexShrink: 0,
                display: "flex",
                flexDirection: "column",
                gap: GAP,
                position: "sticky",
                left: 0,
                zIndex: 1,
                background: "#fff",
              }}
            >
              {DAY_LABELS.map((label, i) => (
                <div
                  key={i}
                  style={{
                    flex: "1 1 0",
                    minHeight: 0,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: 9, color: "#bbb" }}>{label}</span>
                </div>
              ))}
            </div>

            {/* Weeks grid – flex columns share the remaining width equally */}
            <div
              style={{
                display: "flex",
                gap: GAP,
                flex: 1,
                minWidth: 0,
              }}
            >
              {weeks.map((week, wi) => (
                <div
                  key={wi}
                  style={{
                    flex: "1 1 0",
                    minWidth: MIN_CELL,
                    display: "flex",
                    flexDirection: "column",
                    gap: GAP,
                  }}
                >
                  {week.map((date, di) => {
                    const key = formatKey(date);
                    const count = heatmapCount(heatmapData, key, category);
                    const isBlaze = count >= BLAZE_THRESHOLD;
                    const color = getColor(count);
                    const isToday = key === today;
                    const isFuture = key > today;
                    const isSelected = key === selectedDate;

                    return (
                      <div
                        key={di}
                        role={isFuture ? undefined : "button"}
                        tabIndex={isFuture ? undefined : 0}
                        aria-label={isFuture ? undefined : `${count} gerakan pada ${key}`}
                        className={isBlaze ? "heatmap-blaze" : undefined}
                        onClick={() => selectDate(key)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            selectDate(key);
                          }
                        }}
                        style={{
                          width: "100%",
                          aspectRatio: "1",
                          boxSizing: "border-box",
                          borderRadius: 2,
                          background: isBlaze ? undefined : color,
                          border: isToday
                            ? "1.5px solid #C41230"
                            : count === 0
                            ? "1px solid rgba(0,0,0,0.08)"
                            : "none",
                          cursor: isFuture || !onSelectDate ? "default" : "pointer",
                          boxShadow: isSelected ? "0 0 0 1.5px #0F0A0B" : undefined,
                          transition: "transform 0.1s",
                          flexShrink: 0,
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLDivElement).style.transform =
                            "scale(1.3)";
                          const rect = e.currentTarget.getBoundingClientRect();
                          setTooltip({
                            date: date.toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            }),
                            count,
                            x: rect.left + rect.width / 2,
                            y: rect.top,
                          });
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLDivElement).style.transform =
                            "scale(1)";
                          setTooltip(null);
                        }}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          style={{
            position: "fixed",
            left: tooltip.x,
            top: tooltip.y - 38,
            transform: "translateX(-50%)",
            background: "#0F0A0B",
            color: "#fff",
            fontSize: 11,
            fontWeight: 500,
            padding: "5px 10px",
            borderRadius: 8,
            pointerEvents: "none",
            zIndex: 9999,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
          }}
        >
          {tooltip.count > 0 ? `${tooltip.count} gerakan` : "Tidak ada"} ·{" "}
          {tooltip.date}
        </div>
      )}
    </div>
  );
}