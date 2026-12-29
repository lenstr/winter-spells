import * as T from "three";
import { snowMarks } from "ref/imprints";
import { snowfall } from "ref/snowfall";
import { charts } from "./charts";
import { landscape } from "./terrain";
import { pieces } from "./courtyard";
import { starGarden, moonPuzzle } from "ref/magic";
import { owlPost } from "ref/letter";
import { pathsToSchool } from "./routes";
import { artwork, icon } from "ref/icons";
import { keepsakes, picture } from "ref/inventory";
import { Pack } from "./pack";
import { randomSequence, stoneReady } from "ref/art";
import { createWalks } from "ref/castle/walks";
import { createWizard, createFox } from "ref/characters";
import { createKitten } from "ref/kitten";
import { createSteed } from "ref/steed";
import { createBroom } from "ref/broomArt";
import { createPeople, professor } from "ref/people";
import { subjects } from "ref/academic/plan";
import { academy } from "./academy";
import { wings } from "./wings";
import { keep } from "./keep";
import { summit } from "./summit";
import { residences } from "./residences";
import { dream } from "./dream";
import { estate } from "./estate";
import { lakeshore } from "./lake";
import { chime } from "./chime";
import { forest } from "./forest";
import { lodges } from "./lodges";
import { createFelix } from "ref/chime/felix";
import { ceremony } from "./ceremony";
import { towers } from "./interiors";
import { houses, crest } from "ref/houses";
import { locks, robes, styles } from "ref/character/profile";
import { seasons } from "ref/calendar";
import { loadSave } from "ref/rules";
import { sites } from "ref/land";
import { stadium } from "./stadium";
import { tournament } from "./tournament";
import { neighboursArt, farmers } from "./neighbours";
import { waterfront, boutiques } from "./waterfront";
import { grotto } from "./grotto";
import { palace } from "./palace";
import { citadel } from "./citadel";
import { pearllake } from "./pearl";
import { friendship } from "./friends";
import { farms } from "./farmland";
import { stoneRoad, countryFields } from "./country";
import { cruise } from "./cruise";
import { flowerFair } from "./festival";
import { townArt } from "./towns";
import { terminals } from "./terminals";
import { railArt } from "./railway";
import { wildlifeArt } from "./wildlife";

declare const ART_GROUPS: string[];
declare function saveSprite(
  category: string,
  name: string,
  value: string,
): Promise<void>;
declare function saveData(name: string, value: string): Promise<void>;

function labelJoints(value: object, prefix = "") {
  if (!value || typeof value !== "object") {
    return;
  }
  if (value.isObject3D) {
    value.userData.joint ??= prefix;
  } else {
    for (const [part, child] of Object.entries(value)) {
      labelJoints(child, prefix ? prefix + "_" + part : part);
    }
  }
}

function want(name: string) {
  return !ART_GROUPS.length || ART_GROUPS.includes(name);
}

async function data(name: string, value: unknown) {
  await saveData(name + ".json", JSON.stringify(value, null, 2) + "\n");
}

async function belongings() {
  for (const key of Object.keys(keepsakes)) {
    const svg = picture(key)
      .replace(
        'aria-hidden="true"',
        'xmlns="http://www.w3.org/2000/svg" width="104" height="104"',
      )
      .replaceAll("currentColor", "#fff1d2");
    await saveData("icon-" + key + ".svg", svg);
  }
}

async function catalog() {
  for (const id of Object.keys(artwork)) {
    const svg = icon(id)
      .replace(
        'aria-hidden="true"',
        'xmlns="http://www.w3.org/2000/svg" width="72" height="72"',
      )
      .replaceAll("currentColor", "#ffffff");
    await saveData("icon-" + id + ".svg", svg);
  }
  for (const house of houses) {
    const svg = crest(house).replace(
      'aria-hidden="true"',
      'xmlns="http://www.w3.org/2000/svg" width="168" height="198"',
    );
    await saveData(house.id + ".svg", svg);
  }
  await data("school", {
    locks,
    robes,
    styles,
    siteOrder: Object.keys(sites),
    houses,
  });
}

async function walks() {
  const paths = new Pack();
  const walks = createWalks();
  walks.update(0);
  await paths.model("walks", walks.root);
  await paths.write("walks");
}

async function grain() {
  const picture = document.createElement("canvas");
  const side = 512;
  picture.width = side;
  picture.height = side;
  const brush = picture.getContext("2d")!;
  const pixels = brush.createImageData(side, side);
  const random = randomSequence(27923);
  // A monochrome noise field survives chroma subsampling. The green
  // channel supplies a continuous height and the alpha channel marks
  // a sparse set of larger reflective ice crystals.
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = (random() + random()) * 127;
    pixels.data[i] = value;
    pixels.data[i + 1] = value;
    pixels.data[i + 2] = value;
    pixels.data[i + 3] = random() > 0.961 ? 255 : 24;
  }
  brush.putImageData(pixels, 0, 0);
  const result = picture.toDataURL("image/webp", 0.86);
  await saveSprite("effects", "grain", result.slice(result.indexOf(",") + 1));
}

async function weather() {
  const field = snowfall();
  for (const [season, name] of [
    ["autumn", "maple"],
    ["spring", "petal"],
  ] as const) {
    field.setSeason(season);
    const picture: HTMLCanvasElement =
      field.flakes.material.uniforms.shape.value.image;
    const painted = picture.toDataURL("image/webp", 0.99);
    await saveSprite("effects", name, painted.slice(painted.indexOf(",") + 1));
  }
}

async function tracks() {
  const footprints: HTMLCanvasElement = snowMarks().image;
  const data = footprints.toDataURL("image/webp", 0.98);
  await saveSprite("effects", "footprints", data.slice(data.indexOf(",") + 1));
}

async function heroes() {
  for (const slot of [0, 1, 2]) {
    const pack = new Pack();
    const variants =
      slot === 2
        ? []
        : robes.flatMap((_, robe) =>
            styles.map((_, style) => ({
              slot,
              robe,
              style,
              colour: 0,
              name: "",
            })),
          );
    for (const profile of [null, undefined, ...variants]) {
      const second = profile === null;
      const name = profile
        ? profile.robe + "_" + profile.style
        : second
          ? "right"
          : "left";
      const model = createWizard(slot, second, profile ?? undefined);
      for (const season of seasons) {
        model.setSeason(season);
        await pack.model(name + "_" + season, model.root, {
          rig: true,
          tailored: true,
        });
      }
    }
    await pack.write("hero" + slot);
  }
}

async function mounts() {
  const pack = new Pack();
  for (const [name, actor] of [
    ["fox", createFox()],
    ["cat", createKitten()],
  ]) {
    for (const season of seasons) {
      actor.setSeason(season);
      await pack.model(name + "_" + season, actor.root, { rig: true });
    }
  }
  for (const second of [false, true]) {
    const steed = createSteed(second);
    await pack.model(second ? "twilight" : "frost", steed.root, {
      rig: true,
      filter: (mesh) => !mesh.material.transparent,
    });
  }
  for (const house of [...houses, undefined]) {
    await pack.model(house?.id ?? "school", createBroom(house));
  }
  await pack.write("mounts");
}

async function people() {
  const pack = new Pack();
  const crowd = [...createPeople().people, createFelix(loadSave(null))];
  for (const subject of subjects) {
    crowd.push(professor(subject.index, subject.teacher, [0, 0, 0], Math.PI));
  }
  const roster = [];
  for (const [index, person] of crowd.entries()) {
    const { root, id, name, role } = person;
    roster.push({
      id,
      name,
      role,
      scale: root.scale.x,
    });
    for (const season of seasons) {
      person.setSeason(season);
      root.visible = true;
      await pack.model(index + "_" + season, root, {
        rig: true,
        filter: (mesh) => mesh.isSkinnedMesh,
      });
    }
  }
  await data("people", roster);
  await pack.write("people");
}

async function magic() {
  const pack = new Pack();
  const garden = starGarden();
  const moon = moonPuzzle();
  await pack.model("star", garden.targets[0], { local: true });
  await pack.model("moon", moon.moon, { local: true });
  await pack.model("hoop", moon.hoop, { local: true });
  moon.update(0, 0.51, 0);
  await pack.model("aligned", moon.hoop, { local: true });
  const save = loadSave(null);
  const post = owlPost(save);
  post.update(0, 0.1, new T.Vector3(), 0, false);
  await pack.model("letter", post.mail, { local: true });
  save.medals.push("letter");
  post.update(0, 1.3, new T.Vector3(), 0, false);
  await pack.model("rose", post.root.children[1], { local: true });
  await pack.write("magic");
}

Object.assign(window, {
  labelJoints,
  async bake() {
    await stoneReady;
    for (const [name, build] of Object.entries({
      catalog,
      charts,
      belongings,
      pieces,
      landscape,
      magic,
      pathsToSchool,
      walks,
      ceremony,
      towers,
      academy,
      wings,
      keep,
      summit,
      residences,
      dream,
      estate,
      lakeshore,
      lodges,
      forest,
      chime,
      stadium,
      tournament,
      wildlifeArt,
      railArt,
      terminals,
      townArt,
      flowerFair,
      cruise,
      countryFields,
      stoneRoad,
      neighboursArt,
      farmers,
      farms,
      friendship,
      pearllake,
      palace,
      citadel,
      grotto,
      waterfront,
      boutiques,
      tracks,
      grain,
      weather,
      heroes,
      mounts,
      people,
    })) {
      if (want(name)) {
        await build();
      }
    }
  },
});
