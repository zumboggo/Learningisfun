// Executed in the browser. The native measurement reads the rendered path and
// wrist transforms, independently of the geometry reported by the adapter.
export function inspectStage() {
  const snapshot = window.exchange.snapshot();
  const stage = document.querySelector('#exchange-stage');
  const rect = stage.getBoundingClientRect();
  const report = {
    timeMs: snapshot.timeMs,
    step: snapshot.step,
    phase: snapshot.phase,
    owner: snapshot.owner,
    renderer: snapshot.renderer,
    cast: snapshot.cast,
    reduced: snapshot.reduced,
    playing: snapshot.playing,
    stage: {width: rect.width, height: rect.height},
    inspection: snapshot.inspection ?? null,
  };
  const point = (node, x = 0, y = 0) => {
    if (!node?.getScreenCTM()) return null;
    const p = new DOMPoint(x, y).matrixTransform(node.getScreenCTM());
    return {x: p.x, y: p.y};
  };
  const socket = node => node && point(node, Number(node.getAttribute('cx') || 0), Number(node.getAttribute('cy') || 0));
  const distance = (a,b) => a && b ? Math.hypot(a.x-b.x,a.y-b.y) : null;
  if (snapshot.renderer === 'anime') {
    const pencil = stage.querySelector('[data-anime-pencil]');
    const tip = socket(pencil?.querySelector('[data-tip]'));
    const eraser = socket(pencil?.querySelector('[data-eraser]'));
    const length = distance(tip,eraser);
    // Distance to the visible shaft is a lower bound on socket error. The
    // longitudinal fraction detects drift along a perfectly collinear shaft.
    const wrists = {};
    for (const role of ['giver','receiver']) {
      const wrist = point(stage.querySelector('[data-wrist="'+role+'"]'));
      if (!(wrist && tip && eraser && length > 0)) continue;
      const dx=eraser.x-tip.x,dy=eraser.y-tip.y;
      const along=((wrist.x-tip.x)*dx+(wrist.y-tip.y)*dy)/(length*length);
      const clamped=Math.min(1,Math.max(0,along));
      wrists[role]={point:wrist,along,shaftGapFraction:distance(wrist,{x:tip.x+clamped*dx,y:tip.y+clamped*dy})/length};
    }
    report.domGeometry={count:stage.querySelectorAll('[data-anime-pencil]').length,pencilLengthPx:length,tip,eraser,wrists,
      source:'Rendered animeStudio wrist transforms and pencil path endpoints'};
    return report;
  }
  const pencil = stage.querySelector('[data-contact-object="pencil"]');
  if (!pencil || snapshot.renderer !== 'native') return report;
  const ownerActor = pencil.closest('[data-actor]');
  const ownerSocket = socket(pencil.querySelector('[data-grip-socket]'));
  const otherSocket = socket(pencil.querySelector('[data-opposite-socket]'));
  const wrists = [...stage.querySelectorAll('[data-contact-wrist]')];
  const asPoint = node => point(node);
  const myWrist = wrists.find(node => node.closest('[data-actor]') === ownerActor && node.dataset.contactWrist === pencil.dataset.gripHand);
  const otherWrist = wrists.find(node => node.closest('[data-actor]') !== ownerActor);
  const pencilOutline = pencil.querySelector(':scope > g > path:first-of-type');
  const bounds = pencilOutline?.getBBox();
  const length = bounds && distance(point(pencilOutline,bounds.x,bounds.y+bounds.height/2),point(pencilOutline,bounds.x+bounds.width,bounds.y+bounds.height/2));
  const ownerGap = distance(ownerSocket,asPoint(myWrist));
  const otherGap = distance(otherSocket,asPoint(otherWrist));
  report.domGeometry = {
    count: stage.querySelectorAll('[data-contact-object="pencil"], [data-stage-object="pencil"]').length,
    holder: ownerActor?.dataset.actor ?? null,
    ownerGapPx: ownerGap, otherGapPx: otherGap, pencilLengthPx: length,
    ownerGapFraction: ownerGap !== null && length > 0 ? ownerGap / length : null,
    otherGapFraction: otherGap !== null && length > 0 ? otherGap / length : null,
    ownerSocket, otherSocket, ownerWrist: asPoint(myWrist), otherWrist: asPoint(otherWrist),
    source: 'SVG path bounds and screen-space transforms on the rendered wrist and socket nodes',
  };
  return report;
}
