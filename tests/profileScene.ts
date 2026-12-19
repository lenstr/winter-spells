import { randomSequence, vec } from "../src/art";
import { playIndex } from "../src/academic/plan";
import { firstDayOfSeason, type Season } from "../src/calendar";
import { second, split } from "../src/duo";
import { floorHeight, sites } from "../src/land";
import { partner } from "../src/partner";
import { loadSave } from "../src/rules";
import { createWorld } from "../src/world";

export type Route =
  | "yard"
  | "gate"
  | "hall"
  | "bells"
  | "lake"
  | "forest"
  | "flight"
  | "harbour"
  | "approach"
  | "stairs"
  | "train";

export type Sample = {
  update: number;
  draw: number;
  calls: number;
  triangles: number;
  x: number;
  y: number;
  z: number;
  gpu?: number;
};

function gpuTimer(gl: WebGL2RenderingContext) {
  const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2");
  const pending = new Map<WebGLQuery, Sample>();
  function collect() {
    if (!timer) {
      return;
    }
    const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
    for (const [query, sample] of pending) {
      if (!disjoint) {
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
          break;
        }
        sample.gpu = gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6;
      }
      gl.deleteQuery(query);
      pending.delete(query);
    }
  }
  function begin() {
    if (!timer) {
      return;
    }
    collect();
    const query = gl.createQuery();
    if (query) {
      gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      return query;
    }
  }
  function end(query: WebGLQuery, sample: Sample) {
    gl.endQuery(timer.TIME_ELAPSED_EXT);
    pending.set(query, sample);
  }
  return { begin, end, collect };
}

async function setup() {
  const canvas = document.querySelector("canvas")!;
  const save = loadSave(null);
  save.day = firstDayOfSeason(document.body.dataset.season as Season);
  const world = await createWorld(canvas, save);
  const { traveler, view } = world;
  const refresh = split ? partner(world, save, second) : undefined;
  const { renderer } = view;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const debug = gl.getExtension("WEBGL_debug_renderer_info");
  const timer = document.body.dataset.gpu ? gpuTimer(gl) : undefined;
  renderer.info.autoReset = false;
  let route: Route = "yard";
  let tick = 0;
  let seed = 5956;
  // Three uses Math.random for UUIDs during loading. Start a separate
  // deterministic stream at each particle source, even on a tick when
  // the player meets someone while kicking up snow.
  const contact = traveler.contact;
  Object.defineProperty(traveler, "contact", {
    get() {
      Math.random = randomSequence(seed ^ 0x7f4a7c15);
      return contact;
    },
  });
  const tip = traveler.tip;
  traveler.tip = () => {
    Math.random = randomSequence(seed);
    return tip();
  };
  function advance(dt: number) {
    seed = (seed + 0x9e3779b9) >>> 0;
    world.update(dt, null);
  }

  function start(next: Route) {
    route = next;
    tick = 0;
    traveler.flight.reset();
    const place = route === "hall" || route === "bells" ? route : "yard";
    world.pose(place);
    if (route === "gate") {
      traveler.reset("yard", vec(0, 0, 28), 0);
    } else if (route === "forest") {
      traveler.reset("yard", vec(-47, floorHeight(-47, 267), 267), 1.94);
    } else if (route === "lake") {
      const { x, z, angle } = sites.lake;
      traveler.reset("yard", vec(x, 0, z), angle);
    } else if (route === "harbour") {
      traveler.journey.town = 1;
      traveler.relocate(traveler.journey.alight());
    } else if (route === "approach") {
      traveler.reset("yard", vec(sites.yard.x, 0, 4), Math.PI);
    } else if (route === "train") {
      traveler.relocate(traveler.journey.alight());
    }
    view.setLighting(place, traveler.pos, 1);
    for (let i = 0; i < 30; i++) {
      advance(1 / 30);
    }
    if (route === "flight" && !traveler.flyTo(1)) {
      throw new Error("Не удалось взлететь");
    }
  }

  // Keep the first 40 ticks stationary for the usual shader warm-up.
  // Exercise the same boarding, seat and exit actions as the train UI.
  function travel() {
    const { journey } = traveler;
    if (route === "approach" || route === "stairs") {
      if (tick === 40) {
        if (route === "stairs") {
          traveler.guide("hall", -1, undefined, playIndex);
        } else {
          traveler.guide("forest");
        }
        traveler.keys.add("KeyG");
      } else if (route === "stairs" && tick === 220) {
        traveler.guide("yard");
        traveler.keys.add("KeyG");
      }
    } else if (tick === 40) {
      traveler.relocate(journey.board());
    } else if (tick === 56) {
      traveler.relocate(journey.sit(traveler.pos));
    } else if (tick === 72) {
      journey.depart(1);
    } else if (tick === 175) {
      if (!journey.arrived || journey.town !== 1) {
        throw new Error("Поезд не прибыл в Гавань");
      }
      traveler.relocate(journey.alight());
    }
  }

  function step(): Sample {
    // Match the expedition tests on the long crossing. Turn the lens on
    // foot, including both edges of the frustum and the reflected scene.
    const traveling =
      route === "approach" || route === "train" || route === "stairs";
    const dt = route === "flight" || traveling ? 0.08 : 1 / 60;
    if (!traveling && route !== "flight") {
      traveler.orbit(2.4 * Math.cos(tick / 27), 0.39 * Math.sin(tick / 19));
    }
    renderer.info.reset();
    const before = performance.now();
    if (traveling) {
      travel();
    }
    tick++;
    refresh?.(dt, false);
    advance(dt);
    const query = timer?.begin();
    const updated = performance.now();
    view.draw();
    const drawn = performance.now();
    const { calls, triangles } = renderer.info.render;
    const sample: Sample = {
      update: updated - before,
      draw: drawn - updated,
      calls,
      triangles,
      x: traveler.pos.x,
      y: traveler.pos.y,
      z: traveler.pos.z,
    };
    if (query) {
      timer!.end(query, sample);
    }
    return sample;
  }
  return {
    start,
    step,
    view,
    capture: () => canvas.toDataURL("image/png").split(",")[1],
    collect: () => timer?.collect(),
    flying: () => traveler.flight.active,
    memory: () => ({ ...renderer.info.memory }),
    size: [canvas.width, canvas.height],
    adapter: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : "unknown",
  };
}

declare global {
  interface Window {
    profileScene: ReturnType<typeof setup>;
  }
}
window.profileScene = setup();
