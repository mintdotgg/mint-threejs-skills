import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * What the library does not have, from simple shapes: houses, roads, signs, crates. Everything one builder makes becomes ONE mesh with a color
 * at each corner, so a whole town is one draw call.
 *
 *   const town = createShapes();
 *   town.road([[-40, 0], [40, 0]], { width: 8 });
 *   town.house({ x: -8, z: 9, turn: Math.PI, wall: "#ffd9a0", roof: "#d8574a" });
 *   town.box({ x: 3, z: 6, width: 0.6, height: 0.6, length: 0.6, color: "#c98d4f" });
 *   stage.scene.add(town.mesh());
 *   const car = createCar({ object, solids: town.solids });   // or world.box(solid) for a walker
 *
 * Meters, y up, `y` is the lower side. `turn` 0 looks to +z. `solid: true` also puts the shape into `solids`.
 */
export function createShapes() {
  const parts = [], solids = [], spot = new THREE.Matrix4(), tint = new THREE.Color();
  function put(geometry, color, { x = 0, y = 0, z = 0, turn = 0 }) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry, colors = new Float32Array(flat.attributes.position.count * 3);
    tint.set(color);
    for (let at = 0; at < colors.length; at += 3) tint.toArray(colors, at);
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    flat.deleteAttribute("uv");
    parts.push(flat.applyMatrix4(spot.makeRotationY(turn).setPosition(x, y, z)));
  }
  /** A place given in front of and beside another one, turned with it. */
  const beside = ({ x = 0, y = 0, z = 0, turn = 0 }, right, up, front) => ({
    x: x + right * Math.cos(turn) + front * Math.sin(turn), y: y + up, z: z - right * Math.sin(turn) + front * Math.cos(turn), turn,
  });

  const shapes = {
    solids,
    box({ width = 1, height = 1, length = 1, color = "#ccc", solid = false, ...at }) {
      put(new THREE.BoxGeometry(width, height, length).translate(0, height / 2, 0), color, at);
      if (solid) solids.push({ x: at.x ?? 0, y: at.y ?? 0, z: at.z ?? 0, turn: at.turn ?? 0, width, height, length });
    },
    post({ radius = 0.1, top = radius, height = 1, color = "#888", solid = false, ...at }) {
      put(new THREE.CylinderGeometry(top, radius, height, 12).translate(0, height / 2, 0), color, at);
      if (solid) solids.push({ x: at.x ?? 0, y: at.y ?? 0, z: at.z ?? 0, radius, height });
    },
    /** A flat rectangle on the ground: square, path, field. Give what lies on top a little more `y`, or the two flicker. */
    patch({ width = 1, length = 1, color = "#ccc", y = 0.01, ...at }) {
      put(new THREE.PlaneGeometry(width, length).rotateX(-Math.PI / 2), color, { ...at, y });
    },
    /** A road through points [x, z], with round corners, a sidewalk and a line in the middle. */
    road(points, { width = 8, color = "#626877", edge = "#d9d4c7", line = "#f4f1e8", walk = 1.8, y = 0.02 } = {}) {
      const strip = (wide, tone, height) => points.forEach(([x, z], index) => {
        put(new THREE.CircleGeometry(wide / 2, 24).rotateX(-Math.PI / 2), tone, { x, z, y: height + 0.001 });
        const next = points[index + 1];
        if (!next) return;
        const long = Math.hypot(next[0] - x, next[1] - z);
        put(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), tone, { x: (x + next[0]) / 2, z: (z + next[1]) / 2, y: height, turn: Math.atan2(next[0] - x, next[1] - z) });
      });
      if (walk) strip(width + 2 * walk, edge, y);
      strip(width, color, y + 0.02);
      if (!line) return;
      points.slice(1).forEach(([x, z], index) => {
        const [fromX, fromZ] = points[index], long = Math.hypot(x - fromX, z - fromZ), turn = Math.atan2(x - fromX, z - fromZ);
        for (let at = width; at < long - width; at += 4) {
          put(new THREE.PlaneGeometry(0.22, 2).rotateX(-Math.PI / 2), line, { x: fromX + Math.sin(turn) * at, z: fromZ + Math.cos(turn) * at, y: y + 0.04, turn });
        }
      });
    },
    /** An ordinary house with a pitched roof, windows, and a door that looks to +z (or where `turn` points). It is solid. */
    house({ width = 8, length = 7, floors = 1, wall = "#ffd9a0", roof = "#d8574a", trim = "#ffffff", glass = "#6fb6d9", ...at }) {
      const tall = 0.3 + floors * 3, rise = length * 0.36, slope = Math.atan2(rise, length / 2), side = Math.hypot(rise, length / 2) + 0.5;
      const part = (geometry, color, right, up, front) => put(geometry, color, beside(at, right, up, front));
      part(new THREE.BoxGeometry(width, tall, length).translate(0, tall / 2, 0), wall, 0, 0, 0);
      const gable = new THREE.Shape([new THREE.Vector2(-length / 2, 0), new THREE.Vector2(length / 2, 0), new THREE.Vector2(0, rise)]);
      part(new THREE.ExtrudeGeometry(gable, { depth: width, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-width / 2, 0, 0), wall, 0, tall, 0);
      for (const way of [-1, 1]) {
        part(new THREE.BoxGeometry(width + 0.8, 0.22, side).translate(0, 0.11, way * (side / 2 - 0.1)).rotateX(way * slope), roof, 0, tall + rise, 0);
      }
      part(new THREE.BoxGeometry(0.8, 1.7, 0.8), "#a9674f", width * 0.28, tall + rise * 0.75, -length * 0.16);
      const front = length / 2, window = (right, up, z) => {
        part(new THREE.BoxGeometry(1.5, 1.4, 0.1), trim, right, up, z);
        part(new THREE.BoxGeometry(1.24, 1.14, 0.14), glass, right, up, z);
        part(new THREE.BoxGeometry(0.08, 1.14, 0.18), trim, right, up, z);
      };
      for (let floor = 0; floor < floors; floor += 1) {
        for (const right of [-0.31, 0.31]) for (const z of [front, -front]) window(right * width, 1.95 + floor * 3, z);
        if (floor) window(0, 1.95 + floor * 3, front);
      }
      part(new THREE.BoxGeometry(1.5, 2.5, 0.1), trim, 0, 1.25, front);
      part(new THREE.BoxGeometry(1.16, 2.24, 0.14), roof, 0, 1.12, front);
      part(new THREE.BoxGeometry(2, 0.2, 1), "#c8c2b4", 0, 0.1, front + 0.5);
      solids.push({ x: at.x ?? 0, y: at.y ?? 0, z: at.z ?? 0, turn: at.turn ?? 0, width, height: tall + rise, length });
    },
    /** Everything so far as one mesh. */
    mesh({ roughness = 0.9, shadows = true } = {}) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness }));
      mesh.castShadow = mesh.receiveShadow = shadows;
      return mesh;
    },
  };
  return shapes;
}
