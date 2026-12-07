"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { lowBowl, sculpture } from "./sculptures";

const wood = "#6d4a37";
const plaster = "#ddc8ab";
const stone = "#b49b80";
type Point = [number, number, number];

function Block({
  at,
  size,
  color = wood,
}: {
  at: Point;
  size: Point;
  color?: string;
}) {
  return (
    <mesh position={at} receiveShadow castShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.88} />
    </mesh>
  );
}

function Table({ at }: { at: Point }) {
  return (
    <group position={at}>
      <Block at={[0, 0.72, 0]} size={[2.1, 0.11, 0.86]} />
      {[-0.88, 0.88].flatMap((x) =>
        [-0.32, 0.32].map((z) => (
          <Block
            key={`${x}-${z}`}
            at={[x, 0.34, z]}
            size={[0.13, 0.68, 0.13]}
          />
        )),
      )}
      <Block at={[0, 0.19, 0.27]} size={[1.84, 0.1, 0.12]} />
    </group>
  );
}

function Pots() {
  const forms = useMemo(
    () => [
      lowBowl(),
      sculpture("round-shoulder-vessel", {}),
      sculpture("fluted-planter", {}),
    ],
    [],
  );
  return (
    <>
      <mesh
        geometry={forms[0].geometry}
        position={[-2.2, 0.66, -1.1]}
        scale={0.27}
        castShadow
      >
        <meshStandardMaterial color="#8f5c48" roughness={0.95} />
      </mesh>
      {[-0.71, -0.21, 0.26, 0.71].map((x, i) => (
        <mesh
          key={x}
          geometry={forms[i % 3].geometry}
          position={[x + 0.65, 0.77, -2.95]}
          scale={0.25 + (i % 2) * 0.07}
          castShadow
        >
          <meshStandardMaterial
            color={["#98644d", "#a45e42", "#8a5439", "#b07c56"][i]}
            roughness={0.77}
          />
        </mesh>
      ))}
    </>
  );
}

function Room() {
  return (
    <>
      <Block at={[0, -0.1, 0]} size={[8, 0.2, 7.2]} color={stone} />
      {[-3, -2, -1, 0, 1, 2, 3].map((x) => (
        <Block
          key={x}
          at={[x, 0.003, 0]}
          size={[0.014, 0.006, 7.18]}
          color="#947e69"
        />
      ))}
      <Block at={[0, 1.65, -3.6]} size={[8, 3.3, 0.18]} color={plaster} />
      <Block at={[-4, 1.65, 0]} size={[0.2, 3.3, 7.2]} color={plaster} />
      <Block
        at={[-1.55, 0.99, -3.5]}
        size={[2.5, 1.98, 0.12]}
        color="#c2a486"
      />
      <Block
        at={[-1.55, 0.99, -3.425]}
        size={[2.3, 1.8, 0.055]}
        color="#cdb496"
      />
      {Array.from({ length: 3 }, (_, i) => 1.02 + i * 0.38).map((y) => (
        <group key={y}>
          <Block at={[-1.55, y, -3.32]} size={[2.1, 0.055, 0.36]} />
          {[-2.25, -1.68, -1.1, -0.84].map((x, slot) => (
            <mesh key={x} position={[x, y + 0.1, -3.27]} castShadow>
              <cylinderGeometry args={[0.105 + slot * 0.018, 0.07, 0.14, 20]} />
              <meshStandardMaterial
                color={slot === 2 ? "#364956" : "#a36a4d"}
                roughness={0.85}
              />
            </mesh>
          ))}
        </group>
      ))}
      <Block at={[0, 1.65, 3.6]} size={[8, 3.3, 0.18]} color="#bc9f80" />
      <Block at={[4, 0.5, 0]} size={[0.2, 1, 7.2]} color={plaster} />
      <Block at={[4, 2.83, 0]} size={[0.2, 0.94, 7.2]} color={plaster} />
      <Block at={[4, 1.64, -2.66]} size={[0.2, 1.42, 1.87]} color={plaster} />
      <Block at={[4, 1.64, 2.66]} size={[0.2, 1.42, 1.87]} color={plaster} />
      <Block at={[4, 1.66, 0]} size={[0.16, 1.44, 0.09]} />
      <Block at={[4, 1.03, 0]} size={[0.35, 0.12, 3.48]} color="#a48362" />
      <Block at={[0, 3.31, 0]} size={[8, 0.18, 7.2]} color="#d4bea0" />
      {[-2.8, -0.9, 1.0, 2.9].map((z) => (
        <Block key={z} at={[0, 3.13, z]} size={[8, 0.22, 0.16]} />
      ))}
      <Table at={[0.65, 0, -2.95]} />
      <Table at={[2.45, 0, 0.14]} />
      <Block at={[-2.2, 0.27, -1.1]} size={[0.78, 0.5, 0.61]} />
      <Block at={[-2.2, 0.081, -0.67]} size={[0.52, 0.06, 0.18]} />
      <mesh position={[-2.2, 0.58, -1.1]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.46, 0.09, 36]} />
        <meshStandardMaterial color="#66584d" roughness={0.86} />
      </mesh>
      <mesh position={[-1.5, 0.21, -0.55]} castShadow>
        <cylinderGeometry args={[0.19, 0.25, 0.41, 24]} />
        <meshStandardMaterial color="#977557" roughness={1} />
      </mesh>
      <Block
        at={[2.48, 0.789, 0.14]}
        size={[0.71, 0.04, 0.51]}
        color="#d8c4a8"
      />
      {[-0.22, -0.05, 0.14].map((z, i) => (
        <mesh
          key={z}
          position={[2.54, 0.833, z]}
          rotation={[Math.PI / 2, Math.PI / 2, i * 0.06]}
          castShadow
        >
          <cylinderGeometry args={[0.018 + i * 0.007, 0.012, 0.45, 10]} />
          <meshStandardMaterial color={i === 2 ? "#78685a" : "#865d43"} />
        </mesh>
      ))}
      <Pots />
    </>
  );
}

const viewpoints: { eye: Point; target: Point }[] = [
  { eye: [0.4, 1.58, 2.38], target: [-0.4, 1.03, -2.8] },
  { eye: [-0.2, 1.48, 0.55], target: [-2.15, 0.68, -1.09] },
  { eye: [1.4, 1.48, -0.94], target: [0.69, 0.76, -2.92] },
  { eye: [1.0, 1.47, 1.34], target: [2.57, 0.78, 0.13] },
];

function Camera({
  stop,
  angle,
  pitch,
}: {
  stop: number;
  angle: number;
  pitch: number;
}) {
  const { camera, invalidate } = useThree();
  useLayoutEffect(() => {
    const { eye, target } = viewpoints[stop];
    camera.position.set(...eye);
    camera.lookAt(...target);
    camera.rotation.reorder("YXZ");
    camera.rotateOnWorldAxis(camera.up, angle);
    camera.rotateX(pitch);
    invalidate();
  }, [camera, invalidate, stop, angle, pitch]);
  return null;
}

function ContextLoss({ onLoss }: { onLoss: () => void }) {
  const renderer = useThree(({ gl }) => gl);
  useEffect(() => {
    const canvas = renderer.domElement;
    canvas.addEventListener("webglcontextlost", onLoss);
    return () => canvas.removeEventListener("webglcontextlost", onLoss);
  }, [renderer, onLoss]);
  return null;
}

export default function WorkshopScene({
  stop,
  angle,
  pitch,
  onLoss,
}: {
  stop: number;
  angle: number;
  pitch: number;
  onLoss: () => void;
}) {
  return (
    <Canvas
      frameloop="demand"
      shadows
      dpr={[1, 1.4]}
      camera={{ fov: 57, near: 0.08, far: 24 }}
    >
      <color attach="background" args={["#c7b096"]} />
      <hemisphereLight args={["#fff4db", "#7d6050", 1.9]} />
      <directionalLight
        position={[3.35, 2.35, 0.15]}
        color="#fff0cf"
        intensity={2.25}
        castShadow
        shadow-mapSize={[768, 768]}
        shadow-normalBias={0.024}
      />
      <pointLight
        position={[-1, 2.55, -2.4]}
        color="#f0bf91"
        intensity={9}
        distance={6}
        decay={2}
      />
      <Camera stop={stop} angle={angle} pitch={pitch} />
      <ContextLoss onLoss={onLoss} />
      <Room />
    </Canvas>
  );
}
