import * as THREE from "three";

const smooth = (rate, dt) => 1 - Math.exp(-rate * dt);
/** A phone held upright shows a narrow strip, so the camera stands farther back there. */
const back = camera => (camera.aspect < 0.8 ? 1.45 : 1);

/**
 * Behind a walking figure, turned by dragging the mouse or a finger. Call `view.update(dt, walker.position, input)` in stage.onFrame and
 * give `view.angle` to walker.step. With `world` it comes closer instead of going through a wall. It does not follow below `lowest`, so that a
 * figure that falls gets small instead of taking the camera under the floor.
 */
export function followCamera(camera, { distance = 6.5, eye = 1.5, tilt = 0.35, lowest = -Infinity, world } = {}) {
  const middle = new THREE.Vector3(), arm = new THREE.Vector3(), ray = new THREE.Ray();
  let away = distance, first = true;
  return {
    angle: 0, tilt,
    /** Turns the view behind a figure that looks to `facing`, for a start or a new life. */
    behind(facing) { this.angle = facing + Math.PI; this.tilt = tilt; first = true; },
    update(dt, target, input) {
      const { x, y } = input.takeLook();
      this.angle -= x;
      this.tilt = THREE.MathUtils.clamp(this.tilt + y, -0.2, 1.3);
      arm.set(target.x, Math.max(target.y, lowest) + eye, target.z);
      // After a door or a new life it stands at the new place at once.
      if (first || middle.distanceTo(arm) > 5) { middle.copy(arm); away = distance * back(camera); first = false; }
      middle.lerp(arm, smooth(16, dt));
      arm.set(Math.sin(this.angle) * Math.cos(this.tilt), Math.sin(this.tilt), Math.cos(this.angle) * Math.cos(this.tilt));
      const wish = distance * back(camera);
      let free = wish;
      if (world) {
        ray.set(middle, arm);
        const hit = world.tree.rayIntersect(ray);
        if (hit) free = Math.max(0.8, Math.min(wish, hit.distance - 0.3));
      }
      // In at once, out slowly.
      away = free < away ? free : away + (free - away) * smooth(3, dt);
      camera.position.copy(middle).addScaledVector(arm, away);
      camera.lookAt(middle);
    },
  };
}

/**
 * Behind a car. It swings a little in curves and opens up with speed, which makes the speed felt. With `world` (createWorld, for example one
 * box for each of the car's solids) it comes closer instead of standing in a house.
 */
export function chaseCamera(camera, { distance = 8, height = 3.6, look = 1.2, widen = 14, world } = {}) {
  const spot = new THREE.Vector3(), aim = new THREE.Vector3(), ray = new THREE.Ray(), opening = camera.fov;
  let angle = null, share = 1;
  return {
    update(dt, car, maxSpeed = 20) {
      const behind = car.heading + Math.PI;
      angle = angle === null ? behind : angle + Math.atan2(Math.sin(behind - angle), Math.cos(behind - angle)) * smooth(4.5, dt);
      const pace = Math.min(1, Math.abs(car.speed) / maxSpeed);
      spot.set(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar((distance + pace * 1.5) * back(camera)).add(car.position);
      spot.y = (height + pace * 0.4) * back(camera);
      aim.copy(car.position).setY(look);
      if (world) {
        const far = spot.distanceTo(aim), hit = world.tree.rayIntersect(ray.set(aim, spot.clone().sub(aim).normalize()));
        const free = hit && hit.distance < far ? Math.max(0.25, (hit.distance - 0.4) / far) : 1;
        share = free < share ? free : share + (free - share) * smooth(3, dt);
      }
      camera.position.lerpVectors(aim, spot, share);
      camera.lookAt(aim);
      camera.fov += (opening + pace * widen - camera.fov) * smooth(4, dt);
      camera.updateProjectionMatrix();
    },
  };
}

/** From above at an angle, for strategy, puzzles and top-down action. Follows the target without turning. */
export function highCamera(camera, { distance = 22, tilt = 0.95, angle = Math.PI / 4 } = {}) {
  const middle = new THREE.Vector3(), arm = new THREE.Vector3(Math.sin(angle) * Math.cos(tilt), Math.sin(tilt), Math.cos(angle) * Math.cos(tilt));
  let first = true;
  return {
    angle,
    update(dt, target) {
      middle.lerp(target, first ? 1 : smooth(6, dt));
      first = false;
      camera.position.copy(middle).addScaledVector(arm, distance * back(camera));
      camera.lookAt(middle);
    },
  };
}
