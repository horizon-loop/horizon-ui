// Runs before first paint: the saved theme, else dark (the site is dark first), so the page never flashes the wrong canvas.
(function () {
  var t = null;
  try { t = localStorage.getItem("hz-site-theme"); } catch (e) {}
  document.documentElement.dataset.siteTheme = t === "light" ? "light" : "dark";
})();
