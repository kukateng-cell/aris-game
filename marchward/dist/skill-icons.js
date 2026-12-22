// Small engraved silhouettes, designed on a shared 40-unit grid.
(()=>{
  const marks={
    fang:'M5 7l7 2 6 23-9-11z M35 7l-7 2-6 23 9-11z',
    flame:'M20 35C3 33 7 20 12 13l3 8Q23 10 20 4c18 12 16 29 0 31z M20 33q-5-5 2-11l3 8',
    shell:'M3 24Q6 7 20 7t17 17z M10 24l3-10 7-5 7 5 3 10M13 14l4 5h6l4-5M8 28h24',
    feather:'M6 35L30 9 M10 30Q5 11 34 5l-2 13-9 3 5 2-4 4z',
    gear:'M14 6v5L8 9l-4 8 5 3-5 4 5 7 6-2v5h10v-5l6 2 5-7-5-4 5-3-4-8-6 2V6z M26 20a6 6 0 1 1-12 0 6 6 0 0 1 12 0',
    tide:'M4 28q6 6 15 0t17 0M5 23C11 2 34 2 32 18q-10-9-12 1t14 4',
    orbit:'M29 20a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M11 18C-9 34 13 34 28 23S37 8 28 11',
    blade:'M9 32L24 17 M9 23l8 8 M14 22L29 6l5-2-1 7-15 15z',
    bow:'M9 5Q34 12 29 33L9 5 M6 32L31 8m-7 1 8-2-2 8',
    lance:'M5 34L25 14 M23 16l4-10 9-3-4 10z M23 15q-4-4-8-1l4-7',
    spear:'M6 33L26 13 M23 15l4-8 9-4-5 10z M12 24l3 3',
    bolt:'M24 4l-12 17h8l-5 14 15-21h-9z',
    dash:'M3 12h12 M4 18h8 M6 24h5',
    surge:'M5 30l14-10 M6 22l9-5 M10 11l8-3',
    whirl:'M30 8C15 0 0 16 8 25c5 6 17 3 20-4 M9 32c9 6 25-1 26-13 M24 11l-7 9 11-5',
    shield:'M8 9l12-5 12 5v10q-1 10-12 16Q9 28 8 19z',
    cross:'M20 11v15m-6-10h12',
    arrows:'M5 27L24 8m-5 0 6-1-1 6 M12 31L31 12m-5 0 6-1-1 6 M18 35L37 16m-5 0 6-1-1 6',
    fan:'M19 33L5 12m1 6-2-7 7 3 M20 32V5m-4 6 4-7 4 7 M22 33l13-21m-7 3 8-4-2 8',
    eye:'M3 20q17-21 34 0-17 20-34 0z M24 20a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    comet:'M9 22l15-16 M15 22L32 6 M21 25L36 9 M19 28a6 6 0 1 1-12 0 6 6 0 0 1 12 0',
    frost:'M20 4v32 M6 12l28 16 M6 28l28-16 M15 7l5 5 5-5 M15 33l5-5 5 5 M7 18l6-2-1-6 M33 23l-6 1 1 6',
    star:'M20 11l2.5 6 6 2-6 2.5-2.5 6-2.5-6-6-2.5 6-2z',
    hoof:'M12 6q-14 20-3 26l6-4q-7-6 2-19z M28 6l-5 3q9 13 2 19l6 4Q42 26 28 6z',
    horse:'M7 31l3-10 7-9-1-7 7 4 6-3-1 8 6 7-5 4-7-4-4 12z',
    slide:'M28 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M24 15l-6 8-11 4 M19 23l8 4 7-4 M22 17l7 2 5-4 M4 33l17-4',
    roll:'M7 22a13 13 0 1 1 9 11 M3 19l4 8 6-7 M23 15q-10-1-9 8 5 5 9 0l-3-4 7 1',
    blink:'M10 7l4 9 7 3-7 4-4 10-3-10-6-4 6-3z M29 4l2 6 6 3-6 3-2 6-2-6-5-3 5-3z',
    step:'M18 9L7 20l11 10 M30 9L19 20l11 10',
    sweep:'M6 31l24-18 6-2-4 6z M6 24q0-14 21-18 M11 35q14 2 23-10',
    wall:'M13 22v-8h4v4h6v-4h4v8l-7 5z'
  };
  const sets={
    wolf:['fang','surge fang','dash','frost','eye'],
    fox:['flame','comet','blink','flame','shield cross'],
    tortoise:['shell','whirl','shield','fan','shield wall'],
    crane:['feather','shield cross','step','fan','cross'],
    automaton:['gear','surge bolt','slide','whirl','gear cross'],
    ray:['orbit','comet','blink','bolt','frost'],
    dragon:['tide','fan','dash','whirl','comet'],
    guard:['blade','dash blade','slide','whirl','shield cross'],
    ranger:['bow','arrows','roll','fan','eye'],
    warden:['star','shield cross','blink','frost','shield star'],storm:['bolt','bolt surge','blink','frost','shield bolt'],mage:['bolt','comet','blink','frost','shield star'],
    knight:['lance','surge lance','horse dash','hoof','shield wall'],
    spearman:['spear','surge spear','step','sweep','shield spear']
  };
  const slots=['basic','primary','mobility','secondary','ultimate'];
  globalThis.skillIcon=(type,slot)=>{
    const shapes=sets[type][slots.indexOf(slot)].split(' ');
    return '<svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round">'+shapes.map((k,i)=>'<path d="'+marks[k]+'"'+(i&&shapes[0]==='shield'&&k==='spear'?' transform="translate(7 7) scale(.64)"':'')+'/>').join('')+'</svg>';
  };
})();
