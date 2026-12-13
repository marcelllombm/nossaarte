/* Conectores da página de erro. O SVG cobre a carga e a ausência de WebGL. */
(() => {
  'use strict';
  const root = document.querySelector('[data-page404]');
  const art = root?.querySelector('.nf404__art');
  const home = root?.querySelector('.nf404__home');
  if (!art || !home || !window.ResizeObserver || matchMedia('(forced-colors: active)').matches) return;

  let current;
  async function start() {
    if (current || !root.isConnected) return;
    const life = new AbortController();
    current = life;
    try {
      const THREE = window.THREE || await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js');
      if (!life.signal.aborted) mount(THREE, window.gsap, life);
    } catch {
      life.abort(); // O SVG permanece se não houver suporte ao WebGL ou acesso à biblioteca.
    }
  }
  addEventListener('pagehide', () => { current?.abort(); current = null; });
  addEventListener('pageshow', event => { if (event.persisted) start(); });
  start();

  function mount(T, gsap, life) {
    const { signal } = life;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (!context) return;
    const renderer = new T.WebGLRenderer({ canvas, context, alpha: true });
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-600, 600, 210, -210, 1, 2000);
    camera.position.z = 800;
    const colors = getComputedStyle(root);
    const token = (key, fallback) => colors.getPropertyValue('--nf-' + key).trim() || fallback;
    const paint = (color, roughness = .38, metalness = .03) =>
      new T.MeshStandardMaterial({ color, roughness, metalness });
    const enamel = paint(token('accent', '#4556ed'), .26);
    const shell = paint(token('shell', '#f7faff'));
    const wire = paint(token('wire', '#c1cfe4'), .48);
    const metal = paint('#b0bfd6', .26, .42);
    const dark = paint('#162139', .56);
    const materials = [enamel, shell, wire, metal, dark];

    let media, observer, visibility, intro;
    let onScreen = true;
    signal.addEventListener('abort', () => {
      observer?.disconnect();
      visibility?.disconnect();
      media?.revert();
      scene.traverse(obj => obj.geometry?.dispose());
      materials.forEach(material => material.dispose());
      renderer.dispose();
      canvas.remove();
      art.removeAttribute('data-rendered');
    }, { once: true });
    canvas.addEventListener('webglcontextlost', () => life.abort(), { signal });
    art.append(canvas);

    scene.add(new T.HemisphereLight(0xffffff, 0xa8b5d1, 1.56));
    function light(color, strength, x, y, z) {
      const source = new T.DirectionalLight(color, strength);
      source.position.set(x, y, z);
      scene.add(source);
    }
    light(0xfffaf2, 1.7, -4, 7, 5);
    light(0xdfeaff, 1.25, 5, 2, -4);
    light(0xffffff, .65, 5, 1, 4);

    function mesh(group, geometry, material) {
      const part = new T.Mesh(geometry, material);
      group.add(part);
      return part;
    }
    // Perfis axiais [posição, raio]. As duas faces olham para o centro.
    function turn(group, material, profile) {
      const points = profile.map(([x, r]) => new T.Vector2(r, x));
      const part = mesh(group, new T.LatheGeometry(points, 64), material);
      part.rotation.z = -Math.PI / 2;
      return part;
    }
    function connector(socket) {
      const side = new T.Group();
      const body = new T.Group();
      const baseAngle = socket ? -.26 : .36;
      const yaw = socket ? -.77 : -.56;
      const roll = socket ? -.16 : .12;
      if (socket) side.scale.x = -1;
      side.add(body);
      scene.add(side);
      body.rotation.set(roll, yaw, baseAngle, 'ZYX');
      turn(body, wire, [[-99,0],[-99,13],[-97,15],[-59,20],[-53,18],[-53,0]]);
      for (let i = 0; i < 4; i++) {
        const x = -97 + i * 8, r = 15 + i * 1.1;
        turn(body, shell, [[x,r-2],[x+1,r+1],[x+4,r+1],[x+5,r-2]]);
      }
      turn(body, enamel, [[-67,0],[-67,20],[-63,31],[-57,42],[-49,49],[-40,52],[-34,53],[-4,53],[0,50],[0,0]]);
      turn(body, wire, [[-10,52],[-9,53.6],[-6,53.6],[-5,52]]);
      turn(body, shell, [[-6,0],[-6,51],[-5,54],[-2,56],[3,57],[21,57],[27,55],[31,52],[32,48],[32,43],[30,41],[27,40],[20,40],[20,0]]);
      turn(body, metal, [[21,56],[22,57.1],[23,57.1],[24,55]]);
      if (socket) {
        // Alvéolos vazados e fundo escuro dentro da tomada.
        turn(body, dark, [[21,0],[21,41],[22,41],[22,0]]);
        const face = new T.Shape();
        face.absarc(0, 0, 40.5, 0, Math.PI * 2, false);
        for (const y of [-18, 18]) {
          const hole = new T.Path();
          hole.absarc(0, y, 8.8, 0, Math.PI * 2, true);
          face.holes.push(hole);
        }
        const disk = mesh(body, new T.ExtrudeGeometry(face, {
          depth: 4, bevelSize: 1.2, bevelThickness: 1, bevelSegments: 3, curveSegments: 32
        }), wire);
        disk.position.x = 24;
        disk.rotation.y = Math.PI / 2;
      } else {
        turn(body, shell, [[24,0],[24,41],[29,41],[31,40],[31,0]]);
        for (const y of [-18, 18]) {
          turn(body, wire, [[30,0],[30,11],[32,11],[34,9],[34,0]]).position.y = y;
          turn(body, metal, [[32,0],[32,7.5],[83,7.5],[86,6.8],[88,4.5],[89,0]]).position.y = y;
        }
      }
      // Mover a peça inteira mantém o cabo preso à sua base durante a animação.
      const cable = mesh(side, new T.BufferGeometry(), wire);
      function fit(half, compact) {
        const scale = compact ? 1.14 : 1;
        const offset = compact ? 338 : 305;
        body.scale.setScalar(scale);
        const end = new T.Vector3(-90 * scale,0,0).applyEuler(body.rotation);
        const tangent = end.clone().multiplyScalar(1.85);
        const path = new T.CurvePath();
        const v = (x,y) => new T.Vector3(x,y,-92);
        const bend = socket ? v(-184,-55) : v(-174,-112);
        path.add(new T.CubicBezierCurve3(end, tangent,
          v(-132, socket ? -55 : -112), bend));
        const edge = Math.min(-365, -half + offset - 100);
        path.add(new T.CubicBezierCurve3(bend, v(-253, bend.y),
          v(edge + 100, socket ? 108 : 52), v(edge, socket ? -68 : -80)));
        cable.geometry.dispose();
        cable.geometry = new T.TubeGeometry(path, 80, 8 * scale, 12, false);
        side.userData.rest = offset;
        side.position.y = socket ? 48 : -32;
      }
      return { side, body, roll, fit, sign: socket ? 1 : -1 };
    }
    const pair = [connector(false), connector(true)];
    const state = { spring: 0, lift: 0 };
    function draw() {
      if (signal.aborted || !onScreen || document.hidden) return;
      for (const { side, body, roll, sign } of pair) {
        side.rotation.z = sign * (.065 * state.spring + .052 * state.lift);
        body.rotation.x = roll + sign * (.28 * state.spring + .17 * state.lift);
        side.position.x = sign * (side.userData.rest - 19 * state.spring - 20 * state.lift);
      }
      renderer.render(scene, camera);
      if (!art.hasAttribute('data-rendered')) art.setAttribute('data-rendered', '');
    }
    function resize() {
      const w = art.clientWidth, h = art.clientHeight;
      if (!w || !h || signal.aborted) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w,h,false);
      const half = 210 * w / h;
      camera.left = -half;
      camera.right = half;
      camera.updateProjectionMatrix();
      for (const part of pair) part.fit(half, w <= 650);
      draw();
    }
    resize();
    observer = new ResizeObserver(resize);
    observer.observe(art);
    const sync = () => {
      intro?.paused(!onScreen || document.hidden);
      draw();
    };
    document.addEventListener('visibilitychange', sync, { signal });
    if (window.IntersectionObserver) {
      visibility = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      });
      visibility.observe(art);
    }
    if (!gsap?.matchMedia) return;
    media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const events = new AbortController();
      const listen = { signal: events.signal };
      intro = gsap.timeline({ onUpdate: draw, paused: !onScreen || document.hidden })
        .fromTo(state, {spring: 1}, {spring: -.21, duration: .44, ease: 'power2.out'})
        .to(state, {spring: 0, duration: .62, ease: 'sine.inOut'});
      const approach = gsap.timeline({ paused: true, onUpdate: draw })
        .to(state, { lift: 1, duration: .34, ease: 'power2.out' })
        .to(home.querySelector('svg'), { x: -3, duration: .24, ease: 'power2.out' }, 0);
      const follow = () => {
        if (home.matches(':hover, :focus-visible')) approach.play();
        else approach.reverse();
      };
      for (const event of ['pointerenter','pointerleave','focus','blur']) {
        home.addEventListener(event, follow, listen);
      }
      return () => {
        events.abort();
        intro = null;
        state.lift = state.spring = 0;
        draw();
      };
    });
  }
})();
