"use strict";

const screen = document.getElementById("screen");
const status = document.getElementById("status");
const home = new URL("../index.html", document.baseURI);
const originalTitle = document.title;

screen.addEventListener("load", () => {
  try {
    const title = screen.contentDocument.title;
    if (title) {
      screen.title = title + " · Interactive mobile screen";
      document.title = title + " · Mobile prototype";
    }
    // The embedded screen should keep external project and contact links usable.
    for (const link of screen.contentDocument.querySelectorAll("a[href]")) {
      const destination = new URL(link.href);
      if (destination.origin !== home.origin && /^https?:$/.test(destination.protocol)) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
    }
  } catch {
    // Some file previews isolate even sibling frames. Ordinary frame links still work.
    document.title = originalTitle;
  }
});

document.getElementById("restart").addEventListener("click", () => {
  screen.src = home.href;
  status.textContent = "Restarted the mobile preview on Home.";
});
