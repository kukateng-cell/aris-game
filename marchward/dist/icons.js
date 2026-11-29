(() => {
  "use strict";

  const artwork = {
    map: '<path d="m2.5 5.5 6-2.5 7 2.5 6-2.5v15.5l-6 2.5-7-2.5-6 2.5zM8.5 3v15.5m7-13v15.5"/>',
    book: '<path d="M12 5.7C9 3.2 5.8 3.3 2.5 4v15.2c3.4-.8 6.7-.6 9.5 1.8 2.8-2.4 6.1-2.6 9.5-1.8V4c-3.3-.7-6.5-.8-9.5 1.7Zm0 0V21"/>',
    muted: '<path d="M3 9h4l5-4.5v15L7 15H3zM16 9l5 6m0-6-5 6"/>',
    sound: '<path d="M3 9h4l5-4.5v15L7 15H3zM15.5 8a6 6 0 0 1 0 8m2.9-10.8a9.5 9.5 0 0 1 0 13.6"/>',
    guide: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.7 2.7 0 0 1 5.3.5c0 2-2.7 2.2-2.7 4.3m0 2.8h.01"/>',
    fold: '<path d="m2.5 5.5 6-2 7 2 6-2V19l-6 2-7-2-6 2zM8.5 3.5V19m7-13.5V21"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    pinFlag: '<path d="m7 21 2.2-18m.2 1C14 1.7 15 7.5 21 5l-.9 8.2c-5.7 2.2-7.2-3.2-11.7-1.2M3.5 21h7"/>',
    standard: '<path d="M5 4h14M12 2v2m0 14v4M7 4v11.5l5 3.5 5-3.5V4m-5 4-2 3 2 3 2-3z"/>',
    castle: '<path d="M3 21V6h3v3h3V4h2v3h2V4h2v5h3V6h3v15zM9 21v-4a3 3 0 0 1 6 0v4M6 12v2m12-2v2"/>',
    hourglass: '<path d="M5 3h14M5 21h14M7 3v3c0 2.2 1.5 3.8 5 6-3.5 2.2-5 3.8-5 6v3M17 3v3c0 2.2-1.5 3.8-5 6 3.5 2.2 5 3.8 5 6v3m-7-3h4"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m16.3 7.7-2.7 5.9-5.9 2.7 2.7-5.9zM10.4 10.4l3.2 3.2"/>',
    swords: '<path d="m4 3 3.7 1.1 11 12-2 2L4.5 6.7zM20 3l-3.7 1.1-3 3.2m-3.5 6.2-4.5 4.6-2-2 4.6-4.5M3.4 14.5l6.1 6.1m5-0.1 6.1-6.1m-2.9 3.3 3.3 3.3M6.3 17.7 3 21"/>',
    speed: '<path d="m3.5 5 7.5 7-7.5 7zm9.5 0 7.5 7-7.5 7z"/>',
    reset: '<path d="M3.2 5v5.2h5.2M3.5 9.9A8.7 8.7 0 1 1 4 16.2"/>',
    squad: '<path d="M12 4.2 17.2 6v5.2c0 3.3-2 6-5.2 8-3.2-2-5.2-4.7-5.2-8V6zM4.5 7.2 2 8v3.5c0 2.9 1.3 4.9 3.7 6.7m13.8-11 2.5.8v3.5c0 2.9-1.3 4.9-3.7 6.7"/>',
    helm: '<path d="M4.8 12.5c0-5 2.7-8.5 7.2-9.5 4.5 1 7.2 4.5 7.2 9.5l-2.4 6.2-3.3 2.3v-6.8l4-1.9M4.8 12.5l5.7 1.7V21l-3.4-2.3zM12 3v7"/>',
    feather: '<path d="M20.5 3.1C14.2 2 9.2 4.3 7 8.4c-1.7 3.1-2.1 6-.9 8.9 3.9.4 7.4-1.1 9.7-3.6l-3 .2 4.4-2c2.1-2.7 3.2-5.5 3.3-8.8ZM3 21l12-13"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M11.5 11h1v5.2m-1.3 0h2.6M12 7.7h.01"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    settings: '<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2.1"/><circle cx="15" cy="17" r="2.1"/>',
    check: '<path d="m4.5 12 4.9 5 10.1-10.3"/>',
    bow: '<path d="M3 4c8.8.1 16.9 8.2 17 17L3 4Zm0 0c.7 5.1 1.3 9.2 2.3 13.8L20 21M4 20 18.5 5.5M15.4 5.5h3.1v3.1"/>',
    spark: '<path d="m11 4 1.9 5.1L18 11l-5.1 1.9L11 18l-1.9-5.1L4 11l5.1-1.9zM19 2v4m-2-2h4m-1 12v5m-2.5-2.5h5"/>',
    shield: '<path d="m12 2.5 8 3.2v5.8c0 4.7-3.4 8-8 10-4.6-2-8-5.3-8-10V5.7zM12 6v11"/>',
    pause: '<path d="M6 4.5h3.5v15H6zm8.5 0H18v15h-3.5z" fill="currentColor" stroke="none"/>',
    play: '<path d="m7 4.5 12 7.5-12 7.5z"/>',
    flag: '<path d="M5 21V4m0 .5c2.5-1.6 5.3-1.5 7.8.1s4.7 1.6 7.2 0V14c-2.5 1.6-4.7 1.5-7.2-.1s-5.3-1.7-7.8-.1"/>',
    trophy: '<path d="M7 3.5h10V9c0 3.8-2.3 6.5-5 6.5S7 12.8 7 9zM6.8 6H3v2.8a4.3 4.3 0 0 0 4.6 4.3m9.6-7.1H21v2.8a4.3 4.3 0 0 1-4.6 4.3M12 15.5V19m-4.5 2v-1.6h9V21z"/>',
    lock: '<rect x="4.5" y="10" width="15" height="11" rx="1.7"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4.1v2.7"/>',
    target: '<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="2.7"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
    timer: '<circle cx="12" cy="14" r="7.7"/><path d="M10 2h4m-2 0v4m5.5 1.7 1.8-2M12 14l2.6-3.8"/>',
    chevronRight: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
    camp: '<path d="m3 20 9-15 9 15zm5.5 0 3.5-6 3.5 6M10 2l3.2 5.5M14 2l-3.2 5.5M2 20h20"/>',
    arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
    music: '<path d="M9 17V5.5l10-2v11.8M9 9l10-2"/><ellipse cx="6" cy="17.7" rx="3" ry="2.2"/><ellipse cx="16" cy="15.6" rx="3" ry="2.2"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 1.7v2.5m0 15.6v2.5M1.7 12h2.5m15.6 0h2.5M4.7 4.7l1.8 1.8m11 11 1.8 1.8m0-14.6-1.8 1.8m-11 11-1.8 1.8"/>',
    heart: '<path d="M20.3 5.5a5.1 5.1 0 0 0-7.1 0L12 6.8l-1.2-1.3a5.1 5.1 0 0 0-7.1 7.2L12 21l8.3-8.3a5.1 5.1 0 0 0 0-7.2z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.6 2.4"/>'
  };

  function icon(name) {
    if (!Object.hasOwn(artwork, name)) return "";
    return '<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + artwork[name] + "</svg>";
  }

  function paintIcons(root = document) {
    if (root.matches?.("[data-icon]")) root.innerHTML = icon(root.dataset.icon);
    for (const element of root.querySelectorAll("[data-icon]")) {
      element.innerHTML = icon(element.dataset.icon);
    }
  }

  globalThis.icon = icon;
  globalThis.paintIcons = paintIcons;
  paintIcons();
})();
