import * as T from "three";
import { createBaron } from "ref/chime/baron";
import { laughingBell } from "ref/chime/bell";
import { rune, orbitPattern } from "ref/chime/echo";
import { felixLine, riddles, tones, errand } from "ref/chime/story";
import { Pack } from "./pack";

declare function saveData(name: string, content: string): Promise<void>;

async function words() {
  const script = {};
  for (const stage of [
    "",
    "confess",
    "bells",
    "stones",
    "return",
    "friends",
    "truth",
  ] as const) {
    const text = document.createElement("section");
    text.innerHTML = felixLine(stage || undefined);
    const choices = Array.from(text.querySelectorAll("button"), (button) => ({
      key: button.dataset.action,
      title: button.textContent,
    }));
    script[stage || "initial"] = {
      text: text.querySelector("p")!.textContent,
      choices,
      guide: errand(stage || undefined),
    };
  }
  await saveData(
    "chime.json",
    JSON.stringify({ script, riddles, tones }, null, 2) + "\n",
  );
}

export async function chime() {
  const pack = new Pack();
  const baron = createBaron();
  await pack.model("baron", baron.root, {
    rig: true,
    filter: (mesh) => mesh.isSkinnedMesh,
  });
  const reward = laughingBell();
  await pack.model("bell", reward.root.children[1], {
    local: true,
    merge: true,
  });
  const keys = ["snow", "spark", "heart", "orbit"];
  for (const [index, name] of keys.entries()) {
    const tex = index === 3 ? orbitPattern() : rune(index);
    const screen = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ map: tex, transparent: true }),
    );
    await pack.model(name, screen);
  }
  await pack.write("chime");
  await words();
}
