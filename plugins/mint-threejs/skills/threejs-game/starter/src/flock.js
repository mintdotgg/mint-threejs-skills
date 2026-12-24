import { seeded, spread } from "./kit/models.js";

/**
 * Sheep that graze, run from the driver, keep together and find their way in when they are near the gate. Pure rules without any drawing or
 * page, so that a test can play them a hundred times a second. `objects` are the models to move, one for each sheep.
 */
export function createFlock(objects, { pen, field, solids = [] }) {
  const inPen = (x, z, margin = 0) => Math.hypot(x - pen.x, z - pen.z) < pen.radius - margin;
  const flock = objects.map(object => ({ object, x: 0, z: 0, vx: 0, vz: 0, facing: 0, stride: 0, home: false, mood: 0, wish: null }));
  let random = seeded(3);
  return {
    flock,
    /** True for a sheep that has just come in. Call it once for each sheep and step. */
    arrived(sheep) {
      if (sheep.home || !inPen(sheep.x, sheep.z, 1.2)) return false;
      return (sheep.home = true);
    },
    reset() {
      random = seeded(3);
      const places = spread(flock.length, { radius: 15, gap: 3, seed: 12, free: (x, z) => z > -4 });
      flock.forEach((sheep, index) => Object.assign(sheep, { ...places[index], vx: 0, vz: 0, facing: places[index].turn, home: false, mood: 0, wish: null }));
    },
    step(dt, driver) {
      for (const sheep of flock) {
        // Everything that pulls or pushes a sheep adds up to the direction it wants.
        let ax = 0, az = 0, others = 0, sumX = 0, sumZ = 0, sumVx = 0, sumVz = 0;
        const dx = sheep.x - driver.position.x, dz = sheep.z - driver.position.z, near = Math.hypot(dx, dz) || 1;
        const afraid = sheep.home ? 0 : Math.max(0, 1 - near / 10);
        ax += (dx / near) * afraid * 24;
        az += (dz / near) * afraid * 24;
        for (const other of flock) {
          const ox = sheep.x - other.x, oz = sheep.z - other.z, apart = Math.hypot(ox, oz);
          if (other === sheep || other.home !== sheep.home || apart > 13 || apart < 1e-4) continue;
          if (apart < 1.7) { ax += (ox / apart) * (1.7 - apart) * 24; az += (oz / apart) * (1.7 - apart) * 24; }
          others += 1;
          sumX += other.x; sumZ += other.z; sumVx += other.vx; sumVz += other.vz;
        }
        if (others && !sheep.home) {
          // They stay together and run where the others run, the more so when they are scared. That is what makes them a flock.
          const together = 0.12 + afraid * 0.5;
          ax += (sumX / others - sheep.x) * together + (sumVx / others - sheep.vx) * 0.9;
          az += (sumZ / others - sheep.z) * together + (sumVz / others - sheep.vz) * 0.9;
        }
        if ((sheep.mood -= dt) < 0) { sheep.mood = 1 + random() * 3; sheep.wish = random() < 0.45 ? null : random() * Math.PI * 2; }
        if (sheep.wish !== null && !afraid) { ax += Math.sin(sheep.wish) * 2; az += Math.cos(sheep.wish) * 2; }
        // Near the gate they remember where home is.
        const toGate = Math.hypot(sheep.x - pen.x, sheep.z - (pen.z + pen.radius));
        if (!sheep.home && toGate < 11 && sheep.z > pen.z + 3) { ax += (pen.x - sheep.x) * 0.9; az += (pen.z - sheep.z) * 0.9; }
        if (sheep.home && !inPen(sheep.x, sheep.z, 1.5)) { ax += (pen.x - sheep.x) * 3; az += (pen.z - sheep.z) * 3; }
        const calm = Math.exp(-(afraid ? 1.5 : 2.4) * dt);
        sheep.vx = (sheep.vx + ax * dt) * calm;
        sheep.vz = (sheep.vz + az * dt) * calm;
        const pace = Math.hypot(sheep.vx, sheep.vz), most = 7.5;
        if (pace > most) { sheep.vx *= most / pace; sheep.vz *= most / pace; }
        sheep.x += sheep.vx * dt;
        sheep.z += sheep.vz * dt;
        for (const { x, z, radius } of solids) {
          const sx = sheep.x - x, sz = sheep.z - z, apart = Math.hypot(sx, sz) || 1e-6, touch = radius + 0.55;
          if (apart < touch) { sheep.x = x + (sx / apart) * touch; sheep.z = z + (sz / apart) * touch; }
        }
        const out = Math.hypot(sheep.x, sheep.z);
        if (out > field) { sheep.x *= field / out; sheep.z *= field / out; }
        if (pace > 0.25) {
          const turn = Math.atan2(sheep.vx, sheep.vz) - sheep.facing;
          sheep.facing += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, 8 * dt);
        }
        sheep.stride += dt * (3 + pace * 2.2);
        const hop = Math.min(1, pace / 3);
        sheep.object?.position.set(sheep.x, Math.abs(Math.sin(sheep.stride)) * 0.28 * hop, sheep.z);
        sheep.object?.rotation.set(Math.cos(sheep.stride) * 0.1 * hop, sheep.facing, 0);
      }
    },
  };
}
