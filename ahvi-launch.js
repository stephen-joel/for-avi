/*
 * Add this script after the Capacitor app has loaded its web page.
 * It displays only inside the installed native Android/iOS app,
 * not when the website is opened in a normal browser.
 */
(function () {
  const capacitor = window.Capacitor;
  const isNative = !!(
    capacitor &&
    typeof capacitor.isNativePlatform === "function" &&
    capacitor.isNativePlatform()
  );

  if (!isNative || document.getElementById("ahvi-launch")) return;

  const overlay = document.createElement("div");
  overlay.id = "ahvi-launch";
  overlay.setAttribute("aria-label", "Ahvi");
  overlay.innerHTML = '<div class="ahvi-word">Ahvi</div>';
  document.body.appendChild(overlay);

  // Five-second reveal, then a brief hold before the app appears.
  window.setTimeout(function () {
    overlay.classList.add("ahvi-leave");
    window.setTimeout(function () {
      overlay.remove();
    }, 700);
  }, 6200);
})();
