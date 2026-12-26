"use client";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { short } from "@/lib/model";
export default function Chart({
  groups,
}: {
  groups: { value: number; name: string; fill: string }[];
}) {
  return (
    <div style={{ width: "100%", height: 260, minWidth: 0 }}>
      <ResponsiveContainer>
        <BarChart data={groups} layout="vertical">
          <XAxis type="number" hide />
          <YAxis
            type="category"
            axisLine={false}
            tickLine={false}
            dataKey="name"
            width={110}
            tick={{ fontSize: 13 }}
          />
          <Tooltip formatter={(v) => short(Number(v))} />
          <Bar dataKey="value" radius={[0, 5, 5, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
