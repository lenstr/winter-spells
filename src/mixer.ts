import { channels, loadLevels, type Channel, type Save } from "./rules";
import type { Music } from "./music";

const labels: Record<Channel, string> = {
  score: "Музыка",
  environment: "Ветер и камин",
  effects: "Заклинания и шаги",
};

export function volumeScreen(save: Save) {
  const tracks = channels.map((channel) => {
    const level = save.levels[channel];
    return `<label class="mix-level">
      <span>${labels[channel]}</span>
      <output for="level-${channel}">${level}\u00a0%</output>
      <input id="level-${channel}" data-channel="${channel}" type="range"
        aria-label="${labels[channel]}" min="0" max="100" step="1" value="${level}">
      </label>`;
  });
  return (
    tracks.join("") +
    `
    <button class="cta secondary" data-action="sound">${save.muted ? "Включить звук" : "Выключить звук"}</button>
    <button class="cta secondary" data-action="restoreLevels">Сбросить громкость</button>
    <button class="cta" data-action="menu">В меню</button>`
  );
}

export function mixer(
  save: Save,
  music: Music,
  paper: HTMLElement,
  store: () => void,
) {
  music.setLevels(save.levels);
  function range(event: Event) {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.dataset.channel) {
      const name = channels.find(
        (channel) => channel === target.dataset.channel,
      );
      if (name) {
        return { input: target, name };
      }
    }
  }

  paper.addEventListener("input", (event) => {
    const slider = range(event);
    if (!slider) {
      return;
    }
    const { name, input } = slider;
    const value = input.valueAsNumber;
    save.levels[name] = value;
    const caption = input.closest("label")?.querySelector("output");
    if (caption) {
      caption.value = value + "\u00a0%";
    }
    music.setLevels(save.levels);
  });
  paper.addEventListener("change", (event) => {
    const slider = range(event);
    if (slider) {
      store();
      if (slider.name === "effects") {
        music.play("star", 1, -3);
      }
    }
  });

  function reset() {
    save.levels = loadLevels();
    music.setLevels(save.levels);
    store();
  }
  return { reset };
}
