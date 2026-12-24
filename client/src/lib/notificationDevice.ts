import { useSyncExternalStore } from "react";

/** Choices that belong to this browser, not to the account: a sound, and the tab title. */
export type DeviceChoice = "sound" | "tabCount";

const keys: Record<DeviceChoice, string> = {
  sound: "notificationSound",
  tabCount: "notificationTabCount",
};

const listeners = new Set<() => void>();

const read = (choice: DeviceChoice) =>
  localStorage.getItem(keys[choice]) !== "off";

export function setDeviceChoice(choice: DeviceChoice, isOn: boolean) {
  localStorage.setItem(keys[choice], isOn ? "on" : "off");
  listeners.forEach((x) => x());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  // Also when it changes in another tab
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

export function useDeviceChoice(choice: DeviceChoice) {
  return useSyncExternalStore(subscribe, () => read(choice));
}

/** Two soft notes, made by the browser, so there is no sound file to load. */
export function playChime() {
  if (!read("sound") || typeof AudioContext === "undefined") return;

  try {
    const audio = new AudioContext();
    const start = audio.currentTime;
    [880, 1318.5].forEach((frequency, i) => {
      const at = start + i * 0.13;
      const note = audio.createOscillator();
      const volume = audio.createGain();
      note.type = "sine";
      note.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.07, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
      note.connect(volume).connect(audio.destination);
      note.start(at);
      note.stop(at + 0.65);
    });
    setTimeout(() => audio.close(), 1200);
  } catch {
    // Browsers only allow sound after the page was used, which is fine
  }
}
