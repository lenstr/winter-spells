import { second, split } from "./duo";

const nightfall = 10 * 60_000;
const twilight = 60_000;
const reminderDuration = 7_000;
const storageKey = "winter-spells.daylight.v1";

// Both views use the host's monotonic clock. Account for each interval once,
// even if one of the players spends the whole interval looking at the map.
export class SchoolClock {
  private readonly playing = [false, false];
  private previous = 0;
  private elapsed = 0;

  constructor(saved = 0) {
    if (Number.isFinite(saved) && saved > 0) {
      this.elapsed = Math.min(saved, nightfall);
    }
  }

  get milliseconds() {
    return this.elapsed;
  }

  get night() {
    return this.elapsed === nightfall;
  }

  get darkness() {
    const fraction = Math.max(0, 1 - (nightfall - this.elapsed) / twilight);
    return fraction * fraction * (3 - 2 * fraction);
  }

  tick(slot: 0 | 1, now: number, active: boolean) {
    if (this.playing[0] || this.playing[1]) {
      const step = Math.max(0, now - this.previous);
      this.elapsed = Math.min(nightfall, this.elapsed + step);
    }
    this.playing[slot] = active;
    this.previous = now;
  }

  morning() {
    this.elapsed = 0;
    this.playing.fill(false);
  }
}

// A reminder belongs to one screen. Keep it pending through a conversation
// or a menu, and give each player seven seconds with the message in view.
export class BedtimeNotice {
  private remaining = 0;
  private visibleSince?: number;

  constructor(private wasNight: boolean) {}

  update(now: number, night: boolean, available: boolean) {
    if (!night) {
      this.remaining = 0;
    } else if (!this.wasNight) {
      this.remaining = reminderDuration;
    } else if (this.visibleSince !== undefined) {
      this.remaining -= now - this.visibleSince;
    }
    this.wasNight = night;
    const visible = available && this.remaining > 0;
    this.visibleSince = visible ? now : undefined;
    return visible;
  }
}

type Host = Window & { winterSpellsClock?: SchoolClock };

function restore(host: Host) {
  try {
    return new SchoolClock(Number(host.localStorage.getItem(storageKey)));
  } catch {
    return new SchoolClock();
  }
}

export function schoolTime() {
  const host = (split ? window.parent : window) as Host;
  const clock = (host.winterSpellsClock ??= restore(host));
  const slot = second ? 1 : 0;
  const reminder = new BedtimeNotice(clock.night);
  const notice = document.getElementById("bedtimeNotice")!;
  let saved = clock.milliseconds;

  function persist() {
    saved = clock.milliseconds;
    try {
      host.localStorage.setItem(storageKey, String(saved));
    } catch {
      // Private file windows can still share time for the current session.
    }
  }

  function update(playing: boolean, hud = playing) {
    const now = host.performance.now();
    clock.tick(slot, now, playing);
    const hidden = !reminder.update(now, clock.night, hud);
    if (notice.hidden !== hidden) {
      notice.hidden = hidden;
    }
    // The host checkpoints the shared time, including a new game started
    // by the second player. The players' dates are saved independently.
    const elapsed = clock.milliseconds - saved;
    if (
      !second &&
      (elapsed >= 30_000 || elapsed < 0 || (clock.night && elapsed > 0))
    ) {
      persist();
    }
  }

  function suspend() {
    update(false);
    if (!second && clock.milliseconds !== saved) {
      persist();
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      suspend();
    }
  });
  window.addEventListener("pagehide", suspend);
  return {
    clock,
    update,
    morning() {
      clock.morning();
      update(false);
      persist();
    },
  };
}
