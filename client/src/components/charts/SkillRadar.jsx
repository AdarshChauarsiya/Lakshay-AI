import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip, { SERIES } from '../ChartTooltip';

export default function SkillRadar({ data }) {
  return (
    <div className="h-56">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="rgb(255 255 255 / 0.08)" />
          <PolarAngleAxis dataKey="category" tick={{ fill: '#94a3b8', fontSize: 11 }} />
          <Tooltip content={<ChartTooltip />} />
          <Radar dataKey="skills" name="Skills detected" stroke={SERIES[0]} strokeWidth={2} fill={SERIES[0]} fillOpacity={0.25} dot={{ r: 3, fill: SERIES[0] }} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
