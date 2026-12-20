import assert from "node:assert/strict";
import {
  defaultShortcutLabel,
  formatKeyCombination,
  getKeyName,
  keycapLabel,
} from "./keyboard";

const keyboardEvent = (value: { code?: string; key?: string }): KeyboardEvent =>
  value as KeyboardEvent;

const compoundKeys = [
  ["ScrollLock", "scrolllock", "Scroll Lock"],
  ["CapsLock", "capslock", "Caps Lock"],
  ["NumLock", "numlock", "Num Lock"],
  ["PageUp", "pageup", "Page Up"],
  ["PageDown", "pagedown", "Page Down"],
  ["PrintScreen", "printscreen", "Print Screen"],
] as const;

for (const [code, stored, displayed] of compoundKeys) {
  assert.equal(getKeyName(keyboardEvent({ code })), stored);
  assert.equal(formatKeyCombination(stored, "linux"), displayed);
}

assert.equal(getKeyName(keyboardEvent({ key: "CapsLock" })), "capslock");
assert.equal(
  getKeyName(keyboardEvent({ code: "AudioVolumeUp" })),
  "audiovolumeup",
);

// Platform defaults must match `settings.rs::get_default_settings`.
assert.equal(defaultShortcutLabel("macos"), "Control+Option+Space");
assert.equal(defaultShortcutLabel("windows"), "Ctrl+Space");
assert.equal(defaultShortcutLabel("linux"), "Ctrl+Alt+Space");
assert.equal(defaultShortcutLabel("unknown"), "Alt+Space");

// The Windows default binding is stored as "ctrl+space" and renders with
// Windows key names (not ⌃/⌥ glyphs).
assert.equal(formatKeyCombination("ctrl+space", "windows"), "Ctrl + Space");
assert.equal(formatKeyCombination("ctrl+space", "macos"), "Ctrl + Space");
assert.equal(keycapLabel("ctrl+space", "windows"), "Ctrl + Space");
assert.equal(
  formatKeyCombination("ctrl+option+space", "macos"),
  "Ctrl + Option + Space",
);

console.log("keyboard: all assertions passed");
