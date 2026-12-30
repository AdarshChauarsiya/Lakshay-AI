import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import ChartTooltip, { axisProps, gridProps } from '../ChartTooltip';

/** Single-series 0–100 trend. Lazy-loaded so recharts stays off the critical path. */
export default function TrendArea({ data, color, name, id }) {
  return (
    <div className="h-56">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ left: -20, right: 8, top: 8 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.35} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="name" {...axisProps} />
          <YAxis domain={[0, 100]} {...axisProps} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(255 255 255 / 0.15)' }} />
          <Area type="monotone" dataKey="score" name={name} stroke={color} strokeWidth={2} fill={`url(#${id})`} dot={{ r: 4, strokeWidth: 2, fill: '#11131c' }} activeDot={{ r: 6 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
