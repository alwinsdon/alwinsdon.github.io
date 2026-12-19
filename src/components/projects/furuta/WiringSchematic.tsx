import React from "react";

// Wiring from firmware/README.md: Arduino Nano ESP32, A4988 (1/8 step), HEM-17D3007 stepper,
// LPD3806-600BM encoder with 4.7 kΩ pull-ups to 3.3 V, 12 V supply.
type Net = "v12" | "v33" | "gnd" | "sig" | "coil";

function Wire({ d, net }: { d: string; net: Net }) {
  return <path d={d} className={`w w-${net}`} />;
}

function Gnd({ x, y }: { x: number; y: number }) {
  return (
    <g className="w w-gnd">
      <path d={`M${x} ${y}v8M${x - 9} ${y + 8}h18M${x - 6} ${y + 12}h12M${x - 3} ${y + 16}h6`} />
    </g>
  );
}

// net label: a tag whose edge touches (x, y)
function Tag({ x, y, label, net, side }: { x: number; y: number; label: string; net: Net; side: "left" | "right" | "up" | "down" }) {
  const w = label.length * 7.5 + 12;
  const h = 18;
  const rx = side === "left" ? x - w : side === "right" ? x : x - w / 2;
  const ry = side === "up" ? y - h : side === "down" ? y : y - h / 2;
  return (
    <g>
      <rect x={rx} y={ry} width={w} height={h} rx={4} className={`tag tag-${net}`} />
      <text x={rx + w / 2} y={ry + 13} textAnchor="middle" className="tag-text">{label}</text>
    </g>
  );
}

function Resistor({ x, y1, y2, label }: { x: number; y1: number; y2: number; label: string }) {
  const dir = Math.sign(y2 - y1);
  const mid = (y1 + y2) / 2;
  const z = 4 * dir;
  const d = `M${x} ${y1}V${mid - 3 * z}l6 ${z / 2}l-12 ${z}l12 ${z}l-12 ${z}l12 ${z}l-6 ${z / 2}V${y2}`;
  return (
    <g>
      <path d={d} className="w w-v33" />
      <text x={x + 12} y={mid + 4} className="pin-label">{label}</text>
    </g>
  );
}

function Pin({ x, y, label, anchor }: { x: number; y: number; label: string; anchor: "start" | "end" }) {
  return <text x={x} y={y + 4} textAnchor={anchor} className="pin-label">{label}</text>;
}

function Dot({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r={3.5} className="node" />;
}

function WiringSchematic() {
  return (
    <figure className="diagram">
      <div className="diagram-scroll">
        <svg viewBox="0 0 980 630" role="img" aria-label="Wiring schematic: 12 V supply, A4988 stepper driver, Arduino Nano ESP32, NEMA 17 stepper and LPD3806 encoder">
          {/* legend */}
          <g className="legend">
            {([["v12", "+12 V"], ["v33", "3.3 V"], ["gnd", "Ground"], ["sig", "Signal"], ["coil", "Motor coil"]] as [Net, string][]).map(([net, label], i) => (
              <g key={net} transform={`translate(${40 + i * 110}, 30)`}>
                <path d="M0 0h26" className={`w w-${net}`} />
                <text x={34} y={4} className="pin-label">{label}</text>
              </g>
            ))}
            <text x={40} y={60} className="muted-label">Tags with the same name are the same net. All grounds are common.</text>
          </g>

          {/* 12 V supply */}
          <rect x={760} y={20} width={170} height={70} rx={10} className="part" />
          <text x={845} y={50} textAnchor="middle" className="part-title">12 V supply</text>
          <text x={845} y={70} textAnchor="middle" className="muted-label">≥ 2 A</text>
          <Wire d="M760 40H730" net="v12" />
          <Tag x={730} y={40} label="+12V" net="v12" side="left" />
          <Wire d="M760 72H735" net="gnd" />
          <Gnd x={735} y={72} />
          <Pin x={768} y={40} label="+" anchor="start" />
          <Pin x={768} y={72} label="−" anchor="start" />

          {/* Arduino Nano ESP32 */}
          <rect x={40} y={140} width={190} height={300} rx={10} className="part" />
          <text x={135} y={166} textAnchor="middle" className="part-title">Arduino Nano ESP32</text>
          {[
            [190, "3V3"], [220, "GND"], [270, "D2 · GPIO 5"], [300, "D3 · GPIO 6"],
            [330, "D4 · GPIO 7"], [380, "D5 · GPIO 8"], [410, "D6 · GPIO 9"],
          ].map(([y, label]) => <Pin key={label as string} x={222} y={y as number} label={label as string} anchor="end" />)}
          <text x={135} y={462} textAnchor="middle" className="muted-label">USB-C to PC: power + serial</text>

          {/* A4988 */}
          <rect x={430} y={140} width={200} height={300} rx={10} className="part" />
          <text x={530} y={166} textAnchor="middle" className="part-title">A4988 driver</text>
          {[
            [190, "VDD"], [220, "GND"], [270, "STEP"], [300, "DIR"], [330, "EN"],
            [365, "MS1"], [385, "MS2"], [405, "MS3"],
          ].map(([y, label]) => <Pin key={label as string} x={438} y={y as number} label={label as string} anchor="start" />)}
          {[
            [180, "VMOT"], [210, "GND"], [280, "1A"], [305, "1B"], [360, "2A"], [385, "2B"],
          ].map(([y, label]) => <Pin key={`r${label}`} x={622} y={y as number} label={label as string} anchor="end" />)}
          <text x={545} y={410} textAnchor="middle" className="muted-label">RESET ↔ SLEEP</text>
          <text x={545} y={426} textAnchor="middle" className="muted-label">1/8 step · 0.8 A limit</text>

          {/* Nano -> A4988 */}
          <Wire d="M230 190H430" net="v33" />
          <Wire d="M230 220H430" net="gnd" />
          <Wire d="M230 270H430" net="sig" />
          <Wire d="M230 300H430" net="sig" />
          <Wire d="M230 330H430" net="sig" />
          <text x={330} y={264} textAnchor="middle" className="muted-label">step pulses (20 kHz timer)</text>

          {/* microstep select */}
          <Wire d="M430 365H405M405 365V385M430 385H405" net="v33" />
          <Dot x={405} y={385} />
          <Wire d="M405 365H392" net="v33" />
          <Tag x={392} y={365} label="3V3" net="v33" side="left" />
          <Wire d="M430 405H415" net="gnd" />
          <Gnd x={415} y={405} />

          {/* motor power + bulk capacitor */}
          <Wire d="M630 180H720" net="v12" />
          <Tag x={720} y={180} label="+12V" net="v12" side="right" />
          <Wire d="M630 210H720" net="gnd" />
          <Gnd x={720} y={210} />
          <Dot x={680} y={180} />
          <Dot x={680} y={210} />
          <path d="M680 180V191M671 191h18M671 199h18M680 199V210" className="w w-v12" />
          <text x={664} y={200} textAnchor="end" className="pin-label">100 µF</text>

          {/* stepper */}
          <rect x={770} y={255} width={170} height={160} rx={10} className="part" />
          <circle cx={855} cy={320} r={30} className="motor-icon" />
          <text x={855} y={326} textAnchor="middle" className="part-title">M</text>
          <text x={855} y={375} textAnchor="middle" className="part-title">NEMA 17 stepper</text>
          <text x={855} y={393} textAnchor="middle" className="muted-label">HEM-17D3007, bipolar</text>
          <text x={855} y={408} textAnchor="middle" className="muted-label">center taps unconnected</text>
          <Wire d="M630 280H770" net="coil" />
          <Wire d="M630 305H770" net="coil" />
          <Wire d="M630 360H770" net="coil" />
          <Wire d="M630 385H770" net="coil" />
          <text x={700} y={274} textAnchor="middle" className="muted-label">coil A</text>
          <text x={700} y={354} textAnchor="middle" className="muted-label">coil B</text>

          {/* encoder signals with pull-ups */}
          <Wire d="M230 380H300V515H580" net="sig" />
          <Wire d="M230 410H280V560H580" net="sig" />
          <Dot x={420} y={515} />
          <Resistor x={420} y1={515} y2={470} label="4.7 kΩ" />
          <Tag x={420} y={470} label="3V3" net="v33" side="up" />
          <Dot x={480} y={560} />
          <Resistor x={480} y1={560} y2={598} label="4.7 kΩ" />
          <Tag x={480} y={598} label="3V3" net="v33" side="down" />
          <text x={360} y={509} textAnchor="middle" className="muted-label">A (green)</text>
          <text x={360} y={554} textAnchor="middle" className="muted-label">B (white)</text>

          {/* encoder */}
          <rect x={580} y={490} width={200} height={95} rx={10} className="part" />
          <text x={680} y={540} textAnchor="middle" className="part-title">LPD3806 encoder</text>
          <text x={680} y={558} textAnchor="middle" className="muted-label">2400 counts/rev</text>
          <Pin x={588} y={515} label="A" anchor="start" />
          <Pin x={588} y={560} label="B" anchor="start" />
          <Pin x={772} y={515} label="VCC" anchor="end" />
          <Pin x={772} y={560} label="GND" anchor="end" />
          <Wire d="M780 515H810" net="v12" />
          <Tag x={810} y={515} label="+12V" net="v12" side="right" />
          <Wire d="M780 560H810" net="gnd" />
          <Gnd x={810} y={560} />
          <text x={680} y={575} textAnchor="middle" className="muted-label">open-collector outputs</text>
        </svg>
      </div>
      <figcaption className="section-caption">
        Pull-ups go to 3.3 V, never 12 V: the encoder outputs are open-collector and the ESP32 pins are 3.3 V only.
      </figcaption>
    </figure>
  );
}

export default WiringSchematic;
