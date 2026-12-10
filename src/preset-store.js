import brokentransmission from '../presets/brokentransmission.preset.json';
import rainbowsouls from '../presets/rainbowsouls.preset.json';
import zebraj from '../presets/zebraj.preset.json';

const STORAGE_KEY = 'toyheartlab.presets.v1';

const BUILTIN_PRESETS = {
  brokentransmission,
  rainbowsouls,
  zebraj,
};

export function slugifyName(name) {
  return (
    String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'untitled'
  );
}

export function resolveUniquePresetName(rawName, existingPresets) {
  const base = rawName.trim() || 'untitled';
  const existingKeys = Object.keys(existingPresets);
  const usedSlugs = new Set(existingKeys.map((k) => slugifyName(k)));

  if (!(base in existingPresets) && !usedSlugs.has(slugifyName(base))) {
    return base;
  }

  let n = 2;
  while (true) {
    const candidate = `${base}-${n}`;
    if (!(candidate in existingPresets) && !usedSlugs.has(slugifyName(candidate))) {
      return candidate;
    }
    n += 1;
  }
}

function readLocalStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadSavedPresets() {
  return {
    ...BUILTIN_PRESETS,
    ...readLocalStore(),
  };
}

export async function savePreset(name, preset) {
  const requested = name.trim();
  if (!requested) throw new Error('Preset name cannot be empty.');

  const localOnly = readLocalStore();
  const key = resolveUniquePresetName(requested, localOnly);
  const record = {
    ...preset,
    name: key,
    slug: slugifyName(key),
    updatedAt: new Date().toISOString(),
  };

  localOnly[key] = record;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(localOnly));
  return { preset: record, diskFile: null, renamed: key !== requested };
}

export async function deletePreset(name) {
  const localOnly = readLocalStore();
  delete localOnly[name];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(localOnly));
}

export async function saveExportToDiskOrDownload(
  filename,
  content,
  mimeType = 'application/javascript'
) {
  downloadTextFile(filename, content, mimeType);
  return { diskFile: null };
}

export function downloadTextFile(filename, content, mimeType = 'application/json') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
