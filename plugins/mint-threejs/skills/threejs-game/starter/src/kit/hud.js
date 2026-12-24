const STYLE = `
.hud{position:fixed;inset:0;pointer-events:none;color:#fff;font:600 17px/1.35 system-ui,sans-serif;text-shadow:0 1px 3px #0009;z-index:8}
.hud-bar{position:absolute;top:max(14px,env(safe-area-inset-top));left:max(16px,env(safe-area-inset-left));right:max(16px,env(safe-area-inset-right));display:flex;gap:20px;align-items:center}
.hud-bar span{font-variant-numeric:tabular-nums}
.hud-bar .hud-space{flex:1}
.hud button{pointer-events:auto;cursor:pointer;border:0;border-radius:12px;padding:13px 26px;min-height:48px;font:700 18px system-ui,sans-serif;background:#ffd23f;color:#222}
.hud button:hover{background:#ffdf73}
.hud button:focus-visible{outline:3px solid #fff;outline-offset:3px}
.hud button.hud-small{padding:8px 14px;min-height:40px;font-size:15px;background:#0006;color:#fff}
.hud-note{position:absolute;top:22%;left:0;right:0;text-align:center;font-size:clamp(24px,5vw,40px);opacity:0;transition:opacity .25s}
.hud-card{position:absolute;inset:0;display:grid;place-items:safe center;overflow:auto;padding:20px;background:#0007;pointer-events:auto;text-shadow:none}
.hud-card[hidden]{display:none}
.hud-card>div{max-width:420px;background:#fff;color:#222;border-radius:20px;padding:26px 28px;text-align:center;font-weight:500}
.hud-card h1{margin:0 0 8px;font-size:30px;line-height:1.15}
.hud-card p{margin:0 0 18px;white-space:pre-line}
@media (max-height:460px){.hud-card{padding:8px}.hud-card>div{max-width:520px;padding:12px 18px;font-size:14px}.hud-card h1{font-size:22px;margin:0 0 4px}.hud-card p{margin:0 0 8px}}
`;

/**
 * Text over the game: values at the top, a short note in the middle, and a card for start, pause and end.
 *
 *   const hud = createHud({ score: "Score", time: "Time" });
 *   await hud.card({ title: "Sheep Rush", text: "Bring them home.", button: "Play" });
 *   hud.set("score", 3);
 *   hud.note("Go!");
 */
export function createHud(values, { onSound } = {}) {
  const style = document.createElement("style");
  style.textContent = STYLE;
  document.head.append(style);
  const root = document.createElement("div");
  root.className = "hud";
  root.innerHTML = '<div class="hud-bar"></div><div class="hud-note" role="status"></div><div class="hud-card" hidden><div role="dialog" aria-modal="true"><h1></h1><p></p><button type="button"></button></div></div>';
  document.body.append(root);
  const [bar, note, card] = root.children, [title, text, button] = card.firstChild.children, cells = {};
  for (const [name, label] of Object.entries(values)) {
    const cell = document.createElement("span");
    cells[name] = document.createElement("b");
    cell.append(`${label} `, cells[name]);
    bar.append(cell);
  }
  bar.append(Object.assign(document.createElement("i"), { className: "hud-space" }));
  if (onSound) {
    const sound = Object.assign(document.createElement("button"), { type: "button", className: "hud-small", textContent: "Sound on" });
    // It gives the keyboard back at once, or the next Space would press it again instead of making the player jump.
    sound.addEventListener("click", () => { sound.textContent = onSound() ? "Sound off" : "Sound on"; sound.blur(); });
    bar.append(sound);
  }
  // A key that is still held from the game must not press the button of a card that has just come.
  let pressedHere = false;
  button.addEventListener("keydown", event => { if (event.repeat) event.preventDefault(); else pressedHere = true; });
  button.addEventListener("keyup", event => { if (!pressedHere) event.preventDefault(); pressedHere = false; });
  let fading = 0;
  return {
    set(name, value) { if (cells[name].textContent !== String(value)) cells[name].textContent = value; },
    note(words, seconds = 1.4) {
      note.textContent = words;
      note.style.opacity = 1;
      clearTimeout(fading);
      fading = setTimeout(() => { note.style.opacity = 0; }, seconds * 1000);
    },
    /** Shows the card and waits until its button is pressed. */
    card(words) {
      title.textContent = words.title;
      text.textContent = words.text;
      button.textContent = words.button;
      card.hidden = button.hidden = pressedHere = false;
      button.focus({ preventScroll: true });
      return new Promise(done => button.addEventListener("click", () => { card.hidden = true; done(); }, { once: true }));
    },
    loading(share) {
      card.hidden = false;
      title.textContent = "Loading";
      text.textContent = `${Math.round(share * 100)} %`;
      button.hidden = share < 1;
    },
    fail(error) {
      card.hidden = button.hidden = false;
      title.textContent = "Something went wrong";
      text.textContent = error.message;
      button.textContent = "Reload";
      button.addEventListener("click", () => location.reload());
    },
  };
}

/** The best result, kept in the browser. Storage can be closed to a game that runs in a frame on somebody's page: then there is no record. */
export function createRecord(name, better = (now, before) => now < before) {
  const read = () => { try { return Number(localStorage.getItem(name)) || null; } catch { return null; } };
  return {
    read,
    /** Keeps a result if it is the first or a better one, and returns the best. */
    offer(result) {
      const before = read(), best = before === null || better(result, before) ? result : before;
      try { localStorage.setItem(name, best); } catch { /* no record then */ }
      return best;
    },
  };
}
