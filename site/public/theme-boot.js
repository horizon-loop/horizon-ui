// Runs before first paint: picks the saved theme (or the OS preference) so the page never flashes the wrong canvas.
(function () {
  var t = null;
  try { t = localStorage.getItem("hz-site-theme"); } catch (e) {}
  if (t !== "light" && t !== "dark") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  document.documentElement.dataset.siteTheme = t;
})();
