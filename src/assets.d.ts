declare const SKY_TEXTURE: string;
declare const STONE_TEXTURE: string;
declare const FOREST_WORKER: string;
declare const SOUND_FILES: Record<
  | import("../scripts/generate-sound").SoundName
  | `voice-${import("./houses").House["id"]}`,
  string
>;
