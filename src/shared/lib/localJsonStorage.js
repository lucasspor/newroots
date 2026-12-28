const STORAGE_PREFIX = "newroots";

export function readJsonCollection(name, fallback) {
  try {
    const storedValue = window.localStorage.getItem(
      `${STORAGE_PREFIX}.${name}`,
    );
    return storedValue ? JSON.parse(storedValue) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJsonCollection(name, value) {
  try {
    window.localStorage.setItem(
      `${STORAGE_PREFIX}.${name}`,
      JSON.stringify(value),
    );
    return true;
  } catch {
    return false;
  }
}
