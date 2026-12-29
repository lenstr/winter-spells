// Diagnostic runs only. Browser callbacks can stall while a new shader
// links or a large texture reaches the driver. Keep the GL stream intact:
// no forced finish, readback or changes to shader text / renderer settings.
import type { Page } from "playwright-core";

interface Program {
  id: number;
  shaders: string[];
  firstDraw?: number;
}
interface Event {
  ms: number;
  call: string;
  duration: number;
  program?: number;
  dimensions?: number[];
}
interface TextureTraffic {
  ms: number;
  bindings: number;
  parameters: number;
}
type TracedWindow = Window & {
  winterGL?: {
    programs: Program[];
    events: Event[];
    textures: TextureTraffic[];
  };
};

function attach() {
  const gl = WebGL2RenderingContext.prototype;
  const labels = new WeakMap<WebGLShader, string>();
  const programs = new WeakMap<WebGLProgram, Program>();
  const table: Program[] = [];
  const events: Event[] = [];
  const textures: TextureTraffic[] = [];
  (window as TracedWindow).winterGL = { programs: table, events, textures };
  // Shared fallback textures can switch sampler state on every material.
  // Count those frequent calls without reading the clock on each one.
  const bind = gl.bindTexture;
  const integer = gl.texParameteri;
  const scalar = gl.texParameterf;
  let bindings = 0;
  let parameters = 0;
  gl.bindTexture = function (target, texture) {
    bindings++;
    bind.call(this, target, texture);
  };
  gl.texParameteri = function (target, name, value) {
    parameters++;
    integer.call(this, target, name, value);
  };
  gl.texParameterf = function (target, name, value) {
    parameters++;
    scalar.call(this, target, name, value);
  };
  function collect(ms: number) {
    if (bindings || parameters) {
      textures.push({ ms, bindings, parameters });
      bindings = 0;
      parameters = 0;
    }
    requestAnimationFrame(collect);
  }
  requestAnimationFrame(collect);
  const source = gl.shaderSource;
  const create = gl.createProgram;
  const link = gl.attachShader;
  const use = gl.useProgram;
  let active: Program | undefined;

  function label(code: string) {
    const flags: string[] = [];
    for (const match of code.matchAll(
      /^\s*#define\s+([A-Z_0-9]+)(?:[ \t]+([0-9]+))?/gm,
    )) {
      flags.push(match[2] ? match[1] + "=" + match[2] : match[1]);
    }
    const names = Array.from(new Set(code.match(/\bm_[a-z_0-9]+/g) ?? []));
    return code.length + " " + flags.join(" ") + " | " + names.join(" ");
  }
  gl.shaderSource = function (shader, code) {
    labels.set(shader, label(code));
    source.call(this, shader, code);
  };
  gl.createProgram = function () {
    const program = create.call(this);
    if (program) {
      const record = { id: table.length, shaders: [] };
      table.push(record);
      programs.set(program, record);
    }
    return program;
  };
  gl.attachShader = function (program, shader) {
    programs.get(program)?.shaders.push(labels.get(shader) ?? "");
    return link.call(this, program, shader);
  };
  gl.useProgram = function (program) {
    active = program ? programs.get(program) : undefined;
    return use.call(this, program);
  };

  function hook(method: string) {
    const methods = gl as unknown as Record<
      string,
      (...values: unknown[]) => unknown
    >;
    const original = methods[method];
    const drawer = method.startsWith("draw");
    const programQuery =
      method.includes("Program") || method.includes("Uniform");
    if (!original) return;
    methods[method] = function (...args) {
      const began = performance.now();
      if (drawer && active && active.firstDraw === undefined)
        active.firstDraw = began;
      const result = Reflect.apply(original, this, args);
      const duration = performance.now() - began;
      if (duration > 0.85 || method === "linkProgram") {
        const program = programQuery
          ? programs.get(args[0] as WebGLProgram)
          : drawer
            ? active
            : undefined;
        const event: Event = {
          ms: began,
          call: method,
          duration,
          program: program?.id,
        };
        if (method === "texImage2D")
          event.dimensions = [Number(args[3]), Number(args[4])];
        if (method === "texSubImage2D")
          event.dimensions = [Number(args[4]), Number(args[5])];
        events.push(event);
      }
      return result;
    };
  }
  for (const name of [
    "linkProgram",
    "compileShader",
    "getProgramParameter",
    "getShaderParameter",
    "getActiveUniform",
    "getUniformLocation",
    "texImage2D",
    "texSubImage2D",
    "compressedTexImage2D",
    "texStorage2D",
    "bufferData",
    "bufferSubData",
    "drawArrays",
    "drawElements",
    "drawArraysInstanced",
    "drawElementsInstanced",
    "copyTexSubImage2D",
    "blitFramebuffer",
    "readPixels",
    "getBufferSubData",
    "getError",
  ])
    hook(name);
}

export async function traceGL(page: Page) {
  await page.addInitScript(attach);
}

export async function saveGL(page: Page, path: string) {
  const trace = await page.evaluate(() => (window as TracedWindow).winterGL);
  if (!trace?.programs.length) throw new Error("Missing graphics trace");
  await Bun.write(path, JSON.stringify(trace, null, 2));
  console.log("GL_PROGRAMS", trace.programs.length);
  const frames = trace.textures.length;
  if (frames) {
    const mean = (key: "bindings" | "parameters") =>
      Math.round(
        trace.textures.reduce((sum, item) => sum + item[key], 0) / frames,
      );
    console.log(
      "GL_TEXTURES",
      JSON.stringify({
        frames,
        bindings: mean("bindings"),
        parameters: mean("parameters"),
      }),
    );
  }
  const ranked = [...trace.events].sort((a, b) => b.duration - a.duration);
  for (const event of ranked.slice(0, 20)) {
    console.log("GL_EVENT", JSON.stringify(event));
  }
}
