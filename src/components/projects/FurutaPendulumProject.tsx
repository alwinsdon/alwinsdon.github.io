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
    { src: vidDemo, caption: "First real-world balance test: the RL policy running on the ESP32.", type: 'video' },
    { src: imgIsaacLab, caption: "PPO policy replay in Isaac Lab (training ran 4,096 pendulums in parallel)." },
    { src: imgMotorLimits, caption: "Browser-based hardware test mapping the stepper's real speed and acceleration limits." },
    { src: imgWiring, caption: "Arduino Nano ESP32 and A4988 stepper driver wiring." },
    { src: imgFEAStress, caption: "SolidWorks SimulationXpress: von Mises stress on the PLA part (min FOS 18.2)." },
    { src: imgFEADisplacement, caption: "FEA displacement: 0.18 mm peak deflection." },
    { src: vidFEA, caption: "FEA deformation animation.", type: 'video' }
  ];

  return (
    <ProjectDetail
      title="Reinforcement Learning Furuta Pendulum"
      timeline="2026 — Present"
      background="Can a policy trained entirely in simulation balance a real, low-cost rotary pendulum? A sim-to-real study in reinforcement learning."
      description="Rotary inverted (Furuta) pendulum designed in SolidWorks and balanced by a PPO policy trained in NVIDIA Isaac Lab, then exported to C and run at 60 Hz on an Arduino Nano ESP32 driving a NEMA 17 stepper. The simulation models the real hardware: stepper torque limits, lost steps, encoder resolution, motor delay, and randomized physics."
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
        "Trained four PPO tasks in Isaac Lab, from ideal physics up to a full stepper-motor model with domain randomization",
        "Found motor delay to be the key sim-to-real gap: a 33 ms delay dropped success to 0%, and giving the policy its last 2 actions brought it back to 100%",
        "Final hardware-model policy survives 99.7% of randomized 10 s episodes, and 99.3% with pushes 3× more often than in training",
        "Exported the network to C for the ESP32: outputs match PyTorch to 1e-6, and inference takes about 1 ms of each 16.7 ms control step",
        "Measured the real motor's limits (~50 rad/s², 9 rad/s) with a custom hardware test and retrained the policy within them",
        "First real-world balance held for up to 11.2 s; an encoder zero-offset fix and swing-up are next"
      ]}
      images={images}
      githubLink="https://github.com/alwinsdon"
    >
      <section className="furuta-section">
        <h2>Explore the CAD model</h2>
        <Suspense fallback={<div className="cad-canvas cad-placeholder">Loading 3D viewer…</div>}>
          <CadViewer />
        </Suspense>
      </section>

      <section className="furuta-section">
        <h2>How it fits together</h2>
        <p>
          The pendulum goes from CAD to a simulated robot to a trained policy, and the same policy runs unchanged
          on the microcontroller. Measurements from the real hardware feed back into the simulation.
        </p>
        <ArchitectureDiagram />
      </section>

      <section className="furuta-section">
        <h2>The 33 ms delay: finding the sim-to-real gap</h2>
        <p>
          The policy acts at 60 Hz, so one control step is 16.7 ms. On real hardware a command doesn't reach the
          motor instantly, so the simulation delays each command by 0, 1 or 2 steps. A policy trained with every
          real-world effect randomized at once plateaued at about 60% survival. Instead of tuning blindly, I tested
          each effect on its own over 2,048 simulated pendulums:
        </p>
        <DelayChart />
        <h3>Why it failed</h3>
        <p>
          With a 2-step delay there are always two commands sent but not yet applied. The policy only saw the
          pendulum and arm angles and speeds, so two moments that looked identical could have opposite commands about
          to land. It was steering a car whose wheel responds late, without remembering which way it had just turned
          it. More training can't fix that, because the information isn't in the inputs.
        </p>
        <h3>The fix</h3>
        <p>
          I added the policy's last 2 actions to its inputs (4 → 6), one for each step of maximum delay. Now it knows
          every command still in flight, and survival at 33 ms went from <strong>0% to 100%</strong>.
        </p>
        <h3>What it meant for the hardware</h3>
        <p>
          The hardware policy, trained for delays up to 17 ms, survives only 0.7% of episodes at 33 ms. So the real
          loop has to close within one control step. On the ESP32 the network takes about 1 ms of the 16.7 ms budget
          with no loop overruns, and the firmware builds the same 6 inputs the policy saw in training.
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
        <h2>Engineering challenges</h2>
        <ul className="results-list">
          <li><strong>Motor delay.</strong> A 33 ms delay made every policy fail; feeding back the last 2 actions fixed it (above).</li>
          <li><strong>A weaker motor than its specs.</strong> The real arm skipped steps at 75 rad/s², about a tenth of the modeled torque. A browser-based test mapped the safe speed and acceleration, and the policy was retrained within them (40 rad/s², 7 rad/s).</li>
          <li><strong>Encoder zero offset.</strong> The encoder zeroes with the pendulum hanging, but shaft friction held it 2.2° off vertical, and the arm slowly walked to its limit. The policy was retrained with a randomized ±3° zero error.</li>
          <li><strong>CAD to simulation.</strong> The CAD pose had the rod leaning 23.35°, so the URDF rotates it so 0 rad is exactly upright.</li>
        </ul>
      </section>
    </ProjectDetail>
  );
}

export default FurutaPendulumProject;
