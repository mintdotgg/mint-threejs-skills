import * as THREE from "three";

const FRONT = /wheel.*front|front.*wheel/i, WHEEL = /wheel/i;

/**
 * An arcade car, truck, kart or tractor: quick to steer, slides a little, never rolls over. The model must face +z.
 * Parts whose name holds "wheel" turn, and those with "front" also steer (Kenney's vehicles have such parts).
 *
 *   const car = createCar({ object, maxSpeed: 20 });
 *   car.step(dt, input);   // in stage.onStep
 *
 * `solids` stop it: circles { x, z, radius } and boxes { x, z, width, length, turn }, such as createShapes().solids. `limit` keeps it in a
 * round field (a radius) or in a rectangle ({ width, length } around the middle).
 */
export function createCar({ object, x = 0, z = 0, heading = 0, maxSpeed = 20, power = 14, brake = 30, reverse = 6, steering = 2.3, grip = 7, solids = [], limit = Infinity, radius }) {
  const position = new THREE.Vector3(x, 0, z), velocity = new THREE.Vector3(), front = new THREE.Vector3(), side = new THREE.Vector3();
  const wheels = [];
  object.traverse(node => { if (WHEEL.test(node.name)) { node.rotation.order = "YXZ"; wheels.push({ node, steers: FRONT.test(node.name) }); } });
  object.updateMatrixWorld(true);
  const tire = wheels.length ? new THREE.Box3().setFromObject(wheels[0].node).getSize(new THREE.Vector3()).y / 2 : 0.35;
  const wide = object.userData.size?.x ?? 1.6, long = object.userData.size?.z ?? 3, own = radius ?? Math.min(wide, long) * 0.55;
  // A long vehicle touches with a circle at its front and one at its back.
  const reach = Math.max(0, long / 2 - own), ends = reach > own * 0.4 ? [reach, -reach] : [0];
  let speed = 0, steer = 0, rolled = 0, bump = 0;

  /** Pushes the car out of what it touches: the way out (nx, nz) and how far. */
  function hit(nx, nz, depth) {
    position.x += nx * depth;
    position.z += nz * depth;
    const into = velocity.x * nx + velocity.z * nz;
    if (into >= 0) return;
    velocity.x -= nx * into * 1.3;
    velocity.z -= nz * into * 1.3;
    bump = Math.max(bump, Math.min(1, -into / maxSpeed));
  }
  function collide(end) {
    const x = () => position.x + front.x * end, z = () => position.z + front.z * end;
    for (const solid of solids) {
      // What hangs higher than a car, such as a bridge, does not stop it.
      if (solid.y > 2.2) continue;
      const dx = x() - solid.x, dz = z() - solid.z;
      if (solid.radius) {
        const apart = Math.hypot(dx, dz) || 1e-6, touch = own + solid.radius;
        if (apart < touch) hit(dx / apart, dz / apart, touch - apart);
        continue;
      }
      // In the box's own directions: the nearest point of the box, and how far it is away.
      const cos = Math.cos(solid.turn ?? 0), sin = Math.sin(solid.turn ?? 0), right = dx * cos - dz * sin, ahead = dx * sin + dz * cos;
      const halfX = solid.width / 2, halfZ = solid.length / 2;
      let nx = right - THREE.MathUtils.clamp(right, -halfX, halfX), nz = ahead - THREE.MathUtils.clamp(ahead, -halfZ, halfZ), depth;
      const apart = Math.hypot(nx, nz);
      if (apart >= own) continue;
      if (apart > 1e-6) { nx /= apart; nz /= apart; depth = own - apart; } else {
        const outX = halfX - Math.abs(right), outZ = halfZ - Math.abs(ahead);
        nx = outX < outZ ? Math.sign(right) || 1 : 0;
        nz = outX < outZ ? 0 : Math.sign(ahead) || 1;
        depth = own + Math.min(outX, outZ);
      }
      hit(nx * cos + nz * sin, -nx * sin + nz * cos, depth);
    }
    if (limit.width) {
      const overX = Math.abs(x()) + own - limit.width / 2, overZ = Math.abs(z()) + own - limit.length / 2;
      if (overX > 0) hit(-Math.sign(x()), 0, overX);
      if (overZ > 0) hit(0, -Math.sign(z()), overZ);
    } else {
      const out = Math.hypot(x(), z());
      if (out + own > limit) hit(-x() / out, -z() / out, out + own - limit);
    }
  }
  function show() {
    for (const { node, steers } of wheels) node.rotation.set(rolled, steers ? -steer * 0.45 : 0, 0);
    object.position.copy(position);
    // The body leans to the outside of the curve.
    object.rotation.set(0, heading, -steer * Math.min(1, Math.abs(speed) / maxSpeed) * 0.06);
  }
  show();

  return {
    position, velocity,
    get heading() { return heading; },
    get speed() { return speed; },
    /** How hard the last hit was, from 0 to 1. Reading it sets it back, so one hit makes one sound. */
    takeBump() { const taken = bump; bump = 0; return taken; },
    /** Puts the car somewhere at once: start, new round, back on the road. */
    moveTo(newX, newZ, newHeading = 0) {
      position.set(newX, 0, newZ);
      velocity.set(0, 0, 0);
      heading = newHeading;
      speed = steer = 0;
      show();
    },
    step(dt, input) {
      front.set(Math.sin(heading), 0, Math.cos(heading));
      side.set(front.z, 0, -front.x);
      speed = velocity.dot(front);
      const slide = velocity.dot(side), wish = input.y;
      if (wish > 0) speed += (speed < 0 ? brake : power * (1 - Math.max(0, speed) / maxSpeed)) * wish * dt;
      else if (wish < 0) speed += (speed > 0.2 ? brake : speed > -reverse ? power * 0.6 : 0) * wish * dt;
      else speed *= Math.exp(-0.9 * dt);
      steer += (input.x - steer) * (1 - Math.exp(-9 * dt));
      // A standing car cannot turn, a fast one turns wider.
      const turning = Math.min(1, Math.abs(speed) / 3) * (1 - 0.45 * Math.min(1, Math.abs(speed) / maxSpeed));
      heading -= steer * steering * turning * Math.sign(speed || 1) * dt;
      velocity.copy(front).multiplyScalar(speed).addScaledVector(side, slide * Math.exp(-grip * dt));
      position.addScaledVector(velocity, dt);

      front.set(Math.sin(heading), 0, Math.cos(heading));
      for (const end of ends) collide(end);
      rolled += (speed * dt) / tire;
      show();
    },
  };
}
