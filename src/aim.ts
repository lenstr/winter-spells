import type { createWorld } from "./world";

// A pointer can hit a fast travelling book between two frames. Use the
// game's picking projection for the little gold corners as well as the cast.
export function wandFocus(
  canvas: HTMLCanvasElement,
  hud: HTMLElement,
  world: Awaited<ReturnType<typeof createWorld>>,
) {
  const ring = document.createElement("div");
  ring.id = "target";
  ring.hidden = true;
  ring.ariaHidden = "true";
  Object.assign(ring.style, {
    width: "100px",
    height: "100px",
    pointerEvents: "none",
    position: "absolute",
    top: "-50px",
    left: "-50px",
    filter: "drop-shadow(0 1px 2px #140820bc)",
  });
  const petal = "M-21 -38 Q-15 -42 -7 -42 M7 -42 Q15 -42 21 -38";
  const arms = [0, 90, 180, 270]
    .map(
      (angle) => `
    <g transform="rotate(${angle})">
      <path d="${petal}" stroke="#36204a" stroke-width="3.3" fill="none" opacity=".66"/>
      <path d="${petal}" stroke="#ffe6aa" stroke-width="1.85" fill="none"/>
      <path d="M0 -49L2 -44L6 -42L2 -40L0 -34L-2 -40L-6 -42L-2 -44Z" fill="#ffffdf" stroke="#bf7627" stroke-width=".66"/>
    </g>`,
    )
    .join("");
  ring.innerHTML = `<svg style="width:100%;height:100%" viewBox="-50 -50 100 100">${arms}</svg>`;
  hud.prepend(ring);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let mouse: { x: number; y: number } | undefined;
  let previous: string | number = -1;
  let time = 0;
  function hide() {
    if (!ring.hidden) {
      ring.hidden = true;
      canvas.style.cursor = "";
    }
    previous = -1;
  }
  function forget() {
    mouse = undefined;
    hide();
  }
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse" && !e.buttons) {
      mouse = { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener("pointerleave", forget);
  canvas.addEventListener("pointerdown", forget);
  window.addEventListener("keydown", forget);
  window.addEventListener("blur", forget);
  function update(dt: number, blocked: boolean, allowLamps: boolean) {
    if (!mouse || blocked) {
      hide();
      return;
    }
    const hit = world.pick(mouse.x, mouse.y, false, allowLamps);
    if (!hit) {
      hide();
      return;
    }
    if (previous !== hit.index) {
      previous = hit.index;
      time = 0;
      ring.hidden = false;
      canvas.style.cursor = "crosshair";
    }
    time += dt;
    const enter = reduce.matches ? 0 : Math.exp(-time * 23);
    const scale =
      Math.min(1.95, Math.max(0.61, hit.size / 39)) * (1 + 0.29 * enter);
    ring.style.opacity = String(1 - 0.64 * enter);
    ring.style.transform = `translate3d(${hit.x}px,${hit.y}px,0) scale(${scale}) rotate(${enter * 24}deg)`;
  }
  return { update, forget };
}
