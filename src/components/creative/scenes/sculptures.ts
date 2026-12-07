import {
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
} from "three";

export const modelNames = [
  "fluted-planter",
  "round-shoulder-vessel",
  "blue-earth-vase",
  "ceramic-ring-study",
] as const;
export type ModelName = (typeof modelNames)[number];

export type ModelOptions = {
  diameter?: number;
  height?: number;
  burnished?: boolean;
};

const planter = [
  [0, 0],
  [0.63, 0],
  [0.73, 0.025],
  [0.78, 0.07],
  [0.87, 0.22],
  [0.95, 0.5],
  [0.988, 0.77],
  [0.98, 0.92],
  [0.966, 0.98],
  [0.942, 1],
  [0.88, 0.996],
  [0.857, 0.974],
  [0.85, 0.91],
  [0.848, 0.73],
  [0.811, 0.54],
  [0.76, 0.33],
  [0.686, 0.19],
  [0.614, 0.118],
  [0.53, 0.098],
  [0, 0.098],
];
const vessel = [
  [0, 0],
  [0.36, 0],
  [0.42, 0.04],
  [0.47, 0.1],
  [0.6, 0.17],
  [0.71, 0.23],
  [0.84, 0.33],
  [0.95, 0.45],
  [1, 0.55],
  [0.98, 0.64],
  [0.88, 0.72],
  [0.7, 0.79],
  [0.49, 0.84],
  [0.39, 0.89],
  [0.378, 0.94],
  [0.41, 0.97],
  [0.47, 0.99],
  [0.46, 1],
  [0.39, 0.994],
  [0.335, 0.954],
  [0.33, 0.89],
  [0.423, 0.815],
  [0.655, 0.76],
  [0.853, 0.643],
  [0.916, 0.545],
  [0.895, 0.47],
  [0.74, 0.31],
  [0.55, 0.19],
  [0.375, 0.09],
  [0, 0.07],
];

const bowl = [
  [0, 0],
  [0.54, 0],
  [0.58, 0.04],
  [0.58, 0.13],
  [0.69, 0.19],
  [0.8, 0.34],
  [0.89, 0.55],
  [0.96, 0.78],
  [1, 0.96],
  [0.99, 1],
  [0.95, 1],
  [0.925, 0.9],
  [0.87, 0.72],
  [0.79, 0.51],
  [0.7, 0.35],
  [0.57, 0.24],
  [0.4, 0.19],
  [0, 0.19],
];

function clayForm(
  profile: number[][],
  diameter: number,
  height: number,
  fluted = false,
) {
  const radius = diameter / 2;
  const segments = fluted ? 128 : 76;
  const vertices: Vector2[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i];
    const b = profile[i + 1];
    const steps = fluted ? 4 : 3;
    for (let j = 0; j < steps; j++) {
      const mix = j / steps;
      vertices.push(
        new Vector2(
          (a[0] + (b[0] - a[0]) * mix) * radius,
          (a[1] + (b[1] - a[1]) * mix) * height,
        ),
      );
    }
  }
  vertices.push(new Vector2(0, profile.at(-1)![1] * height));
  const geometry = new LatheGeometry(vertices, segments);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const row = i % vertices.length;
    const u = Math.floor(i / vertices.length) / segments;
    const angle = u * Math.PI * 2;
    const y = positions.getY(i) / height;
    const r = vertices[row].x;
    if (r === 0) continue;
    const rings = Math.sin(y * 168) * 0.0014;
    const flutes =
      fluted && row < 10 * 4
        ? -Math.pow((1 - Math.cos(angle * 16)) / 2, 1.35) *
          0.105 *
          Math.min(1, 6 * y, 10 * (1 - y))
        : 0;
    const ripple = Math.sin(angle * 7 + y * 11) * 0.0025;
    positions.setXYZ(
      i,
      Math.sin(angle) * r * (1 + flutes + rings + ripple),
      y * height,
      Math.cos(angle) * r * (1 + flutes + rings + ripple),
    );
  }
  geometry.computeVertexNormals();
  // Weld normals across the angular seam without changing the UV layout.
  const normals = geometry.getAttribute("normal");
  for (let row = 0; row < vertices.length; row++) {
    const other = segments * vertices.length + row;
    const x = (normals.getX(row) + normals.getX(other)) / 2;
    const y = (normals.getY(row) + normals.getY(other)) / 2;
    const z = (normals.getZ(row) + normals.getZ(other)) / 2;
    normals.setXYZ(row, x, y, z);
    normals.setXYZ(other, x, y, z);
  }
  return geometry;
}

function glaze(
  geometry: BufferGeometry,
  bottom: string,
  top: string,
  height: number,
  ring = false,
) {
  const positions = geometry.getAttribute("position");
  const light = new Color(bottom);
  const dark = new Color(top);
  const edge = new Color("#8d5b3b");
  const color = new Color();
  const values: number[] = [];
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i) / height;
    const z = positions.getZ(i);
    const angle = Math.atan2(z, x);
    const line = ring
      ? 0.24 + Math.sin(angle * 3) * 0.14
      : 0.51 + Math.sin(angle * 5 + 1.4) * 0.061 + Math.sin(angle * 13) * 0.028;
    const transition = Math.max(0, Math.min(1, (y - line) * 25));
    const band = 1 - Math.min(1, Math.abs(y - line + 0.012) * 20);
    const speckle =
      0.92 + 0.12 * Math.abs(Math.sin(x * 984 + y * 319) * Math.cos(z * 716));
    color
      .copy(light)
      .lerp(dark, transition)
      .lerp(edge, band * 0.56)
      .multiplyScalar(speckle);
    values.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(values, 3));
}

export function lowBowl() {
  return {
    geometry: clayForm(bowl, 18 / 15, 5 / 15),
    color: "#a66044",
    roughness: 0.8,
    vertexColors: false,
  };
}

export function sculpture(name: ModelName, options: ModelOptions) {
  if (name === "fluted-planter") {
    return {
      geometry: clayForm(
        planter,
        (options.diameter ?? 14) / 15,
        (options.height ?? 16) / 15,
        true,
      ),
      color: options.burnished ? "#a35e42" : "#b46f50",
      roughness: options.burnished ? 0.43 : 0.84,
      vertexColors: false,
    };
  }
  if (name === "ceramic-ring-study") {
    const geometry = new TorusGeometry(0.49, 0.19, 20, 96);
    const pos = geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      const turn = Math.atan2(y, x);
      pos.setXYZ(
        i,
        x * (1 + Math.sin(3 * turn) * 0.035),
        y * 1.07 + 0.71,
        z * (0.76 + 0.1 * Math.cos(2 * turn)) + 0.03 * Math.cos(3 * turn),
      );
    }
    geometry.computeVertexNormals();
    glaze(geometry, "#805036", "#d5cbbc", 1.4, true);
    return { geometry, color: "#ffffff", roughness: 0.62, vertexColors: true };
  }
  const blue = name === "blue-earth-vase";
  const geometry = clayForm(vessel, blue ? 1.13 : 1.3, blue ? 1.45 : 1.52);
  glaze(
    geometry,
    blue ? "#d0b798" : "#a96340",
    blue ? "#243a53" : "#b77654",
    blue ? 1.45 : 1.52,
  );
  return {
    geometry,
    color: "#ffffff",
    roughness: blue ? 0.39 : 0.86,
    vertexColors: true,
  };
}
