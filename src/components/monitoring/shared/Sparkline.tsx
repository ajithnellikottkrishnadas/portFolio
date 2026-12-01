import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  Tooltip
} from "recharts";

interface SparklineProps {
  data: {
    time: string;
    value: number;
  }[];
}

export default function Sparkline({
  data,
}: SparklineProps) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data}>
        <XAxis
          dataKey="time"
          tick={{ fill: "#94a3b8" }}
        />

        <Tooltip
          contentStyle={{
            background: "#0f172a",
            border: "1px solid #334155",
            color: "#fff",
          }}
        />

        <Area
          type="monotone"
          dataKey="value"
          stroke="#38bdf8"
          fill="#38bdf8"
          fillOpacity={0.2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}