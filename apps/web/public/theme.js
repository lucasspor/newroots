(() => {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const key = "newroots:theme";
  function apply(preference) {
    const mode = ["dark", "light"].includes(preference) ? preference : "auto";
    const dark = mode === "dark" || (mode === "auto" && system.matches);
    const root = document.documentElement;
    root.dataset.preference = mode;
    root.dataset.theme = dark ? "dark" : "light";
    root.style.colorScheme = root.dataset.theme;
    document.querySelector('meta[name="theme-color"]').content = dark
      ? "#111713"
      : "#f7f7f3";
    window.dispatchEvent(new Event("themechange"));
  }
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  apply(saved);
  system.addEventListener("change", () =>
    apply(document.documentElement.dataset.preference),
  );
  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) apply(e.newValue);
  });
  window.addEventListener("choose-theme", (e) => {
    apply(e.detail);
    try {
      localStorage.setItem(key, document.documentElement.dataset.preference);
    } catch {}
  });
})();
