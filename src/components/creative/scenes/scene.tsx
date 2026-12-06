"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  CatmullRomCurve3,
  Color,
  DataTexture,
  DirectionalLight,
  Path,
  RepeatWrapping,
  Shape,
  Vector3,
} from "three";
import { sculpture, type ModelName, type ModelOptions } from "./sculptures";

export type SceneProps =
  | {
      variant: "object";
      model: ModelName;
      options: ModelOptions;
      rotation: number;
      tilt: number;
    }
  | { variant: "gallery"; progress: number };

const exhibits = [
  {
    model: "round-shoulder-vessel",
    x: -2.25,
    z: 0.5,
    plinth: 1.05,
    size: 0.73,
  },
  { model: "blue-earth-vase", x: -0.65, z: -1.9, plinth: 1.2, size: 0.73 },
  { model: "ceramic-ring-study", x: 1.65, z: -0.8, plinth: 0.84, size: 0.8 },
  { model: "fluted-planter", x: 2.45, z: 1.62, plinth: 0.98, size: 0.75 },
] as const;

function Work({
  model,
  options = {},
  rotation = 0,
  tilt = 0,
}: {
  model: ModelName;
  options?: ModelOptions;
  rotation?: number;
  tilt?: number;
}) {
  const { diameter, height, burnished } = options;
  const object = useMemo(
    () => sculpture(model, { diameter, height, burnished }),
    [model, diameter, height, burnished],
  );
  useEffect(() => () => object.geometry.dispose(), [object]);
  return (
    <mesh
      geometry={object.geometry}
      rotation={[tilt, rotation, 0]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={object.color}
        roughness={object.roughness}
        vertexColors={object.vertexColors}
      />
    </mesh>
  );
}

function sandstoneGrain() {
  const size = 128;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const pixel = (y * size + x) * 4;
      const grain = Math.sin(x * 23.41 + y * 87.3) * 7;
      const strata = Math.sin(y * 0.16 + Math.sin(x * 0.095)) * 8;
      const tone = Math.round(209 + grain + strata);
      pixels.set([tone, tone, tone, 255], pixel);
    }
  }
  const texture = new DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.needsUpdate = true;
  return texture;
}

function Wall({ stone }: { stone: DataTexture }) {
  const shape = useMemo(() => {
    const wall = new Shape();
    wall.moveTo(-4.9, 0);
    wall.lineTo(4.9, 0);
    wall.lineTo(4.9, 4.9);
    wall.lineTo(-4.9, 4.9);
    wall.closePath();
    const opening = new Path();
    opening.moveTo(-1.42, 0.025);
    opening.lineTo(-1.42, 2.28);
    opening.absarc(0, 2.28, 1.42, Math.PI, 0, true);
    opening.lineTo(1.42, 0.025);
    opening.closePath();
    wall.holes.push(opening);
    return wall;
  }, []);
  return (
    <group position={[0, 0, -3.9]}>
      <mesh receiveShadow>
        <extrudeGeometry
          args={[
            shape,
            { depth: 0.35, bevelEnabled: false, curveSegments: 20 },
          ]}
        />
        <meshStandardMaterial
          color="#c6aa89"
          roughness={0.9}
          bumpMap={stone}
          bumpScale={0.015}
        />
      </mesh>
      {[-4.2, -2.7, 2.7, 4.2].map((x) => (
        <mesh key={x} position={[x, 2.448, 0.36]} receiveShadow>
          <boxGeometry args={[0.085, 4.9, 0.09]} />
          <meshStandardMaterial color="#d4b592" roughness={0.92} />
        </mesh>
      ))}
    </group>
  );
}

const views = new CatmullRomCurve3([
  new Vector3(-3.05, 2.65, 5.65),
  new Vector3(-3.46, 2.32, 3.37),
  new Vector3(-2.08, 2.34, 1.55),
  new Vector3(0.4, 2.3, 2.54),
  new Vector3(3.05, 2.35, 3.56),
]);
const targets = new CatmullRomCurve3([
  new Vector3(-0.33, 1.35, -0.55),
  new Vector3(-2.1, 1.53, 0.4),
  new Vector3(-0.68, 1.61, -1.73),
  new Vector3(1.63, 1.25, -0.7),
  new Vector3(2.43, 1.39, 1.55),
]);

function GalleryCamera({ progress }: { progress: number }) {
  const { camera, invalidate } = useThree();
  useEffect(() => {
    camera.position.copy(views.getPoint(progress));
    camera.lookAt(targets.getPoint(progress));
    camera.updateMatrixWorld();
    invalidate();
  }, [camera, invalidate, progress]);
  return null;
}

function Gallery({ progress }: { progress: number }) {
  const stone = useMemo(() => sandstoneGrain(), []);
  const key = useMemo(() => {
    const light = new DirectionalLight(new Color("#fff0dc"), 2.55);
    light.position.set(-3.2, 6, 1.1);
    light.target.position.set(0, 0.5, -0.4);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    Object.assign(light.shadow.camera, {
      left: -6,
      right: 6,
      top: 5,
      bottom: -5,
      near: 0.5,
      far: 17,
    });
    light.shadow.normalBias = 0.025;
    light.shadow.bias = -0.00025;
    return light;
  }, []);
  useEffect(
    () => () => {
      key.shadow.dispose();
      stone.dispose();
    },
    [key, stone],
  );
  return (
    <>
      <color attach="background" args={["#948175"]} />
      <fog attach="fog" args={["#cdb79e", 11, 23]} />
      <ambientLight intensity={0.47} />
      <hemisphereLight args={["#fbecd8", "#8d7467", 1.55]} />
      <primitive object={key} />
      <primitive object={key.target} />
      <pointLight
        position={[0, 2.6, -4.5]}
        intensity={31}
        color="#fff3dd"
        distance={12}
      />
      <GalleryCamera progress={progress} />
      <Wall stone={stone} />
      <mesh position={[-0.4, 2.05, -6.6]}>
        <planeGeometry args={[5.6, 4.25]} />
        <meshBasicMaterial color="#e6d7bd" />
      </mesh>
      <mesh position={[-1.48, 1.76, -5.6]} receiveShadow>
        <boxGeometry args={[0.26, 3.5, 2.2]} />
        <meshStandardMaterial
          color="#be9e77"
          roughness={0.96}
          bumpMap={stone}
          bumpScale={0.012}
        />
      </mesh>
      <mesh position={[0, -0.085, -0.85]} receiveShadow>
        <boxGeometry args={[12, 0.16, 14]} />
        <meshStandardMaterial
          color="#b69b7f"
          roughness={0.96}
          bumpMap={stone}
          bumpScale={0.02}
        />
      </mesh>
      <mesh position={[-4.65, 2.42, -0.45]} receiveShadow>
        <boxGeometry args={[0.26, 4.9, 7.15]} />
        <meshStandardMaterial
          color="#c6a788"
          roughness={0.93}
          bumpMap={stone}
          bumpScale={0.017}
        />
      </mesh>
      <mesh position={[4.65, 2.42, -0.45]} receiveShadow>
        <boxGeometry args={[0.26, 4.9, 7.15]} />
        <meshStandardMaterial
          color="#d5b99a"
          roughness={0.96}
          bumpMap={stone}
          bumpScale={0.017}
        />
      </mesh>
      {[-2.7, -1.35, 0, 1.35, 2.7].map((z) => (
        <mesh key={z} position={[0, 0.001, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[9.2, 0.013]} />
          <meshStandardMaterial color="#9c8269" roughness={0.98} />
        </mesh>
      ))}
      {exhibits.map(({ model, x, z, plinth, size }) => (
        <group key={model} position={[x, 0, z]}>
          <mesh position={[0, plinth / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, plinth, 1.18]} />
            <meshStandardMaterial
              color="#e0c3a3"
              roughness={0.87}
              bumpMap={stone}
              bumpScale={0.014}
            />
          </mesh>
          <mesh position={[0, plinth + 0.007, 0]} receiveShadow>
            <boxGeometry args={[1.16, 0.017, 1.19]} />
            <meshStandardMaterial color="#e5ccac" roughness={0.82} />
          </mesh>
          <group position={[0, plinth + 0.025, 0]} scale={size}>
            <Work
              model={model}
              rotation={model === "ceramic-ring-study" ? -0.27 : 0.34}
            />
          </group>
        </group>
      ))}
    </>
  );
}

function ObjectStudio({
  model,
  rotation,
  tilt,
  options,
}: Extract<SceneProps, { variant: "object" }>) {
  return (
    <>
      <color attach="background" args={["#e4d5bf"]} />
      <hemisphereLight args={["#fff2dd", "#a18972", 2]} />
      <directionalLight
        position={[-2.8, 4, 2.7]}
        color="#fff4e1"
        intensity={2.3}
        castShadow
        shadow-mapSize={[768, 768]}
        shadow-normalBias={0.02}
      />
      <directionalLight
        position={[1.5, 2, -4]}
        intensity={0.72}
        color="#f0d7b3"
      />
      <Work model={model} options={options} rotation={rotation} tilt={tilt} />
      <mesh
        position={[0, -0.016, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[55, 55]} />
        <meshStandardMaterial color="#ddc6a9" roughness={0.93} />
      </mesh>
    </>
  );
}

function SceneGuard({ onLoss }: { onLoss: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener("webglcontextlost", onLoss);
    return () => canvas.removeEventListener("webglcontextlost", onLoss);
  }, [gl, onLoss]);
  return null;
}

export default function Scene({
  onLoss,
  ...props
}: SceneProps & { onLoss: () => void }) {
  const gallery = props.variant === "gallery";
  return (
    <Canvas
      aria-hidden="true"
      dpr={[1, 1.45]}
      shadows
      frameloop="demand"
      gl={{ antialias: true, powerPreference: "low-power" }}
      camera={{
        position: gallery ? [0, 2.6, 5.8] : [0, 2.26, 4.5],
        fov: gallery ? 48 : 34,
        near: 0.12,
        far: 24,
      }}
      fallback={null}
      onCreated={({ camera }) => {
        if (!gallery) camera.lookAt(0, 0.66, 0);
      }}
    >
      <SceneGuard onLoss={onLoss} />
      {props.variant === "gallery" ? (
        <Gallery progress={props.progress} />
      ) : (
        <ObjectStudio {...props} />
      )}
    </Canvas>
  );
}
