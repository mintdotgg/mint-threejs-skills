import * as THREE from "three";

// [wave, from Hz, to Hz, seconds, loudness] for each tone, played one after another.
const SOUNDS = {
  pickup: [["sine", 660, 660, 0.07, 0.25], ["sine", 990, 990, 0.14, 0.25]],
  jump: [["triangle", 260, 520, 0.16, 0.22]],
  hit: [["square", 160, 50, 0.16, 0.18]],
  step: [["triangle", 110, 70, 0.05, 0.12]],
  tick: [["sine", 880, 880, 0.05, 0.15]],
  win: [["triangle", 523, 523, 0.12, 0.25], ["triangle", 659, 659, 0.12, 0.25], ["triangle", 784, 784, 0.12, 0.25], ["triangle", 1047, 1047, 0.4, 0.25]],
  lose: [["triangle", 392, 392, 0.18, 0.22], ["triangle", 330, 330, 0.18, 0.22], ["triangle", 262, 247, 0.5, 0.22]],
};

/** Small sounds without files. Browsers allow sound only after a key or a touch, so call `sound.wake()` from the start button. */
export function createSound({ volume = 0.6 } = {}) {
  let context, output, muted = false;
  return {
    wake() {
      context ??= new AudioContext();
      if (!output) {
        output = context.createGain();
        output.gain.value = muted ? 0 : volume;
        output.connect(context.destination);
      }
      void context.resume();
    },
    get muted() { return muted; },
    mute(value = !muted) { muted = value; if (output) output.gain.value = muted ? 0 : volume; },
    /** `pitch` above 1 is higher. Raise it with every catch in a row, or vary it a little so that nothing sounds twice the same. */
    play(name, { pitch = 1, loud = 1 } = {}) {
      if (!context || muted) return;
      let at = context.currentTime;
      for (const [wave, from, to, seconds, level] of SOUNDS[name] ?? []) {
        const tone = context.createOscillator(), gain = context.createGain();
        tone.type = wave;
        tone.frequency.setValueAtTime(from * pitch, at);
        tone.frequency.exponentialRampToValueAtTime(to * pitch, at + seconds);
        gain.gain.setValueAtTime(level * loud, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
        tone.connect(gain).connect(output);
        tone.start(at);
        tone.stop(at + seconds);
        at += seconds * 0.85;
      }
    },
  };
}

/** Little cubes that fly up, fall and shrink: dust, sparks, confetti. One draw call for all of them. */
export function createBursts(scene, { most = 240, size = 0.16 } = {}) {
  const cubes = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshStandardMaterial({ roughness: 0.7 }), most);
  const parts = Array.from({ length: most }, () => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), left: 0, life: 1 }));
  const matrix = new THREE.Matrix4(), color = new THREE.Color();
  let next = 0;
  cubes.frustumCulled = false;
  for (let index = 0; index < most; index += 1) {
    cubes.setMatrixAt(index, matrix.makeScale(0, 0, 0));
    cubes.setColorAt(index, color.set("#fff"));
  }
  scene.add(cubes);
  return {
    burst(point, { count = 14, colors = ["#fff"], speed = 4, life = 0.7 } = {}) {
      for (let made = 0; made < count; made += 1) {
        const part = parts[next], angle = Math.random() * Math.PI * 2, wide = Math.random() * speed * 0.6;
        part.at.copy(point);
        part.way.set(Math.cos(angle) * wide, speed * (0.5 + Math.random() * 0.6), Math.sin(angle) * wide);
        part.left = part.life = life * (0.7 + Math.random() * 0.6);
        cubes.setColorAt(next, color.set(colors[made % colors.length]));
        next = (next + 1) % most;
      }
      cubes.instanceColor.needsUpdate = true;
    },
    update(dt) {
      parts.forEach((part, index) => {
        if (part.left <= 0) return;
        part.left -= dt;
        part.way.y -= 12 * dt;
        part.at.addScaledVector(part.way, dt);
        const scale = Math.max(0, part.left / part.life);
        matrix.makeRotationY(part.left * 9).scale(new THREE.Vector3(scale, scale, scale)).setPosition(part.at);
        cubes.setMatrixAt(index, matrix);
      });
      cubes.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Shakes the picture after a hit. Call `shake.apply(dt)` after the camera has been placed. Off for people who asked for less motion. */
export function createShake(camera) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let force = 0, time = 0;
  return {
    add(amount) { if (!calm) force = Math.min(1, force + amount); },
    apply(dt) {
      if (force <= 0.001) return;
      time += dt;
      const size = force * force * 0.35;
      camera.position.x += Math.sin(time * 61) * size;
      camera.position.y += Math.sin(time * 47 + 1) * size;
      force *= Math.exp(-6 * dt);
    },
  };
}
