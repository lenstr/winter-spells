import { pins, relief, castlePlan, railPlan } from "ref/cartography";
import { townMap } from "ref/rail/townMap";
import { harbourMap } from "ref/harbour/atlas";
import { airChart } from "ref/skyway/chart";

declare function saveSprite(
  category: string,
  name: string,
  value: string,
): Promise<void>;
declare function saveGuide(name: string, value: object): Promise<void>;

function illustration(markup: string) {
  const block = document.createElement("section");
  block.innerHTML = markup;
  return block;
}

async function draw(
  art: HTMLElement,
  name: string,
  selector = ".relief",
  width = 1600,
  height = 880,
) {
  const source = art.querySelector<SVGSVGElement>(selector);
  if (!source) {
    throw new Error("Missing artwork " + name);
  }
  source.setAttribute("width", String(width));
  source.setAttribute("height", String(height));
  source.removeAttribute("style");
  const document = new XMLSerializer().serializeToString(source);
  const image = new Image();
  image.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(document);
  await image.decode();
  const canvas = window.document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const brush = canvas.getContext("2d")!;
  brush.drawImage(image, 0, 0);
  const bytes = canvas.toDataURL("image/webp", 0.96);
  await saveSprite("atlas", name, bytes.substring(bytes.indexOf(",") + 1));
}

// Only illustration-space percentages are imported. The playable position,
// access route and camera heading come from the corresponding Godot marker.
function coordinates(chart: HTMLElement) {
  const result: Record<string, number[]> = {};
  for (const stop of chart.querySelectorAll<HTMLButtonElement>(".atlas-stop")) {
    const action = stop.dataset.action!;
    const key = action === "station" ? "platform" : action.split("-")[1];
    result[key] = [parseFloat(stop.style.left), parseFloat(stop.style.top)];
  }
  return result;
}

export async function charts() {
  const origin = { x: 0, z: 0 };
  const flowers = illustration(townMap(origin, 0));
  const port = illustration(harbourMap(origin, 0));
  await draw(illustration(relief()), "valley");
  await draw(illustration(castlePlan()), "castle");
  await draw(illustration(railPlan()), "rail");
  await draw(flowers, "flowers");
  await draw(port, "harbour");
  await saveGuide("atlas", {
    valley: pins,
    flowers: coordinates(flowers),
    harbour: coordinates(port),
  });
  for (const mode of ["sky", "walk"] as const) {
    const air = illustration(airChart(origin, 0, mode));
    await draw(air, mode);
    await draw(air, mode + "_marker", ".sky-rider", 224, 184);
    if (mode === "sky") {
      for (const place of ["home", "0", "1"]) {
        await draw(
          air,
          "stop_" + place,
          '[data-action="fly-' + place + '"] > svg',
          480,
          392,
        );
      }
    }
  }
}
