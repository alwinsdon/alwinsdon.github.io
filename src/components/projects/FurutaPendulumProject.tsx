import React, { Suspense, lazy } from "react";
import ProjectDetail, { ProjectImage } from "./ProjectDetail";
import ArchitectureDiagram from "./furuta/ArchitectureDiagram";
import DelayChart from "./furuta/DelayChart";
import WiringSchematic from "./furuta/WiringSchematic";
import '../../assets/styles/Furuta.scss';

import imgIsaacLab from '../../assets/images/projects/furuta/FRP-isaac-lab-training.jpeg';
import imgMotorLimits from '../../assets/images/projects/furuta/FRP-hardware-test-motor-limits.jpeg';
import imgWiring from '../../assets/images/projects/furuta/FRP-electrical-wiring.jpeg';
import imgFEAStress from '../../assets/images/projects/furuta/FRP-FEA-stress.jpeg';
import imgFEADisplacement from '../../assets/images/projects/furuta/FRP-FEA-displacement.jpeg';

import vidDemo from '../../assets/images/projects/furuta/FRP-demo.mp4';
import vidFEA from '../../assets/images/projects/furuta/FRP-FEA-simulation.mp4';

// three.js is large, so the viewer loads in its own chunk
const CadViewer = lazy(() => import("./furuta/CadViewer"));

const PARTS = [
  ["Controller", "Arduino Nano ESP32 (ESP32-S3)", "Runs the policy at 60 Hz, generates step pulses"],
  ["Motor driver", "A4988, 1/8 microstepping", "1600 steps/rev, current limit 0.8 A"],
  ["Motor", "NEMA 17 stepper (HEM-17D3007)", "Drives the arm directly, 0.25 N·m holding"],
  ["Sensor", "LPD3806-600BM rotary encoder", "Pendulum angle, 2400 counts/rev (0.15°)"],
  ["Power", "12 V supply, 100 µF bulk capacitor", "Motor and encoder power"],
];

function FurutaPendulumProject() {
  const images: ProjectImage[] = [
    { src: vidDemo, caption: "The policy balancing the real pendulum on the ESP32.", type: 'video' },
    { src: imgIsaacLab, caption: "Policy replay in Isaac Lab. Training ran 4,096 pendulums in parallel." },
    { src: imgMotorLimits, caption: "My browser-based hardware test, mapping where the stepper starts skipping steps." },
    { src: imgWiring, caption: "Nano ESP32 and A4988 on the breadboard." },
    { src: imgFEAStress, caption: "SolidWorks SimulationXpress: von Mises stress on the PLA part (min FOS 18.2)." },
    { src: imgFEADisplacement, caption: "FEA displacement: 0.18 mm peak deflection." },
    { src: vidFEA, caption: "FEA deformation animation.", type: 'video' }
  ];

  return (
    <ProjectDetail
      title="Reinforcement Learning Furuta Pendulum"
      timeline="2026 — Present"
      background="A rotary inverted pendulum balanced by a neural network trained only in simulation."
      description="I designed a Furuta pendulum in SolidWorks, trained a PPO policy to balance it in NVIDIA Isaac Lab, and run that policy at 60 Hz on an Arduino Nano ESP32 driving a NEMA 17 stepper. The simulation models the hardware's limits: stepper torque, lost steps, encoder resolution and motor delay."
      technologies={[
        "Isaac Lab",
        "Isaac Sim",
        "PPO (RSL-RL)",
        "PyTorch",
        "Python",
        "C++",
        "ESP32",
        "Stepper Motor (A4988)",
        "Rotary Encoder",
        "SolidWorks",
        "FEA",
        "URDF"
      ]}
      features={[
        "Trained four PPO tasks in Isaac Lab, from ideal physics up to a stepper-motor model with randomized friction, mass, pushes and delay",
        "Found that a 33 ms motor delay dropped success to 0%, and fixed it by giving the policy its last 2 actions",
        "The stepper-model policy survives 99.7% of randomized 10 s episodes in simulation",
        "Exported the network to C: it matches PyTorch to 1e-6 and runs in about 1 ms of each 16.7 ms control step",
        "Measured the real motor's limits with a hardware test I wrote, then retrained within them",
        "Balanced the real pendulum for up to 11.2 s"
      ]}
      images={images}
      githubLink="https://github.com/alwinsdon"
    >
      <section className="furuta-section">
        <h2>CAD model</h2>
        <Suspense fallback={<div className="cad-canvas cad-placeholder">Loading 3D viewer…</div>}>
          <CadViewer />
        </Suspense>
      </section>

      <section className="furuta-section">
        <h2>System overview</h2>
        <p>
          I train in simulation, export the weights to C, and run the same network on the ESP32. When the real
          motor turned out weaker than modeled, its measured limits went back into the simulation.
        </p>
        <ArchitectureDiagram />
      </section>

      <section className="furuta-section">
        <h2>The 33 ms motor delay</h2>
        <p>
          The policy runs at 60 Hz, so one control step is 16.7 ms. To model a real motor, the simulation can delay
          each command by up to 2 steps. My robust policy, trained with every randomization on, stalled at about 60%
          survival. I tested each randomization on its own over 2,048 simulated pendulums, and only one mattered:
        </p>
        <DelayChart />
        <h3>Why</h3>
        <p>
          With a 2-step delay, two commands are always still on their way to the motor. The policy saw the angles
          and speeds but not those pending commands, so it couldn't predict what the arm was about to do. More
          training doesn't help when the information isn't in the inputs.
        </p>
        <h3>Fix</h3>
        <p>
          I added the last 2 actions to the observation, one per step of delay (4 inputs to 6). Survival at 33 ms
          went from 0% to 100%.
        </p>
        <h3>On the hardware</h3>
        <p>
          The stepper policy was trained with up to 17 ms of delay and survives only 0.7% of episodes at 33 ms, so
          the firmware has to close the loop within one step. Inference takes about 1 ms on the ESP32, and the
          firmware builds the same 6 inputs the policy was trained on.
        </p>
      </section>

      <section className="furuta-section">
        <h2>Electronics</h2>
        <WiringSchematic />
        <div className="parts-table-wrap">
          <table className="parts-table">
            <thead>
              <tr><th>Role</th><th>Part</th><th>Notes</th></tr>
            </thead>
            <tbody>
              {PARTS.map(([role, part, notes]) => (
                <tr key={role}><td>{role}</td><td>{part}</td><td>{notes}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="furuta-section">
        <h2>Other problems I ran into</h2>
        <ul className="results-list">
          <li>
            The stepper was much weaker than its spec. The arm skipped steps at 75 rad/s², roughly a tenth of the
            torque I had modeled, so I wrote a test page to map where it slips and retrained at 40 rad/s² and 7 rad/s.
          </li>
          <li>
            The encoder zeroes at power-up with the pendulum hanging, but shaft friction held it 2.2° off vertical, and
            on the first real test the arm slowly drifted to its limit. I'm now testing a policy trained with a random
            ±3° zero error.
          </li>
          <li>
            The CAD export had the rod leaning 23.35°, so I rotated it in the URDF to make 0 rad upright.
          </li>
        </ul>
      </section>
    </ProjectDetail>
  );
}

export default FurutaPendulumProject;
