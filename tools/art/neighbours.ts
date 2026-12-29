import { neighbours } from "ref/locals";
import { resident } from "ref/people";
import { seasons } from "ref/calendar";
import { travellers } from "ref/skyway/travellers";
import { Pack } from "./pack";

declare function saveGuide(name: string, guide: object): Promise<void>;

export async function neighboursArt() {
  const pack = new Pack();
  const guide = [];
  for (const [index, member] of neighbours.entries()) {
    const actor = resident(member, index + 30);
    for (const season of seasons) {
      actor.setSeason(season);
      actor.root.visible = true;
      await pack.model(index + "_" + season, actor.root, {
        rig: true,
        filter: (mesh) => mesh.isSkinnedMesh,
      });
    }
    const { look, ...info } = member;
    guide.push({ ...info, job: look.job });
  }
  await pack.write("neighbours");
  await saveGuide("neighbours", guide);
}

export async function farmers() {
  const pack = new Pack();
  const guide = [];
  for (const [index, member] of travellers.entries()) {
    const first = member.stops[0];
    const actor = resident(
      { ...member, home: [first.x, 0, first.z], yaw: first.yaw ?? 0 },
      index + 60,
    );
    for (const season of seasons) {
      actor.setSeason(season);
      actor.root.visible = true;
      await pack.model(index + "_" + season, actor.root, {
        rig: true,
        filter: (mesh) => mesh.isSkinnedMesh,
      });
    }
    const { look, ...info } = member;
    guide.push({ ...info, job: look.job });
  }
  await pack.write("farmers");
  await saveGuide("farmers", guide);
}
