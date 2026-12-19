import { second, split } from "./duo";

interface Sleeper {
  atBed: () => boolean;
  sleep: () => void;
  notify: (text: string, delay?: number) => void;
}

// Both frames run on the same thread. Check the first player's position
// again at confirmation, then start both dreams before the next paint.
export class Bedtime {
  private people: [Sleeper?, Sleeper?] = [];
  private pending?: Sleeper;

  join(slot: 0 | 1, player: Sleeper) {
    this.people[slot] = player;
    this.pending = undefined;
  }

  waiting(player: Sleeper) {
    return this.pending === player;
  }

  cancel(player: Sleeper) {
    if (this.waiting(player)) {
      this.pending = undefined;
      player.notify("Ожидание отменено");
    }
  }

  request(slot: 0 | 1) {
    const player = this.people[slot];
    const friend = this.people[1 - slot];
    if (!player?.atBed()) {
      return;
    }
    if (this.waiting(player)) {
      this.cancel(player);
      return;
    }
    if (friend && this.waiting(friend) && friend.atBed()) {
      this.pending = undefined;
      friend.sleep();
      player.sleep();
      return;
    }
    this.pending = player;
    player.notify(
      "Нельзя уснуть без второго игрока. Подожди, пока вы оба нажмёте «Спать».",
      6200,
    );
    friend?.notify("Тебя ждут. Подойди к своей кровати и нажми «Спать».", 5200);
  }
}

export function sharedBedtime(player: Sleeper) {
  if (!split) {
    return;
  }
  const shell = window.parent as Window & { winterSpellsBedtime?: Bedtime };
  const shared = (shell.winterSpellsBedtime ??= new Bedtime());
  const slot = second ? 1 : 0;
  shared.join(slot, player);
  return {
    request: () => shared.request(slot),
    get waiting() {
      return shared.waiting(player);
    },
    update() {
      if (shared.waiting(player) && !player.atBed()) {
        shared.cancel(player);
      }
    },
  };
}
