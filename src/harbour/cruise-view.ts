import type * as T from "three";
import { type Cruise, waterline } from "./cruise";
import type { Paint } from "../rail/villageCraft";
import { launch } from "./cruise-boat";
import { seaLife } from "./cruise-wake";

const berth = waterline.getPoint(0);
export function cruises(root: T.Group, p: Paint) {
  const boat = launch(root, p);
  const wake = seaLife(root, waterline);
  function update(time: number, ride?: Cruise) {
    if (ride) {
      boat.position.copy(ride.hull);
      boat.rotation.copy(ride.attitude);
    } else {
      boat.position.copy(berth);
      boat.position.y = 0.035 * Math.sin(time * 1.63);
      boat.rotation.set(
        0.017 * Math.sin(time * 1.87),
        0,
        0.027 * Math.cos(time * 1.45),
        "YXZ",
      );
    }
    wake(time, ride?.travelled ?? 0, ride?.speed ?? 0);
  }
  update(0);
  return update;
}
