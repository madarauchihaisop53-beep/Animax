"use client";

import { SpringIn } from "@/components/anim";

/**
 * Player settings panel — exposes ONLY controls that actually work with the
 * MegaPlay embed (which documents no URL parameters): the sub/dub variant and
 * our own autoplay-next behavior. No fake controls.
 */

import { PlayerSettings as Settings, DEFAULT_PLAYER_SETTINGS } from "@/lib/storage";
import { PLAYBACK_LANGS } from "@/lib/constants";
import { Select, Toggle } from "@/components/ui/Select";
import { PrivacyToggle } from "@/components/privacy/PrivacyToggle";

export function PlayerSettingsPanel({
  settings,
  onChange,
}: {
  settings: Settings;
  onChange: (patch: Partial<Settings>) => void;
}) {
  return (
    <SpringIn className="flex flex-col gap-3 pb-8">
      <p className="eyebrow">Privacy</p>
      <PrivacyToggle compact />

      <p className="eyebrow mt-2">Playback</p>
      <Select
        label="Language version"
        value={settings.lang}
        onChange={(v) => onChange({ lang: v === "dub" ? "dub" : "sub" })}
        options={PLAYBACK_LANGS.map((l) => ({ value: l.code, label: l.label }))}
      />
      <Toggle
        label="Autoplay next episode"
        description="Starts the next episode automatically when the player reports it finished."
        checked={settings.autoplayNext}
        onChange={(v) => onChange({ autoplayNext: v })}
      />

      <button
        data-tv-focus
        onClick={() => onChange({ ...DEFAULT_PLAYER_SETTINGS })}
        className="mt-2 glass rounded-xl px-4 py-3 font-semibold text-white/90 hover:bg-white/10"
      >
        Reset to defaults
      </button>
    </SpringIn>
  );
}
