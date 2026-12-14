// app-factory mockup review bar: theme, width, state and AC overlay. Not product UI.
(() => {
  const cfg = window.AF_MOCKUP || { widths: [], states: ["ready", "empty", "loading", "error", "stale", "partial"] };
  const bar = document.createElement("div");
  bar.className = "af-review";
  bar.setAttribute("role", "toolbar");
  const frame = document.querySelector(".af-frame");
  const group = (label, items, apply) => {
    const span = document.createElement("span");
    span.textContent = label + ": ";
    bar.append(span);
    items.forEach((it, i) => {
      const b = document.createElement("button");
      b.textContent = it.label;
      b.onclick = () => {
        [...bar.querySelectorAll(`[data-group="${label}"]`)].forEach((x) => x.setAttribute("aria-pressed", "false"));
        b.setAttribute("aria-pressed", "true");
        apply(it);
      };
      b.dataset.group = label;
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      bar.append(b);
    });
  };
  group("Theme", [{ label: "light" }, { label: "dark" }], (t) => document.documentElement.classList.toggle("dark", t.label === "dark"));
  group("Width", [{ label: "desktop", w: "none" }, ...cfg.widths.map((d) => ({ label: d.name, w: d.width + "px" }))], (d) => {
    if (frame) frame.style.maxWidth = d.w;
  });
  group("State", cfg.states.map((s) => ({ label: s })), (s) => (document.body.dataset.state = s.label));
  const ac = document.createElement("button");
  ac.textContent = "AC";
  ac.onclick = () => ac.setAttribute("aria-pressed", String(document.body.classList.toggle("af-show-ac")));
  bar.append(ac);
  document.body.dataset.state = cfg.states[0];
  document.body.prepend(bar);
})();
