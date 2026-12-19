// Metres and seconds. Use the height at take-off for the whole arc so that
// climbing stairs shortens a jump and a descending flight of steps extends it.
const gravity = 16.8;
const impulse = 5.4;
const recovery = 0.2;

export class Jump {
  private origin = 0;
  private elapsed = 0;
  private groundedTime = recovery;

  airborne = false;
  landed = false;
  height = 0;
  progress = 0;

  start(floor: number) {
    if (this.airborne) {
      return false;
    }
    this.origin = floor;
    this.elapsed = 0;
    this.airborne = true;
    this.landed = false;
    return true;
  }

  reset() {
    this.airborne = false;
    this.landed = false;
    this.height = 0;
    this.progress = 0;
    this.groundedTime = recovery;
  }

  update(dt: number, floor: number) {
    this.landed = false;
    if (!this.airborne) {
      this.groundedTime = Math.min(recovery, this.groundedTime + dt);
      return;
    }

    this.elapsed += dt;
    const rise = this.elapsed * (impulse - 0.5 * gravity * this.elapsed);
    this.height = this.origin + rise - floor;
    if (this.height <= 0) {
      this.reset();
      this.landed = true;
      this.groundedTime = 0;
      return;
    }

    // Estimate remaining flight time above this particular step so the
    // knees start extending before contact, including on an uphill run.
    const velocity = impulse - gravity * this.elapsed;
    const impactSpeed = Math.sqrt(velocity ** 2 + 2 * gravity * this.height);
    const remaining = (velocity + impactSpeed) / gravity;
    this.progress = this.elapsed / (this.elapsed + remaining);
  }

  get compression() {
    if (this.airborne || this.groundedTime >= recovery) {
      return 0;
    }
    const phase = this.groundedTime / recovery;
    return Math.sin(Math.PI * phase) * (1 - 0.45 * phase);
  }
}
