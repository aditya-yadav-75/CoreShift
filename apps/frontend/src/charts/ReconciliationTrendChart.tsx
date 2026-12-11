import {
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type { TrendPoint } from '../types';

interface Props {
  data: TrendPoint[];
  metricMode: 'matchRate' | 'discrepancyCount';
}

interface CustomLabelProps {
  x?: number | string;
  y?: number | string;
  value?: number | string;
  metricMode: 'matchRate' | 'discrepancyCount';
}

function FloatingPillLabel({ x, y, value, metricMode }: CustomLabelProps) {
  const numX = Number(x ?? 0);
  const numY = Number(y ?? 0);
  if (Number.isNaN(numX) || Number.isNaN(numY)) return null;

  const text = metricMode === 'matchRate' ? `${value}%` : `${value} err`;
  const width = Math.max(34, text.length * 6.5 + 10);

  return (
    <g transform={`translate(${numX}, ${numY - 22})`}>
      <rect
        x={-width / 2}
        y={-10}
        width={width}
        height={20}
        rx={6}
        fill="var(--bg-surface)"
        stroke="var(--border-subtle)"
        strokeWidth={1}
      />
      <text
        x={0}
        y={3}
        textAnchor="middle"
        fill="var(--text-primary)"
        fontSize={10}
        fontWeight={600}
      >
        {text}
      </text>
    </g>
  );
}

export function ReconciliationTrendChart({ data, metricMode }: Props) {
  const { resolvedTheme } = useTheme();
  const dataKey = metricMode === 'matchRate' ? 'matchRate' : 'discrepancyCount';
  const strokeColor = resolvedTheme === 'dark' ? '#F4F4F5' : '#111111';
  const dotStroke = resolvedTheme === 'dark' ? '#181A1F' : '#FFFFFF';
  const accentColor = resolvedTheme === 'dark' ? '#3B82F6' : '#2563EB';

  return (
    <div className="w-full h-[210px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 30, right: 18, left: -18, bottom: 4 }}
        >
          <CartesianGrid
            stroke="var(--chart-grid)"
            strokeDasharray="0"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
            dy={8}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--chart-tick)', fontSize: 11 }}
            domain={metricMode === 'matchRate' ? [80, 102] : [0, 'auto']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
              borderRadius: '12px',
              fontSize: '12px',
              color: 'var(--text-primary)',
              boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
            }}
            itemStyle={{ color: 'var(--text-primary)' }}
            labelStyle={{ color: 'var(--text-secondary)' }}
            formatter={(val: number) =>
              metricMode === 'matchRate' ? [`${val}%`, 'Parity Rate'] : [val, 'Discrepancies']
            }
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            isAnimationActive={false}
            stroke={strokeColor}
            strokeWidth={2.2}
            dot={{
              r: 4,
              fill: strokeColor,
              stroke: dotStroke,
              strokeWidth: 2,
            }}
            activeDot={{
              r: 5.5,
              fill: accentColor,
              stroke: dotStroke,
              strokeWidth: 2,
            }}
          >
            <LabelList
              dataKey={dataKey}
              content={(props) => (
                <FloatingPillLabel
                  x={props.x}
                  y={props.y}
                  value={props.value}
                  metricMode={metricMode}
                />
              )}
            />
          </Line>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
