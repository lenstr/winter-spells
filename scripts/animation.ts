import { vec } from "../src/art";
import { sites, placeAt } from "../src/land";
import { Music } from "../src/music";
import { createWorld } from "../src/world";
import { loadSave, Trial } from "../src/rules";

const fps = 30;
const seconds = 48;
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
      traveler.guide("hall");
    }
    if (frame === 84) {
      world.flash(4);
      save.caught.push(4);
      music.play("star", 1.12);
    }
  }

  function library(frame: number) {
    if (frame === 0) {
      if (placeAt(traveler.pos) !== "hall") {
        throw new Error("Маршрут через часовой проход не завершён");
      }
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
      save.hero = 1;
      world.pose("stars");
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
      save.hero = 0;
      world.pose("bells");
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
      world.pose("yard");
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

  function outdoors(destination: "hut" | "lake") {
    const site = sites[destination];
    world.pose("yard");
    traveler.reset("yard", vec(site.x, 0, site.z), site.angle);
  }

  function cottage(frame: number) {
    if (frame === 0) {
      outdoors("hut");
      const keeper = world.actors.find((actor) => actor.id === "keeper")!;
      traveler.face(keeper.root.position);
    }
    if (frame === 49) {
      world.enchant(vec(-20.4, 3.54, 42));
      music.play("wand");
    }
  }

  function lake(frame: number) {
    if (frame === 0) {
      outdoors("lake");
      world.quests.begin("lake");
    }
    const index = (frame - 14) / 15;
    if (Number.isInteger(index) && index >= 0 && index < 7) {
      world.flash(index);
      world.quests.strike(index);
      music.play("star", 0.86 + index * 0.055);
    }
  }

  function flight(frame: number) {
    if (frame === 0) {
      world.pose("yard");
    }
    if (frame === 8) {
      if (!traveler.takeOff()) {
        throw new Error("Не удалось взлететь со двора");
      }
      world.celebrate();
      music.play("lift");
    }
    if (frame === 53) {
      world.quests.begin("race");
      traveler.keys.add("KeyW");
    }
    if (frame === 174) {
      world.quests.cancel();
      traveler.keys.add("KeyA");
    }
    if (frame === 235) {
      traveler.keys.delete("KeyA");
      traveler.keys.add("KeyC");
    }
  }

  // This camera pass uses the live meshes, projectiles, clock and real simulation.
  function frameAt(frame: number) {
    t = frame / fps;
    if (frame < 240) {
      courtyard(frame);
    } else if (frame < 390) {
      library(frame - 240);
    } else if (frame < 570) {
      orrery(frame - 390);
    } else if (frame < 720) {
      belfry(frame - 570);
    } else if (frame < 870) {
      finale(frame - 720);
    } else if (frame < 990) {
      cottage(frame - 870);
    } else if (frame < 1110) {
      lake(frame - 990);
    } else {
      flight(frame - 1110);
    }
    trial?.tick(1 / fps);
    const state = world.update(1 / fps, trial);
    if (state.event === "gate") {
      music.play("star", 1 + world.quests.count * 0.076);
      world.celebrate();
    }
    music.update(state);
    const camera = view.camera;
    if (t < 2.5) {
      const pan = Math.max(0, 1 - t / 2.5);
      camera.position.x -= 0.37 * pan;
      camera.rotation.y -= 0.018 * pan;
    } else if (t >= 8 && t < 13) {
      const slide = 0.54 * Math.sin((t - 8) * 0.44);
      camera.translateX(slide);
      camera.rotation.y += 0.105 * slide;
    } else if (t >= 13 && t < 19) {
      camera.translateX(0.42 * Math.sin((t - 16) * 0.45));
      camera.rotation.y += 0.042 * Math.sin((t - 16) * 0.45);
      camera.translateZ(-0.36);
      camera.position.y -= 0.18;
    } else if (t >= 19 && t < 24) {
      const travel = (t - 19) / 5;
      camera.translateX(0.13 + travel * 0.65);
      camera.position.y -= 0.26;
      camera.translateZ(-0.03 - 0.77 * travel);
      camera.rotation.y += 0.064 * travel;
      camera.rotation.x = 0.066;
    } else if (t >= 24 && t < 29) {
      camera.position.z += (t - 24) * 0.42 - 0.35;
      camera.rotation.x += 0.024 * (t - 24);
    } else if (t >= 29 && t < 33) {
      camera.translateX(-1.22 + 0.19 * (t - 31));
      camera.rotation.y += 0.03 * (t - 31);
      camera.translateZ(0.4 - (t - 29) * 0.3);
    } else if (t >= 33 && t < 37) {
      camera.translateX(0.33 * (t - 35));
      camera.rotation.y += 0.032 * (t - 35);
      camera.rotation.x -= 0.038;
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
