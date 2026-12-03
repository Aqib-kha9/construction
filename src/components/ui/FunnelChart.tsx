import React from 'react';

export interface FunnelStage {
  label: string;
  count: number;
  percent: number;
}

interface FunnelChartProps {
  stages: FunnelStage[];
}

/**
 * Multi-layered smooth sky-blue area funnel chart with percentage pills.
 */
export const FunnelChart: React.FC<FunnelChartProps> = ({ stages }) => {
  const width = 700;
  const height = 220;
  const centerY = 124;
  const xs = [95, 265, 435, 605];

  const safeStages = stages.slice(0, 4);
  const radii = safeStages.map((s) => Math.max(12, (Math.min(100, Math.max(8, s.percent)) / 100) * 68));

  const buildBandPath = (scale: number) => {
    const r = radii.map((val) => val * scale);
    const startX = 20;
    const endX = 680;
    const rStart = r[0] * 1.06;
    const rEnd = Math.max(4, r[3] * 0.48);

    const topPoints = [
      [startX, centerY - rStart],
      [xs[0], centerY - r[0]],
      [xs[1], centerY - r[1]],
      [xs[2], centerY - r[2]],
      [xs[3], centerY - r[3]],
      [endX, centerY - rEnd],
    ];
    const botPoints = [
      [endX, centerY + rEnd],
      [xs[3], centerY + r[3]],
      [xs[2], centerY + r[2]],
      [xs[1], centerY + r[1]],
      [xs[0], centerY + r[0]],
      [startX, centerY + rStart],
    ];

    const smoothCurve = (pts: number[][], move: boolean) => {
      let d = move ? `M ${pts[0][0]} ${pts[0][1]}` : `L ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[i + 1];
        const cx = (x0 + x1) / 2;
        d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
      }
      return d;
    };

    return `${smoothCurve(topPoints, true)} ${smoothCurve(botPoints, false)} Z`;
  };

  return (
    <div className="w-full select-none">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[200px] overflow-visible">
        <defs>
          <linearGradient id="softutionBlueOuter" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#BCE0FD" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#D6ECFE" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="softutionBlueMid" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6DB6F4" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#8EC8F8" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="softutionBlueCore" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2684E0" />
            <stop offset="65%" stopColor="#459CEE" />
            <stop offset="100%" stopColor="#6DB6F4" />
          </linearGradient>
        </defs>

        {/* Stage headers + vertical dashed guides */}
        {safeStages.map((stage, i) => (
          <g key={stage.label}>
            <text
              x={xs[i]}
              y={18}
              textAnchor="middle"
              className="fill-[#1A120F]/65 text-[12px] font-medium"
            >
              {stage.label} ({stage.count})
            </text>
            <line
              x1={xs[i]}
              y1={30}
              x2={xs[i]}
              y2={208}
              stroke="#1A120F"
              strokeOpacity="0.12"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          </g>
        ))}

        {/* Layered wave ribbons */}
        <path d={buildBandPath(1.26)} fill="url(#softutionBlueOuter)" />
        <path d={buildBandPath(0.95)} fill="url(#softutionBlueMid)" />
        <path d={buildBandPath(0.66)} fill="url(#softutionBlueCore)" />

        {/* White pill percentage badges */}
        {safeStages.map((stage, i) => (
          <g key={`pill-${stage.label}`} transform={`translate(${xs[i]}, ${centerY})`}>
            <rect
              x={-26}
              y={-13}
              width={52}
              height={26}
              rx={13}
              fill="#FFFFFF"
              filter="drop-shadow(0 2px 6px rgba(26,18,15,0.12))"
            />
            <text
              x={0}
              y={4.5}
              textAnchor="middle"
              className="fill-[#1A120F] text-[12px] font-bold"
            >
              {stage.percent}%
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};
