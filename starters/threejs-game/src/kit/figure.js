import * as THREE from "three";

// The makers have different names for the same motion. The first one that a file has is taken.
const NAMES = {
  idle: ["idle", "unarmed_idle", "static"],
  walk: ["walk", "walking_a"],
  run: ["sprint", "run", "running_a"],
  jump: ["jump", "jump_start"],
  fall: ["fall", "jump_idle"],
  attack: ["attack-melee-right", "1h_melee_attack_chop", "attack"],
  kick: ["attack-kick-right", "unarmed_melee_attack_kick"],
  shoot: ["holding-both-shoot", "2h_ranged_shoot"],
  hit: ["hit_a", "hit"],
  die: ["die", "death_a"],
  cheer: ["emote-yes", "cheer"],
  sit: ["sit", "sit_chair_idle"],
  open: ["open", "show", "toggle-on"],
  close: ["close", "hide", "toggle-off"],
};

/**
 * Plays the motions of a model that has some: people, monsters, animals, chests.
 *
 *   const object = await loadModel("models/knight.glb", { height: 1.8 }), knight = createFigure(object);
 *   stage.onStep(dt => { walker.step(dt, input, view.angle); knight.follow(walker, dt); });
 *   knight.play("attack", { once: true });
 *
 * 'follow' chooses standing, walking, running, jumping and falling by itself, from anything with a 'velocity' in meters a second.
 * What does not walk (a chest, a windmill, somebody who sits) gets 'play' once and 'step(dt)' in every step.
 */
export function createFigure(object) {
  const clips = new Map((object.userData.animations ?? []).map(clip => [clip.name.toLowerCase(), clip]));
  const mixer = new THREE.AnimationMixer(object);
  const find = name => clips.get(name.toLowerCase()) ?? NAMES[name]?.map(other => clips.get(other)).find(Boolean);
  // How fast a motion walks by itself: a full cycle covers about 0.8 of the height, or 1.5 when running. With that the feet hardly slide.
  const height = object.userData.size?.y ?? 1.7, own = (name, share) => (find(name) ? (share * height) / find(name).duration : 0);
  const walks = own("walk", 0.8), runs = own("run", 1.5), within = speed => Math.min(2.2, Math.max(0.6, speed));
  let now = null, busy = 0, inAir = 0;

  const figure = {
    /** What the file itself calls its motions. All of them can be played by that name, too. */
    names: [...clips.values()].map(clip => clip.name),
    has: name => Boolean(find(name)),
    /**
     * Goes over to a motion, by one of the names above or the file's own, and repeats it. With 'once' it plays one time, and then walking
     * goes on; with 'stay' it holds its last moment, as for somebody who fell or a chest that is open. Gives back its length in seconds, 0 if the file has none.
     */
    play(name, { once = false, stay = false, fade = 0.15, speed = 1 } = {}) {
      const clip = find(name);
      if (!clip) return 0;
      const next = mixer.clipAction(clip), again = once || stay;
      next.setEffectiveTimeScale(speed);
      if (next !== now || again) {
        next.reset().setLoop(again ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
        next.clampWhenFinished = again;
        next.setEffectiveTimeScale(speed).setEffectiveWeight(1).play();
        if (now && now !== next) now.crossFadeTo(next, fade, false);
        now = next;
      }
      busy = stay ? Infinity : once ? clip.duration / speed - fade : 0;
      return clip.duration / speed;
    },
    /** At once back to how the file stands: a chest is shut again for a new round. A figure that fell gets up with play("idle"). */
    reset() { mixer.stopAllAction(); now = null; busy = 0; },
    step(dt) {
      busy -= dt;
      mixer.update(dt);
    },
    follow({ velocity, onGround = true }, dt) {
      const pace = Math.hypot(velocity.x, velocity.z);
      inAir = onGround ? 0 : inAir + dt;
      if (busy <= 0) {
        // A step down a curb is no fall.
        if (inAir > 0.12 && figure.has("fall")) figure.play(velocity.y > 1 && figure.has("jump") ? "jump" : "fall");
        else if (pace < 0.25 || !(walks || runs)) figure.play("idle", { fade: 0.2 });
        else if (walks && (pace < walks * 1.5 || !runs)) figure.play("walk", { speed: within(pace / walks) });
        else figure.play("run", { speed: within(pace / runs) });
      }
      figure.step(dt);
    },
  };
  return figure;
}
