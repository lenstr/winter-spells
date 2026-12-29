import { strict as assert } from "node:assert";
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { launch } from "./browser";

export type Point = [number, number];

export interface View {
  page: string;
  message: string;
  buttons: Record<string, Point>;
  focus: string;
  size: Point;
  screen: Point;
  mobile: boolean;
  economy: boolean;
  player: number;
  device: number;
  hero: string;
  house: string;
  day: number;
  muted: boolean;
  levels: Record<"score" | "environment" | "effects", number>;
  playing: boolean;
  clock: number;
  draft: {
    name: string;
    slot: number;
    style: number;
    colour: number;
    robe: number;
  };
  winter: boolean;
  typing: boolean;
  angle: number;
  aim: string;
  aim_at: Point;
  aim_radius: number;
  candidates: Record<string, Point>;
  caught: number;
  dark: number;
  step: string;
  point: Point;
  partner: string;
  partner_visible: boolean;
  lessons: number[];
  stick: Point;
  hint: string;
  place: string;
  yaw: number;
  tilt: number;
  altitude: number;
  air: boolean;
  broom: boolean;
  route: string;
  cast: number;
  race: number;
  time: number;
  tray: Point;
  format: number;
  grid: boolean;
  portrait: boolean;
  theta: number;
  shots: number;
  zoom: number;
}

export async function serveGame(
  args: string[],
  folder = process.env.WEB_ROOT ?? "dist/web",
) {
  const files = new Set(await readdir(folder));
  const html = (await Bun.file(join(folder, "index.html")).text()).replace(
    '"args":[]',
    '"args":' + JSON.stringify(["--", ...args]),
  );
  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const name = new URL(request.url).pathname.slice(1) || "index.html";
      if (name === "index.html") {
        return new Response(html, {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      }
      if (files.has(name)) {
        return new Response(Bun.file(join(folder, name)));
      }
      return new Response(null, { status: 404 });
    },
  });
}

export class GamePage {
  private states: View[] = [];
  private changed = new Set<() => void>();
  private errors: string[] = [];
  constructor(
    readonly page: Page,
    readonly folder: string,
  ) {
    page.on("pageerror", (error) => this.errors.push(String(error)));
    page.on("console", (message) => {
      const text = message.text();
      if (text.startsWith("INPUT_STATE ")) {
        this.states = JSON.parse(text.slice(12));
        for (const update of Array.from(this.changed)) {
          update();
        }
      } else if (/SCRIPT ERROR|WebGL: INVALID|GL_INVALID|ERROR:/.test(text)) {
        this.errors.push(text.slice(0, 320));
      }
    });
  }

  get views() {
    return this.states;
  }

  view(slot = 0) {
    return this.states[slot];
  }

  checkErrors() {
    assert.deepEqual(this.errors, []);
  }

  until(check: (views: View[]) => boolean, label: string, timeout = 14000) {
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.changed.delete(update);
        const recent = this.states.map(({ buttons, ...view }) => ({
          ...view,
          buttons: Object.keys(buttons),
        }));
        reject(
          new Error(
            label +
              " / " +
              JSON.stringify(recent) +
              " / " +
              JSON.stringify(this.errors),
          ),
        );
      }, timeout);
      const update = () => {
        if (this.states.length && check(this.states)) {
          clearTimeout(timer);
          this.changed.delete(update);
          resolve();
        }
      };
      this.changed.add(update);
      update();
    });
  }

  at(name: string, slot = 0) {
    return this.until((v) => v[slot]?.page === name, "open " + name);
  }

  async next() {
    const snapshot = this.states;
    await this.until((v) => v !== snapshot, "next input sample");
  }

  async touch(id: string, slot = 0) {
    await this.until((v) => !!v[slot]?.buttons[id], "tap " + id);
    const [x, y] = this.view(slot).buttons[id];
    await this.page.touchscreen.tap(x, y);
  }

  async click(id: string, slot = 0) {
    await this.until((v) => !!v[slot]?.buttons[id], "click " + id);
    const [x, y] = this.view(slot).buttons[id];
    await this.page.mouse.click(x, y);
  }

  async save(label: string) {
    await this.page.screenshot({ path: join(this.folder, label + ".png") });
  }

  async ready() {
    await this.at("creator");
    await this.touch("submit");
    await this.at("assembly");
    await this.touch("skip");
    await this.at("play");
    await this.next();
  }
}

export interface GameOptions {
  density?: number;
  viewport?: { width: number; height: number };
  prepare?: (page: Page) => Promise<void>;
  args?: string[];
  touch?: boolean;
  mobile?: boolean;
}

export async function exercisePage(
  name: string,
  scenario: (game: GamePage) => Promise<void>,
  options: GameOptions = {},
) {
  const folder = join(process.env.WINTER_RESULTS ?? "build/inputs", name);
  await mkdir(folder, { recursive: true });
  const browser = await launch();
  const server = await serveGame([
    "--verify",
    "--inputs",
    ...(options.args ?? []),
  ]);
  try {
    const phone = options.mobile && process.argv.includes("--phone");
    const context = await browser.newContext({
      viewport: options.viewport ?? { width: 1280, height: 720 },
      hasTouch: options.touch ?? true,
      isMobile: options.mobile ?? false,
      deviceScaleFactor: options.density ?? (phone ? 2.8125 : 1),
      userAgent: phone
        ? "Mozilla/5.0 (Linux; Android 17) AppleWebKit/537.36 Chrome/159.0.0.0 Mobile Safari/537.36"
        : undefined,
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    const game = new GamePage(page, folder);
    if (options.prepare) {
      await options.prepare(page);
    }
    await page.goto(server.url.href + "index.html");
    try {
      await game.until((v) => v.length > 0, "start game", 43000);
      await page.locator("#loading").waitFor({ state: "hidden" });
      await game.next();
      await scenario(game);
      game.checkErrors();
      console.log("INPUT_PASS", name);
    } catch (error) {
      await game.save("failed");
      throw error;
    }
  } finally {
    await browser.close();
    server.stop(true);
  }
}
