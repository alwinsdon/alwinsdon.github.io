import React from "react";

type Box = { x: number; y: number; w: number; title: string; lines: string[]; accent?: boolean };

const H = 76;

function Block({ x, y, w, title, lines, accent }: Box) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={H} rx={10} className={accent ? "part part-accent" : "part"} />
      <text x={x + w / 2} y={y + 26} textAnchor="middle" className="part-title">{title}</text>
      {lines.map((line, i) => (
        <text key={line} x={x + w / 2} y={y + 46 + i * 16} textAnchor="middle" className="muted-label">{line}</text>
      ))}
    </g>
  );
}

function Arrow({ d, dashed }: { d: string; dashed?: boolean }) {
  return <path d={d} className={dashed ? "arrow arrow-dashed" : "arrow"} markerEnd="url(#arrowhead)" />;
}

// top lane: design and training on the PC; bottom lane: the 60 Hz loop on the ESP32
const train: Box[] = [
  { x: 30, y: 80, w: 160, title: "SolidWorks CAD", lines: ["design + FEA", "URDF export"] },
  { x: 220, y: 80, w: 160, title: "Isaac Sim", lines: ["URDF → USD", "rod zeroed upright"] },
  { x: 410, y: 80, w: 190, title: "Isaac Lab env", lines: ["4,096 pendulums, 240 Hz", "stepper + delay model"], accent: true },
  { x: 630, y: 80, w: 160, title: "PPO (RSL-RL)", lines: ["MLP 6 → 64 → 64 → 1", "600 iterations"] },
  { x: 820, y: 80, w: 150, title: "Export to C", lines: ["policy_weights.h", "checked to 1e-6"] },
];

const loop: Box[] = [
  { x: 30, y: 300, w: 170, title: "Encoder", lines: ["LPD3806, 2400 counts", "pendulum angle"] },
  { x: 230, y: 300, w: 190, title: "Observations (6)", lines: ["θ, θ̇, arm steps, speed", "+ last 2 actions"] },
  { x: 450, y: 300, w: 170, title: "Policy on ESP32", lines: ["~1 ms per step", "of a 16.7 ms budget"], accent: true },
  { x: 650, y: 300, w: 160, title: "Accel → speed", lines: ["±40 rad/s², ≤7 rad/s", "integrated in firmware"] },
  { x: 840, y: 300, w: 130, title: "Step timer", lines: ["20 kHz", "→ A4988"] },
];

function ArchitectureDiagram() {
  return (
    <figure className="diagram">
      <div className="diagram-scroll">
        <svg viewBox="0 0 1000 525" role="img" aria-label="System architecture: CAD to Isaac Lab training to exported C policy, and the 60 Hz control loop on the ESP32">
          <defs>
            <marker id="arrowhead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className="arrowhead" />
            </marker>
          </defs>

          <text x={30} y={56} className="lane-title">Design and training · PC</text>
          {train.map((b) => <Block key={b.title} {...b} />)}
          {train.slice(0, -1).map((b, i) => (
            <Arrow key={b.title} d={`M${b.x + b.w} ${b.y + H / 2}H${train[i + 1].x - 2}`} />
          ))}

          {/* the exported weights are compiled into the firmware */}
          <Arrow d={`M895 ${80 + H}V230H535V298`} />
          <text x={710} y={222} textAnchor="middle" className="muted-label">compiled into the firmware</text>

          <text x={30} y={276} className="lane-title">Control loop · Arduino Nano ESP32 at 60 Hz</text>
          {loop.map((b) => <Block key={b.title} {...b} />)}
          {loop.slice(0, -1).map((b, i) => (
            <Arrow key={b.title} d={`M${b.x + b.w} ${b.y + H / 2}H${loop[i + 1].x - 2}`} />
          ))}

          {/* physical return path */}
          <Arrow d={`M905 ${300 + H}V440H115V${300 + H + 2}`} />
          <rect x={385} y={425} width={250} height={30} rx={15} className="pill" />
          <text x={510} y={445} textAnchor="middle" className="pin-label">stepper turns the arm → pendulum moves</text>

          {/* measured limits feed back into training */}
          <Arrow d="M560 500H12V22H505V78" dashed />
          <text x={572} y={504} className="muted-label">hardware test measured the motor's real limits → retrained</text>
        </svg>
      </div>
      <figcaption className="section-caption">
        Everything the policy sees on the robot is computed exactly as in training: same 6 inputs, same 60 Hz rate,
        same acceleration-to-steps integration.
      </figcaption>
    </figure>
  );
}

export default ArchitectureDiagram;
