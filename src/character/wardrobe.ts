import { Group } from "three";
import type { Season } from "../calendar";

export const mild = ["autumn", "spring", "summer"] as const;

// Keep the armature, skin and held objects on their original pivots. A
// seasonal garment follows the same joint as its winter counterpart.
export class Wardrobe {
  private layers: { group: Group; when: readonly Season[] }[] = [];

  layer(parent: Group, when: readonly Season[]) {
    const group = new Group();
    group.visible = when.includes("winter");
    parent.add(group);
    this.layers.push({ group, when });
    return group;
  }

  setSeason(season: Season) {
    for (const { group, when } of this.layers) {
      group.visible = when.includes(season);
    }
  }
}
