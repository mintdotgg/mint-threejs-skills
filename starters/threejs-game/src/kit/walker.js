import * as THREE from "three";
import { Capsule } from "three/addons/math/Capsule.js";
import { Octree } from "three/addons/math/Octree.js";

/**
 * The solid world, made from simple shapes and not from detailed models: a box for a house, a cylinder for a trunk.
 *
 *   const world = createWorld();
 *   world.add(ground);                                  // any mesh: floor, stairs, ramps
 *   world.box({ x: 4, z: 2, width: 6, height: 4, length: 5 });
 *   world.post({ x: -3, z: 1, radius: 0.4 });
 *   world.build();                                      // once, after the last one
 */
export function createWorld() {
  const shapes = new THREE.Group(), tree = new Octree();
  const put = (geometry, { x, y = 0, z, turn = 0 }, height) => {
    const shape = new THREE.Mesh(geometry);
    shape.position.set(x, y + height / 2, z);
    shape.rotation.y = turn;
    shapes.add(shape);
  };
  return {
    tree,
    add(object) { shapes.add(object.clone()); },
    box: ({ width, height = 3, length, ...at }) => put(new THREE.BoxGeometry(width, height, length), at, height),
    post: ({ radius, height = 3, ...at }) => put(new THREE.CylinderGeometry(radius, radius, height, 12), at, height),
    build() { shapes.updateMatrixWorld(true); tree.clear().fromGraphNode(shapes); },
  };
}

/**
 * A figure that walks, runs, jumps, climbs ramps and slides along walls. Call `walker.step(dt, input, view.angle)` in stage.onStep, with
 * the angle of followCamera or highCamera, so that "forward" is away from the viewer.
 *
 * - `fullJump: true` makes every jump a high one. Otherwise a tap jumps about half as high as a held key, and on a phone people tap.
 * - `floors` are things that move and carry it: { x, y, z, radius } or { x, y, z, width, length }, `y` being the upper side. Move them before
 *   walker.step and say how far in this step: `dx`, `dz`.
 * - Who falls `depth` meters below the last safe place comes back there, and `onFall` is called, to take a life.
 */
export function createWalker({
  world, object, x = 0, y = 0, z = 0, facing = Math.PI, height = 1.7, radius = 0.35, speed = 4.5, run = 7.5, jump = 6, gravity = 18,
  fullJump = false, floors = [], depth = 12, onFall = () => {},
}) {
  const body = new Capsule(new THREE.Vector3(), new THREE.Vector3(0, height - 2 * radius, 0), radius);
  const velocity = new THREE.Vector3(), feet = new THREE.Vector3(), safe = new THREE.Vector3(x, y, z), push = new THREE.Vector3();
  let onGround = false, sinceGround = 0, stride = 0, sinceSafe = 0;
  const place = point => body.set(point.clone().setY(point.y + radius), point.clone().setY(point.y + height - radius), radius);
  place(safe);

  function collide() {
    const hit = world.tree.capsuleIntersect(body);
    if (!hit) return;
    // Steeper than about 50 degrees is a wall.
    if (hit.normal.y > 0.64) onGround = true;
    velocity.addScaledVector(hit.normal, -Math.min(0, hit.normal.dot(velocity)));
    if (hit.depth > 1e-5) body.translate(push.copy(hit.normal).multiplyScalar(hit.depth));
  }

  return {
    velocity,
    get position() { return feet.copy(body.start).setY(body.start.y - radius); },
    get onGround() { return onGround; },
    get facing() { return facing; },
    /** Puts the figure somewhere at once, for a new round or a door, and turns it: 0 looks to +z, Math.PI away from a new followCamera. */
    moveTo(point, look = facing) { velocity.set(0, 0, 0); safe.copy(point); place(point); facing = look; sinceSafe = 0; },
    step(dt, input, viewAngle = 0) {
      const goal = input.held("run") ? run : speed, sin = Math.sin(viewAngle), cos = Math.cos(viewAngle);
      const wishX = (input.x * cos - input.y * sin) * goal, wishZ = (-input.x * sin - input.y * cos) * goal;
      // Quick to start and stop on the ground, less steering in the air.
      const grip = 1 - Math.exp(-(onGround ? 14 : 4) * dt);
      velocity.x += (wishX - velocity.x) * grip;
      velocity.z += (wishZ - velocity.z) * grip;
      sinceGround = onGround ? 0 : sinceGround + dt;
      // A jump still counts just after the edge, and a short press makes a small jump.
      if (sinceGround < 0.1 && velocity.y < 0.5 && input.pressed("jump")) {
        velocity.y = jump;
        sinceGround = 1;
      }
      velocity.y -= gravity * (velocity.y > 0 && !fullJump && !input.held("jump") ? 2 : 1) * dt;
      onGround = false;
      // In small moves, so that nothing is fast enough to pass through a wall.
      const moves = Math.max(1, Math.ceil((velocity.length() * dt) / (radius * 0.5)));
      for (let move = 0; move < moves; move += 1) {
        body.translate(push.copy(velocity).multiplyScalar(dt / moves));
        collide();
      }
      for (const floor of floors) {
        const at = this.position, right = Math.abs(at.x - floor.x), ahead = Math.abs(at.z - floor.z);
        const over = floor.radius ? Math.hypot(right, ahead) <= floor.radius : right <= floor.width / 2 && ahead <= floor.length / 2;
        if (!over || velocity.y > 0 || at.y > floor.y + 0.03 || at.y < floor.y - 0.45) continue;
        body.translate(push.set(floor.dx ?? 0, floor.y - at.y, floor.dz ?? 0));
        velocity.y = 0;
        onGround = true;
        // No safe place: it is somewhere else a moment later.
        sinceSafe = 0;
      }
      if (onGround && (sinceSafe += dt) > 0.6) { safe.copy(this.position); sinceSafe = 0; }
      if (body.start.y < safe.y - depth) {
        this.moveTo(safe.clone().setY(safe.y + 0.05));
        onFall();
      }

      const pace = Math.hypot(velocity.x, velocity.z);
      if (pace > 0.4) {
        const turn = Math.atan2(velocity.x, velocity.z) - facing;
        facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
      }
      if (!object) return;
      object.position.copy(this.position);
      object.rotation.y = facing;
      // Free models are mostly static files. A hop and a sway, as if a hand moved a toy, look alive without a skeleton.
      if (!object.userData.animations?.length) {
        stride = onGround && pace > 0.4 ? stride + dt * (6 + pace) : 0;
        object.position.y += Math.abs(Math.sin(stride)) * 0.09 * Math.min(1, pace / speed);
        object.rotation.z = Math.sin(stride) * 0.07;
      }
    },
  };
}
