import { Music } from "../src/music";
import { createWorld } from "../src/world";
import { loadSave, Trial } from "../src/rules";

const fps = 30;
const seconds = 27;
const sampleRate = 48000;
const canvas = document.querySelector("canvas")!;

async function show() {
  const save = loadSave(null);
  const world = await createWorld(canvas, save);
  const { traveler, view } = world;
  const audio = new OfflineAudioContext(2, seconds * sampleRate, sampleRate);
  let t = 0;
  let trial: Trial | null = null;
  const music = new Music(audio, () => t);
  await music.prepare();
  music.unlock();

  function courtyard(frame: number) {
    if (frame === 18) {
      world.flash(1);
      save.caught.push(1);
      music.play("star");
    }
    if (frame === 43) {
      traveler.keys.add("KeyW");
      traveler.keys.add("ShiftLeft");
    }
    if (frame === 84) {
      world.flash(4);
      save.caught.push(4);
      music.play("star", 1.12);
    }
    if (frame === 168) {
      traveler.keys.clear();
    }
  }

  function library(frame: number) {
    if (frame === 0) {
      save.hero = 1;
      world.move("hall");
      trial = new Trial("hall");
    }
    if (frame % 24 === 18 && frame < 120) {
      const book = [1, 3, 2, 4, 0][Math.floor(frame / 24)];
      world.flash(book);
      trial!.strike(book);
      music.book(book);
    }
    if (frame === 127) {
      world.celebrate();
    }
  }
  function orrery(frame: number) {
    if (!frame) {
      save.hero = 0;
      world.move("stars");
      trial = new Trial("stars");
    }
    if ([17, 56, 126].includes(frame)) {
      trial!.lifted = true;
      music.play("lift");
    }
    if ([48, 75, 146].includes(frame)) {
      const outcome = trial!.strike(0);
      if (outcome === "miss") {
        throw new Error("Пропущено лунное кольцо");
      }
      world.flash(0);
      music.release();
      music.play("star", 1.08);
    }
    if (frame === 152) {
      world.celebrate();
    }
  }
  function belfry(frame: number) {
    if (!frame) {
      trial = null;
      world.move("bells");
    }
    const sequence = [0, 1, 2, 1, 0, 2, 1];
    if (frame % 21 === 16 && frame < 147) {
      const bell = sequence[Math.floor(frame / 21)];
      world.flash(bell);
      music.bell(bell);
    }
  }
  function finale(frame: number) {
    if (frame === 0) {
      save.seals.push("bells", "hall", "stars");
      save.caught = Array.from({ length: 9 }, (_, i) => i);
      world.move("yard");
      music.play("fireworks");
      music.play("seal");
    }
    if (frame === 57) {
      world.miss(innerWidth * 0.51, innerHeight * 0.32);
      music.play("wand");
    }
    if (frame === 90) {
      music.play("star");
    }
  }

  // This camera pass uses the live meshes, projectiles, clock and real simulation.
  function frameAt(frame: number) {
    t = frame / fps;
    if (frame < 180) {
      courtyard(frame);
    } else if (frame < 330) {
      library(frame - 180);
    } else if (frame < 510) {
      orrery(frame - 330);
    } else if (frame < 660) {
      belfry(frame - 510);
    } else {
      finale(frame - 660);
    }
    trial?.tick(1 / fps);
    music.update(world.update(1 / fps, trial));
    const camera = view.camera;
    if (t < 6) {
      camera.position.x -= 0.37 * Math.cos(t * 0.69);
      camera.rotation.y = -0.018 * Math.cos(t * 0.69);
    } else if (t < 11) {
      camera.position.x += 0.66 * Math.sin((t - 8.5) * 0.51);
      camera.rotation.y = 0.066 * Math.sin((t - 8.5) * 0.51);
    } else if (t < 17) {
      camera.position.x += 0.42 * Math.sin((t - 14) * 0.45);
      camera.rotation.y = 0.042 * Math.sin((t - 14) * 0.45);
      camera.position.z -= 0.36;
      camera.position.y -= 0.18;
    } else if (t < 22) {
      const travel = (t - 17) / 5;
      camera.position.x += 0.13 + travel * 0.65;
      camera.position.y -= 0.26;
      camera.position.z -= 0.03 + 0.77 * travel;
      camera.rotation.y = 0.064 * travel;
      camera.rotation.x = 0.066;
    } else {
      camera.position.z += (t - 22) * 0.42 - 0.35;
      camera.rotation.x += 0.024 * (t - 22);
    }
    view.draw();
    return canvas.toDataURL("image/jpeg", 0.965).split(",")[1];
  }
  async function soundtrack() {
    const rendered = await audio.startRendering();
    const left = rendered.getChannelData(0);
    const right = rendered.getChannelData(1);
    const stereo = new Float32Array(rendered.length * 2);
    for (let i = 0; i < rendered.length; i++) {
      stereo[i * 2] = left[i];
      stereo[i * 2 + 1] = right[i];
    }
    const pcm = new Uint8Array(stereo.buffer);
    const parts: string[] = [];
    for (let i = 0; i < pcm.length; i += 16384) {
      parts.push(String.fromCharCode(...pcm.subarray(i, i + 16384)));
    }
    return btoa(parts.join(""));
  }
  return { frameAt, soundtrack, frames: fps * seconds, fps, sampleRate };
}
declare global {
  interface Window {
    show: ReturnType<typeof show>;
  }
}
window.show = show();
