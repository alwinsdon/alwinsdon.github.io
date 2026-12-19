import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";

// Meshes and joint transforms come straight from the SolidWorks URDF export
// (furuta_pendulum.urdf): base -> arm_joint (axis y) -> Shaft -> pendulum_joint (axis z) -> Tip.
const MODEL_URL = `${process.env.PUBLIC_URL}/models/furuta`;

type Mode = "balance" | "manual";

// URDF rpy is fixed-axis X, then Y, then Z, which is three.js Euler order "ZYX"
function urdfOrigin(xyz: [number, number, number], rpy: [number, number, number]) {
  const g = new THREE.Group();
  g.position.set(...xyz);
  g.rotation.set(rpy[0], rpy[1], rpy[2], "ZYX");
  return g;
}

function CadViewer() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("balance");
  const [armDeg, setArmDeg] = useState(0);
  const [pendDeg, setPendDeg] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [loaded, setLoaded] = useState(false);

  // the render loop reads these through refs so the scene is built once
  const modeRef = useRef(mode);
  const anglesRef = useRef({ arm: 0, pend: 0 });
  const controlsRef = useRef<OrbitControls | null>(null);
  modeRef.current = mode;
  anglesRef.current = { arm: (armDeg * Math.PI) / 180, pend: (pendDeg * Math.PI) / 180 };

  useEffect(() => {
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, mount.clientWidth / mount.clientHeight, 0.01, 10);
    camera.up.set(0, 0, 1); // URDF is Z-up
    camera.position.set(0.55, -0.55, 0.42);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0.2);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;
    controls.minDistance = 0.25;
    controls.maxDistance = 1.6;
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1a2e, 1.4));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(1, -1, 2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x8b5cf6, 1.2);
    rim.position.set(-1, 1, 0.5);
    scene.add(rim);

    const grid = new THREE.GridHelper(0.8, 16, 0x3b3f58, 0x24273a);
    grid.rotation.x = Math.PI / 2; // GridHelper lies in XZ; turn it into the XY floor
    scene.add(grid);

    // kinematic chain
    const base = new THREE.Group();
    const armOrigin = urdfOrigin([-3.1524e-5, -4.9462e-5, 0.2095], [1.5708, 0, -0.56742]);
    const armJoint = new THREE.Group();
    const shaft = new THREE.Group();
    const pendOrigin = urdfOrigin([2.7993e-5, 0.017428, 0.10744], [0, 0, 0]);
    const pendJoint = new THREE.Group();
    const tip = urdfOrigin([0, 0, 0], [0, 0, -0.40748]); // rod rotated so 0 rad = upright
    scene.add(base);
    base.add(armOrigin);
    armOrigin.add(armJoint);
    armJoint.add(shaft);
    shaft.add(pendOrigin);
    pendOrigin.add(pendJoint);
    pendJoint.add(tip);

    const materials = [
      new THREE.MeshStandardMaterial({ color: 0x9aa3c7, metalness: 0.2, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0x8b5cf6, metalness: 0.3, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0xf0f0f5, metalness: 0.4, roughness: 0.3 }),
    ];
    const loader = new STLLoader();
    const parts: [string, THREE.Group, THREE.Material][] = [
      ["base_link.STL", base, materials[0]],
      ["Shaft.STL", shaft, materials[1]],
      ["Tip.STL", tip, materials[2]],
    ];
    let pending = parts.length;
    const geometries: THREE.BufferGeometry[] = [];
    parts.forEach(([file, parent, material]) => {
      loader.load(`${MODEL_URL}/${file}`, (geometry) => {
        geometry.computeVertexNormals();
        geometries.push(geometry);
        parent.add(new THREE.Mesh(geometry, material));
        pending -= 1;
        if (pending === 0) setLoaded(true);
      });
    });

    const resize = () => {
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    const clock = new THREE.Clock();
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (modeRef.current === "balance") {
        // illustrative balancing motion: slow arm corrections, small pendulum sway
        armJoint.rotation.y = 0.35 * Math.sin(0.9 * t) + 0.12 * Math.sin(2.3 * t);
        pendJoint.rotation.z = 0.06 * Math.sin(2.3 * t + 1.2) + 0.03 * Math.sin(0.9 * t + 0.4);
      } else {
        armJoint.rotation.y = anglesRef.current.arm;
        pendJoint.rotation.z = anglesRef.current.pend;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="cad-viewer">
      <div className="cad-canvas" ref={mountRef}>
        {!loaded && <span className="cad-loading">Loading CAD model…</span>}
      </div>
      <div className="cad-controls">
        <div className="cad-toggle" role="group" aria-label="Motion">
          <button className={mode === "balance" ? "active" : ""} onClick={() => setMode("balance")}>
            Balancing motion
          </button>
          <button className={mode === "manual" ? "active" : ""} onClick={() => setMode("manual")}>
            Move the joints
          </button>
        </div>
        <label className="cad-check">
          <input type="checkbox" checked={autoRotate} onChange={(e) => setAutoRotate(e.target.checked)} />
          Auto-rotate
        </label>
      </div>
      {mode === "manual" && (
        <div className="cad-sliders">
          <label>
            Arm angle <span>{armDeg}°</span>
            <input type="range" min={-140} max={140} value={armDeg} onChange={(e) => setArmDeg(+e.target.value)} />
          </label>
          <label>
            Pendulum angle <span>{pendDeg}° {pendDeg === 0 ? "(upright)" : Math.abs(pendDeg) === 180 ? "(hanging)" : ""}</span>
            <input type="range" min={-180} max={180} value={pendDeg} onChange={(e) => setPendDeg(+e.target.value)} />
          </label>
        </div>
      )}
      <p className="section-caption">
        My SolidWorks model, loaded from the URDF I trained on. Drag to rotate, scroll to zoom. The balancing
        animation is illustrative, not recorded.
      </p>
    </div>
  );
}

export default CadViewer;
