import { sky } from "ref/dream";

declare function saveData(name: string, value: string): Promise<void>;

// Keep the vector drawings at their native aspect ratios. Godot animates the
// orbit, the two celestial bodies and the bank of clouds independently.
export async function dream() {
  const template = document.createElement("template");
  template.innerHTML = sky();
  const part = (name: string) =>
    template.content.querySelector(".dream-" + name) as SVGElement;
  const orbit = part("orbit");
  const defs = orbit.querySelector("defs")!;
  function paint(
    name: string,
    body: string,
    width = 480,
    height = 480,
    box = "-110 -110 220 220",
  ) {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" viewBox="' +
      box +
      '">' +
      body +
      "</svg>";
    return saveData("dream-" + name + ".svg", svg.replace(/[ \t]+$/gm, ""));
  }
  for (const name of ["sun", "moon"]) {
    const body = part(name);
    body.querySelectorAll("use").forEach((e) => e.remove());
    await paint(name, defs.outerHTML + body.outerHTML);
  }
  const sea = part("clouds");
  const colors = ["#353969", "#1b2048", "#0c1432"];
  const edge = ["#f1bb99", "#e6bbe3", "#bfbbea"];
  for (const [index, path] of Array.from(
    sea.querySelectorAll("path"),
  ).entries()) {
    path.setAttribute("fill", colors[index]);
    path.setAttribute("stroke", edge[index]);
    path.setAttribute("stroke-width", "1.7");
    path.setAttribute("stroke-opacity", String(0.45 - index * 0.11));
  }
  await paint("clouds", sea.innerHTML, 1800, 600, "0 0 1200 400");
}
