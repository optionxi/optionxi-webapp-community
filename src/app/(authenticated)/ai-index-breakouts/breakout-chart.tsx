"use client";

import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatTime, type Group } from "./data";

export default function BreakoutChart({ candles, breakouts }: Pick<Group, "candles" | "breakouts">) {
  if (!candles.length) {
    return <p className="p-8 text-center text-sm text-muted-foreground">No price data for this day.</p>;
  }
  const color = candles[candles.length - 1].close >= candles[0].close ? "#10b981" : "#f43f5e";

  return (
    <div className="h-64 text-muted-foreground">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={candles} margin={{ top: 20, right: 12, left: 12 }}>
          <XAxis dataKey="at" tickFormatter={formatTime} minTickGap={48} tickLine={false}
            axisLine={false} tick={{ fill: "currentColor", fontSize: 11 }} />
          <YAxis domain={["auto", "auto"]} hide />
          <Tooltip content={({ active, payload }) =>
            active && payload?.length ? (
              <div className="rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground">
                {formatTime(payload[0].payload.at)}: <strong>{payload[0].payload.close.toFixed(2)}</strong>
              </div>
            ) : null
          } />
          {breakouts.map((b, i) => (
            <ReferenceLine key={b.id} x={b.at} stroke={b.up ? "#10b981" : "#f43f5e"} strokeDasharray="3 3"
              label={{ value: i + 1, position: "top", fill: b.up ? "#10b981" : "#f43f5e", fontSize: 11 }} />
          ))}
          <Area dataKey="close" type="monotone" stroke={color} strokeWidth={2} fill={color}
            fillOpacity={0.1} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}