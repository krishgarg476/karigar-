import { mkdir, writeFile } from "node:fs/promises";
import { Mesh, MeshStandardMaterial, Scene, Vector3 } from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { USDZExporter } from "three/addons/exporters/USDZExporter.js";
import { placementModels } from "../src/lib/artwork-ar.ts";
import {
  lowBowl,
  sculpture,
} from "../src/components/creative/scenes/sculptures.ts";

// The geometry-only GLTF exporter uses FileReader for its Blob buffers.
class GeometryFileReader {
  result: ArrayBuffer | null = null;
  onloadend?: () => void;
  readAsArrayBuffer(blob: Blob) {
    void blob.arrayBuffer().then((result) => {
      this.result = result;
      this.onloadend?.();
    });
  }
}
if (typeof FileReader === "undefined")
  Object.defineProperty(globalThis, "FileReader", {
    value: GeometryFileReader,
  });

const directory = "public/assets/models/ar";
await mkdir(directory, { recursive: true });
for (const [name, { diameter, height }] of Object.entries(placementModels)) {
  const model =
    name === "low-clay-bowl"
      ? lowBowl()
      : sculpture(
          name.startsWith("fluted-planter")
            ? "fluted-planter"
            : "round-shoulder-vessel",
          { diameter, height, burnished: name.endsWith("burnished") },
        );
  const { geometry, ...surface } = model;
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox!;
  const size = bounds.getSize(new Vector3());
  const centre = bounds.getCenter(new Vector3());
  geometry.translate(-centre.x, -bounds.min.y, -centre.z);
  const radial = diameter / 100 / Math.max(size.x, size.z);
  geometry.scale(radial, height / 100 / size.y, radial);
  const material = new MeshStandardMaterial(surface);
  const object = new Mesh(geometry, material);
  object.name = name;
  const scene = new Scene();
  scene.add(object);
  const glb = await new GLTFExporter().parseAsync(scene, { binary: true });
  if (!(glb instanceof ArrayBuffer))
    throw new Error("Expected an exported GLB.");
  const usdz = await new USDZExporter().parseAsync(scene);
  await writeFile(`${directory}/${name}.glb`, new Uint8Array(glb));
  await writeFile(`${directory}/${name}.usdz`, usdz);
  geometry.dispose();
  material.dispose();
  console.log(
    `${name} · ${diameter} × ${height} cm · ${glb.byteLength} / ${usdz.byteLength} bytes`,
  );
}
