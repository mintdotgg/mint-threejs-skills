const KEYS = {
  KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  Space: "jump", ShiftLeft: "run", ShiftRight: "run", KeyE: "action", Enter: "action",
};

/**
 * Keyboard, mouse, gamepad and touch as one thing.
 *
 *   const input = createInput(stage.canvas);
 *   input.x, input.y            // -1 to 1: right and forward
 *   input.takeLook()            // how far the view was dragged since the last call, in radians: { x, y }
 *   input.held("jump")          // is down now
 *   input.pressed("action")     // true once for each press
 *
 * On a touch screen the left half is a joystick that appears under the thumb, the right half turns the view, and each name in
 * `buttons` gets a round button. `stick: "anywhere"` makes the whole screen the joystick, for driving games, whose camera turns by itself.
 * Call input.update() once per step, before reading it.
 */
export function createInput(canvas, { buttons = [], stick: area = "left", lookSpeed = 0.005 } = {}) {
  const down = new Set(), fresh = new Map(), look = { x: 0, y: 0 }, stick = { x: 0, y: 0 }, pad = { x: 0, y: 0 }, padDown = new Set();
  const state = { x: 0, y: 0, touch: matchMedia("(pointer: coarse)").matches };
  const listeners = new AbortController(), { signal } = listeners;
  // A press counts for a tenth of a second, so a jump pressed just before landing still happens and an old one does not.
  const press = name => { if (!down.has(name)) fresh.set(name, 6); down.add(name); };

  addEventListener("keydown", event => {
    const name = KEYS[event.code];
    // Typing in a field, shortcuts such as Ctrl+S, and Space or Enter on a button are not for the game. Other keys are, also when the
    // sound button was pressed last and still has the focus.
    const field = event.target.closest?.("input, textarea, select"), pressing = event.target.closest?.("button") && ["Space", "Enter"].includes(event.code);
    if (!name || field || pressing || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (!event.repeat) press(name);
  }, { signal });
  addEventListener("keyup", event => { down.delete(KEYS[event.code]); }, { signal });
  addEventListener("blur", () => down.clear(), { signal });

  const ring = document.createElement("div"), knob = document.createElement("div");
  ring.style.cssText = "position:fixed;width:112px;height:112px;margin:-56px 0 0 -56px;border-radius:50%;background:#0003;border:2px solid #fff8;pointer-events:none;display:none;z-index:5";
  knob.style.cssText = "position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;background:#fffc";
  ring.append(knob);
  document.body.append(ring);
  const fingers = new Map();
  canvas.addEventListener("pointerdown", event => {
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    const left = event.pointerType === "touch" && (area === "anywhere" || event.clientX < innerWidth / 2) && ![...fingers.values()].some(finger => finger.left);
    if (event.pointerType === "touch") state.touch = true;
    fingers.set(event.pointerId, { left, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    if (left) Object.assign(ring.style, { display: "block", left: `${event.clientX}px`, top: `${event.clientY}px` });
  }, { signal });
  canvas.addEventListener("pointermove", event => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    if (finger.left) {
      const dx = event.clientX - finger.startX, dy = event.clientY - finger.startY, far = Math.max(1, Math.hypot(dx, dy) / 48);
      stick.x = dx / far / 48;
      stick.y = -dy / far / 48;
      knob.style.transform = `translate(${dx / far}px, ${dy / far}px)`;
    } else {
      look.x += (event.clientX - finger.x) * lookSpeed;
      look.y += (event.clientY - finger.y) * lookSpeed;
    }
    finger.x = event.clientX;
    finger.y = event.clientY;
  }, { signal });
  const lift = event => {
    if (fingers.get(event.pointerId)?.left) {
      stick.x = stick.y = 0;
      ring.style.display = "none";
      knob.style.transform = "";
    }
    fingers.delete(event.pointerId);
  };
  for (const name of ["pointerup", "pointercancel"]) canvas.addEventListener(name, lift, { signal });

  const row = document.createElement("div");
  row.style.cssText = "position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(24px,env(safe-area-inset-bottom));display:none;gap:14px;z-index:6";
  for (const name of buttons) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = name[0].toUpperCase() + name.slice(1);
    button.style.cssText = "width:76px;height:76px;border-radius:50%;border:2px solid #fff8;background:#0005;color:#fff;font:600 14px system-ui;touch-action:none;user-select:none;-webkit-user-select:none";
    button.addEventListener("pointerdown", event => { event.preventDefault(); button.setPointerCapture(event.pointerId); press(name); }, { signal });
    for (const end of ["pointerup", "pointercancel"]) button.addEventListener(end, () => down.delete(name), { signal });
    row.append(button);
  }
  document.body.append(row);

  return Object.assign(state, {
    update() {
      for (const [name, steps] of fresh) steps > 0 ? fresh.set(name, steps - 1) : fresh.delete(name);
      const gamepad = [...(navigator.getGamepads?.() ?? [])].find(Boolean), axis = value => (Math.abs(value ?? 0) > 0.16 ? value : 0);
      pad.x = axis(gamepad?.axes[0]);
      pad.y = -axis(gamepad?.axes[1]);
      look.x += axis(gamepad?.axes[2]) * 0.05;
      look.y += axis(gamepad?.axes[3]) * 0.03;
      for (const [index, name] of [[0, "jump"], [2, "action"], [7, "run"]]) {
        const on = Boolean(gamepad?.buttons[index]?.pressed);
        if (on && !padDown.has(name)) { padDown.add(name); press(name); }
        if (!on && padDown.delete(name)) down.delete(name);
      }
      const x = (down.has("right") ? 1 : 0) - (down.has("left") ? 1 : 0) + stick.x + pad.x;
      const y = (down.has("up") ? 1 : 0) - (down.has("down") ? 1 : 0) + stick.y + pad.y;
      // Two keys together must not be faster than one.
      const far = Math.max(1, Math.hypot(x, y));
      state.x = x / far;
      state.y = y / far;
      row.style.display = state.touch && buttons.length ? "flex" : "none";
    },
    held: name => down.has(name),
    pressed: name => fresh.delete(name),
    takeLook() { const taken = { ...look }; look.x = look.y = 0; return taken; },
    dispose() { listeners.abort(); ring.remove(); row.remove(); },
  });
}
