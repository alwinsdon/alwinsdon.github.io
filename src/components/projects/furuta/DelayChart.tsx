import React, { useState } from "react";

// eval_furuta.py, 2048 environments, 10 s episodes (robust policy, then the past-actions policy)
const ROWS = [
  { label: "Random pushes only", value: 100, detail: "Robust policy, kicks of 0.3-1.5 rad/s every ~3 s" },
  { label: "Motor strength ±15% only", value: 100, detail: "Robust policy" },
  { label: "Arm friction only", value: 100, detail: "Robust policy, 0-0.02 N·m" },
  { label: "Sensor noise only", value: 100, detail: "Robust policy" },
  { label: "17 ms motor delay", value: 99.9, detail: "Robust policy, 1 control step" },
  { label: "33 ms motor delay", value: 0, detail: "Robust policy, 2 control steps: falls in 0.45 s on average" },
  { label: "33 ms delay + last 2 actions as input", value: 100, detail: "Past-actions policy (6 inputs)", fix: true },
];

function DelayChart() {
  const [hover, setHover] = useState<number | null>(null);

  return (
    <figure className="delay-chart" aria-label="Survival rate by test condition">
      <figcaption className="chart-title">Episodes surviving 10 s, one effect at a time</figcaption>
      <div className="chart-rows">
        {ROWS.map((row, i) => (
          <div
            key={row.label}
            className={`chart-row${row.fix ? " chart-row-fix" : ""}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            tabIndex={0}
          >
            <span className="chart-label">{row.label}</span>
            <span className="chart-track">
              {row.value > 0 && <span className="chart-bar" style={{ width: `${row.value}%` }} />}
              <span className="chart-value">{row.value}%</span>
            </span>
            {hover === i && (
              <span className="chart-tooltip" role="tooltip">
                <strong>{row.value}%</strong> survive · {row.detail}
              </span>
            )}
          </div>
        ))}
      </div>
    </figure>
  );
}

export default DelayChart;
