import { usesLeverAxes } from "./sluice.mjs";
import { grove } from "./grove.mjs";
import { attention } from "./duo.mjs";
import { beacon } from "./beacon.mjs";
import { elements } from "./elements.mjs";
import { cinema } from "./cinema.mjs";
import { acting, performanceLayer } from "./performance.mjs";
import { keepsake } from "./keepsake.mjs";
import { crew } from "./sea-motion.mjs";
import { pullWeight } from "./keeper.mjs";
import { castTime } from "./lifeline.mjs";
import { strain } from "./dock.mjs";
import { spot, fillTime } from "./wish.mjs";
import { footing, below, supportFoot } from "./footing.mjs";
import { deckFX } from "./deck-fx.mjs";
import { channel, waveAhead } from "./passage.mjs";
import { onTile, sideOf, sender, receiver, duration } from "./relay.mjs";
import { coast } from "./coast.mjs";
import { trails } from "./trails.mjs";
import { motion, overlay } from "./motion.mjs";
import { look } from "./look.mjs";
import { controls } from "./touch.mjs";
import { harbor } from "./harbor.mjs";
import { story, selectable } from "./story.mjs";
import { stage } from "./stage.mjs";
import { course } from "./duet.mjs";
import { effects } from "./effects.mjs";
import { readCityHair } from "../../party-lab/city-hair-selection.mjs";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { loadBoardActor } from "../../party-lab/arena-world-actor.mjs";
import { world, tick, camera, follow } from "./world.mjs";
import { keyboard, views } from "./keys.mjs";
import { lake } from "./lake.mjs";
export async function play(
  canvas,
  context,
  quality,
  signal,
  mode,
  net,
  book,
  start,
  loaded = () => {},
) {
  if (!selectable(mode, start?.chapter)) throw Error("Bölüm kapalı");
  signal.throwIfAborted();
  const low = quality === 1 || quality === true;
  const renderer = new T.WebGLRenderer({ canvas, context });
  const roots = mode === 9 || mode === 10;
  const film = !roots && mode >= 7 && !low ? cinema(renderer) : null;
  const scene = new T.Scene(),
    s =
      mode >= 3
        ? story(world(), mode - 3, net ? null : start)
        : mode === 2
          ? world()
          : course(world(), mode),
    rigs = s.players.map(camera),
    lenses = rigs.map(() => new T.PerspectiveCamera(59, 1, 0.055, 120));
  const loader = new GLTFLoader(),
    actors = [],
    faces = [],
    ties = [],
    shadows = [];
  const abort = new AbortController();
  let keys,
    frame,
    closed = false;
  function dispose() {
    if (closed) return;
    closed = true;
    abort.abort();
    cancelAnimationFrame(frame);
    net?.close();
    keys?.dispose();
    faces.forEach((f) => f.restore());
    ties.forEach((t) => t?.dispose());
    actors.forEach((a) => a.dispose());
    scene.traverse((o) => {
      o.shadow?.dispose();
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    scene.clear();
    film?.dispose();
    renderer.dispose();
  }
  signal.addEventListener("abort", dispose, { once: true });
  window.addEventListener(
    "pagehide",
    (e) => {
      if (!e.persisted) dispose();
    },
    { signal: abort.signal },
  );
  canvas.addEventListener("webglcontextlost", dispose, {
    signal: abort.signal,
  });
  try {
    const pixels = new Uint8Array(64 * 64 * 4);
    for (let i = 0; i < 4096; i++) {
      const x = ((i % 64) - 31.5) / 32,
        y = ((i >> 6) - 31.5) / 32;
      pixels.set(
        [
          255,
          255,
          255,
          Math.round(
            255 *
              Math.min(
                1,
                mode >= 7
                  ? 0.66 * Math.exp(-3.6 * (x * x + y * y)) +
                      0.59 * Math.exp(-13 * x * x - 24 * y * y)
                  : Math.max(0, 1 - x * x - y * y) ** 3,
              ),
          ),
        ],
        4 * i,
      );
    }
    const contact = new T.DataTexture(pixels, 64, 64);
    contact.magFilter = T.LinearFilter;
    contact.needsUpdate = true;
    await Promise.all(
      ["gece", "golge"].map(async (character, i) => {
        const a = await loadBoardActor({
          THREE: T,
          loader,
          character,
          signal: abort.signal,
          useAccount: !net || net.seat === i,
          appearance: {
            character,
            preview: {
              hair: ((!net || net.seat === i) && readCityHair(character)) || {
                style: i ? "naturalLayers" : "bunsNatural",
                color: "original",
                fit: [1, 1, 1, 0, 0],
              },
            },
          },
        });
        if (closed) {
          a.dispose();
          return;
        }
        for (let n = 0; n < 6; n++) a.update({ dt: 0.08, heading: Math.PI });
        actors[i] = a;
        if (mode >= 7) {
          faces[i] = performanceLayer(a.root);
          ties[i] = keepsake(a.root, i, low);
        }
        if (mode >= 7 && !low)
          a.root.traverse((m) => {
            if (m.isMesh && !m.material?.transparent) m.castShadow = true;
          });
        scene.add(a.root);
        loaded(i ? "Gölge" : "Gece");
        const shadow = new T.Mesh(
          new T.PlaneGeometry(1.38, 1.06),
          new T.MeshBasicMaterial({
            transparent: true,
            color: 0x100b22,
            depthWrite: false,
            map: contact,
            opacity: low ? 0.22 : 0.34,
          }),
        );
        shadow.rotation.x = -Math.PI / 2;
        scene.add(shadow);
        shadows[i] = shadow;
      }),
    );
    if (closed) return;
    renderer.shadowMap.enabled = !low;
    renderer.shadowMap.type = mode >= 7 ? T.PCFShadowMap : T.PCFSoftShadowMap;
    const sparks = s.players.map(() => {
      const m = new T.Mesh(
        new T.RingGeometry(0.82, 1, 32),
        new T.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          side: T.DoubleSide,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      scene.add(m);
      return m;
    });
    const glances = [0, 0];
    const movement = actors.map(() => motion()),
      poses = actors.map(overlay);
    const soles = actors.map((a) => supportFoot(a.root));
    const steps = actors.map(() => footing()),
      dust = deckFX(scene, low);
    const elementFX = mode >= 7 ? elements(scene, actors, low) : null;
    const powerEffects = trails(scene, s, net?.seat);
    const tide = mode >= 7;
    const guideView =
      tide && !roots ? beacon(scene, s, net?.seat, abort.signal) : null;
    const animate = tide ? () => {} : lake(scene, s, low);
    const sound =
      !roots && s.tale
        ? harbor(document.querySelector("#sound"), abort.signal, net?.seat)
        : null;
    const paint = roots
      ? grove(scene, s, low, abort.signal, net?.seat)
      : tide
        ? coast(scene, s, net?.seat, rigs, low)
        : s.tale
          ? stage(scene, s, net?.seat, rigs)
          : s.duet
            ? effects(scene, s, net?.seat)
            : null;
    keys = controls(keyboard(window), net?.seat, abort.signal);
    const view = look(canvas, net?.seat, abort.signal);
    if (net) net.start(s, keys, rigs[net.seat]);
    renderer.info.autoReset = false;
    renderer.setScissorTest(true);
    let last = performance.now(),
      debt = 0,
      w = 0,
      h = 0;
    rigs.forEach((c, i) => follow(c, s.players[i], s.solids));
    s.singleChapter = true;
    function draw(now) {
      const elapsed = Math.min(0.25, (now - last) / 1000);
      last = now;
      // Keep the last picture while the other device loads or reconnects.
      if (net && !net.active && w === innerWidth && h === innerHeight) {
        view.clear();
        frame = requestAnimationFrame(draw);
        return;
      }
      net?.update(s, elapsed);
      debt += elapsed;
      while (debt >= 1 / 60) {
        if (net) {
          const { turn, center } = net.camera();
          follow(
            rigs[net.seat],
            s.players[net.seat],
            s.solids,
            turn,
            center,
            view.read(net.seat),
          );
        } else {
          const input = rigs.map((c) =>
            keys.read(
              s.tale?.skiff ||
                usesLeverAxes(s.tale?.dock?.sluice, c.seat) ||
                s.tale?.chapter === 4 ||
                ["throw", "carry"].includes(s.players[c.seat].ride?.kind)
                ? { seat: c.seat, yaw: 0 }
                : c.screenYaw == null
                  ? c
                  : { seat: c.seat, yaw: c.screenYaw },
            ),
          );
          tick(s, input);
          rigs.forEach((c, i) =>
            follow(
              c,
              s.players[i],
              s.solids,
              input[i].turn,
              input[i].center,
              view.read(i),
            ),
          );
        }
        debt -= 1 / 60;
      }
      if (
        s.tale &&
        (!net || (net.active && s.confirmed)) &&
        !book?.save(s.tale)
      )
        document.querySelector("#saveError").hidden = false;
      if (s.tale?.finished) {
        sound?.(s.tale, s.players);
        book?.complete?.(s.tale, s.t);
        return;
      }
      animate(s.t / 60);
      keys.layout?.(s.tale?.skiff);
      paint?.();
      sound?.(s.tale, s.players);
      actors.forEach((a, i) => {
        const p = s.players[i];
        powerEffects(p, i);
        const ring = sparks[i];
        ring.visible = !elementFX && !!(p.dash || p.pulse);
        if (ring.visible) {
          const hot = (s.tale?.fire ?? s.duet?.fire ?? 0) === i;
          ring.material.color.setHex(hot ? 0xffaf39 : 0x54edff);
          ring.material.opacity = p.dash ? 0.82 : p.pulse / 18;
          const r = p.dash ? 0.3 : 1.15 - p.pulse * 0.055;
          ring.scale.set(r, p.dash ? 0.84 : r, 1);
          ring.rotation.order = "YXZ";
          ring.rotation.y = p.heading;
          const offset = p.dash ? 0.54 : 0;
          ring.position.set(
            p.x - Math.sin(p.heading) * offset,
            p.y + 0.09 - (p.pulse ? 1 - p.pulse / 15 : 0),
            p.z - Math.cos(p.heading) * offset,
          );
        }
        faces[i]?.restore();
        paint?.restore?.(a);
        poses[i].restore();
        const gait = movement[i](p, elapsed);
        const docked = s.tale?.chapter === 12 && !s.tale.skiff;
        if (docked) {
          gait.seat = i;
          glances[i] +=
            (attention(s.tale, s.players, i) - glances[i]) *
            (1 - Math.exp(-elapsed * 6));
          gait.rapport = glances[i];
          gait.deck = steps[i](p, elapsed);
          if (
            gait.mode === "idle" &&
            p.floor &&
            !p.ride &&
            !p.dash &&
            !p.pulse
          ) {
            gait.restTime = s.t / 60 + i * 1.27;
            gait.hot = s.tale.fire === i;
          }
          if (gait.air?.kind === "fall") gait.air.kind = "jump";
        }
        dust(s, p, i, gait, docked || !!s.tale?.skiff?.prism?.keeper);
        a.root.position.set(p.x, p.y, p.z);
        a.update({
          dt: elapsed,
          heading:
            s.tale?.chapter === 0 && s.tale.charge
              ? Math.atan2(-p.x, 6 - p.z)
              : s.tale?.chapter === 3 && s.tale.clock
                ? Math.PI
                : p.heading,
          speed: gait.speed,
          mode: gait.mode,
          air: gait.air,
        });
        if (!roots && s.tale?.chapter >= 12) {
          gait.progress = Math.min(1, p.ride?.age / p.ride?.len || 0);
          if (s.tale.carry >= 0)
            gait.progress = Math.min(
              1,
              (s.players[s.tale.carry].ride?.age || 0) / 20,
            );
          gait.crank = p.crank || 0;
          gait.pitch = p.pitch || 0;
          const dock = s.tale.dock;
          const flying = s.players[1 - s.tale.fire]?.ride;
          const supporting =
            flying?.kind === "throw" && i === s.tale.fire && flying.charge > 0;
          const impact =
            dock?.landedSeat === i ? s.tale.age - dock.touchdown : 100;
          gait.impact = impact;
          gait.drift = p.ride?.drift || 0;
          gait.braced = p.ride?.braced;
          const relay = dock?.relay;
          let gesture = "";
          if (docked && dock.offer?.seat === i && !p.ride) {
            gesture = "point";
            gait.progress = Math.min(1,(s.tale.age-dock.offer.at)/72);
          }
          if (docked && dock.bellSeat === i && s.tale.age - dock.bellAt < 26) {
            gesture = "bell";
            gait.progress = (s.tale.age - dock.bellAt) / 26;
          }
          if (dock?.winch?.active & (1 << i)) {
            gesture = "winch";
            gait.progress =
              dock.winch[i === s.tale.fire ? "heat" : "water"] / 48;
          }
          if (s.tale.chapter === 12 && !dock.freeLook && s.tale.age < 90) {
            gesture = i ? "point" : "glance";
            gait.progress = s.tale.age / 90;
          }
          const boat = s.tale.skiff;
          if (docked && dock.wish?.fill && spot(p) >= 0) {
            const lift = dock.wish.lit ? s.tale.age - dock.wish.lit : 0;
            if (lift < 55) {
              gesture = "wish";
              gait.progress = dock.wish.fill / fillTime;
              gait.impact = lift;
            }
          }
          const partnerRide = s.players[1 - i].ride;
          if (docked && partnerRide?.buoy) {
            gesture = "castLine";
            gait.progress = Math.min(
              1,
              (partnerRide.age - partnerRide.buoy.start) / castTime,
            );
          }
          if (docked && p.ride?.buoy?.held) gait.braced = true;
          if (docked && partnerRide?.kind === "save") {
            gesture = "reel";
            gait.progress = partnerRide.age / partnerRide.len;
          }
          if (
            docked &&
            i === s.tale.fire &&
            dock.sluice?.stage === "push" &&
            dock.sluice.held & (1 << i)
          ) {
            gesture = "slideWeight";
            gait.progress = dock.sluice.slide / 100;
          }
          if (boat) {
            gesture = "sail";
            gait.crew = crew(boat, i, s.tale.age);
            gait.balance = boat.wheel;
            const keeper = boat.prism?.keeper;
            gait.helm =
              (keeper?.phase === "brake"
                ? 1 - keeper.fire
                : channel(boat).helm) === i;
            gait.crouch =
              keeper?.phase === "pull" || keeper?.phase === "free"
                ? pullWeight(keeper, i) * 0.75
                : boat.stun
                  ? 0.92
                  : boat.surge
                    ? Math.sin((Math.PI * boat.surge) / 48) * 0.73
                    : waveAhead(boat) && boat.braced[i]
                      ? 0.66
                      : 0.16;
          }
          if (
            relay &&
            !dock.lit &&
            (onTile(relay, p) ||
              (relay.round === 2 && relay.clock > 0 && relay.clock < 12))
          ) {
            const side = sideOf(relay, p);
            if (relay.round === 2 && relay.caught[side]) {
              gesture = "bind";
              gait.progress = Math.min(
                1,
                (s.tale.age - (relay.grabAt?.[side] ?? s.tale.age)) / 14,
              );
              gait.braced = relay.linked;
              gait.balance = relay.caught[1 - side] ? 1 : 0;
            } else if (
              sender(relay, side) &&
              relay.clock > 0 &&
              relay.clock < 32
            ) {
              gesture = "send";
              gait.progress = relay.clock / 32;
            } else if (receiver(relay, side) && relay.clock) {
              gesture = "receive";
              gait.progress = relay.clock / duration(relay);
            }
          }
          gait.action =
            p.ride?.kind ||
            gesture ||
            (supporting ? "support" : impact < 19 ? "impact" : "") ||
            (s.tale.dock?.pulling?.[i] ? "haul" : "") ||
            (p.pitch ? "pitch" : p.crank ? "crank" : "") ||
            (p.swim
              ? "swim"
              : p.slide
                ? "slide"
                : s.tale.carry >= 0
                  ? "lift"
                  : p.strike
                    ? "strike"
                    : "");
          if (docked && dock.gallery) {
            const g = dock.gallery;
            if (gait.action === "gallery") {
              gait.action =
                {
                  swing: "pendulum",
                  air: "freeFall",
                  net: "freeFall",
                  catchNet: "freeFall",
                  drop: "freeFall",
                }[g.phase] || "balanceDeck";
              gait.balance = p.ride.angle || 0;
              gait.omega = p.ride.omega || 0;
              gait.progress = g.canvas / 45;
            } else if (g.phase === "tension" && g.tension && i !== g.fire) {
              gait.action = "reel";
              gait.progress = g.tension / 48;
            }
          }
          gait.stroke =
            gait.action === "haul"
              ? strain(dock) * 2 - 1
              : Math.sin(s.t * 0.16);
          gait.punch = Math.sin(((p.strike || 0) * Math.PI) / 26);
        }
        if (docked) soles[i].sample(p, gait);
        if (![7, 11].includes(s.tale?.chapter)) poses[i].apply(gait);
        if (docked) soles[i].plant();
        if (s.tale?.chapter === 12) {
          const expression = acting(s.tale, i);
          if (docked && gait.restTime != null && !gait.action) {
            const glance = glances[i];
            expression.look += glance * 0.68;
            expression.smile = Math.max(
              expression.smile,
              0.52 * Math.abs(glance),
            );
            expression.tilt -= 0.14 * glance;
          }
          faces[i]?.apply(expression);
          ties[i]?.update(s.tale, p);
          ties[i]?.touch(a, expression.promise);
        } else if (ties[i]) ties[i].hide();
        paint?.pose?.(a, i);
        elementFX?.(s, i);
        const shadow = shadows[i];
        const surface = docked ? below(p, s.solids) : null;
        const h = surface ? Math.min(1, (p.y - surface.y) / 3) : 0;
        shadow.visible = !!p.floor || !!surface;
        shadow.scale.setScalar(1 - 0.36 * h);
        shadow.material.opacity = (low ? 0.62 : 0.72) * (1 - 0.68 * h);
        shadow.position.set(p.x, (surface?.y ?? p.y) + 0.039, p.z);
        shadow.rotation.y = p.floor === "ramp" ? -Math.atan(0.45) : 0;
      });
      if (w !== innerWidth || h !== innerHeight) {
        w = innerWidth;
        h = innerHeight;
        renderer.setPixelRatio(low ? 0.7 : quality === 2 ? Math.min(1.6, Math.max(1.25, devicePixelRatio)) : Math.min(1.15, devicePixelRatio));
        renderer.setSize(w, h);
      }
      if (paint?.photo) paint.photo(renderer, actors);
      film?.beginFrame(elapsed);
      renderer.info.reset();
      renderer.shadowMap.enabled = !low && !document.body.classList.contains("noShadow");
      // Both cameras see the same world transforms. Render the depth pass once.
      if (mode >= 7 && !low) {
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
      }
      for (const [i, left, width, height] of views(w, h, net?.seat)) {
        const c = rigs[i],
          lens = lenses[i];
        lens.aspect = width / height;
        lens.updateProjectionMatrix();
        lens.position.set(...c.eye);
        lens.lookAt(...c.target);
        paint?.direct?.(lens, i);
        guideView?.(lens, i, left, width, height);
        // Scripted cameras can face away from the free rig. Match movement
        // to the displayed view, while boat steering stays in world space.
        if (
          s.tale?.chapter === 12 &&
          !s.tale.skiff &&
          (s.tale.age >= 53 || s.tale.dock.freeLook)
        ) {
          const m = lens.matrixWorld.elements;
          lens.updateMatrixWorld();
          c.screenYaw = Math.atan2(-m[8], m[10]);
        } else c.screenYaw = undefined;
        renderer.setViewport(left, 0, width, height);
        renderer.setScissor(left, 0, width, height);
        if (film && s.tale?.chapter === 12)
          film.draw(
            scene,
            lens,
            Math.ceil(w / (net ? 1 : 2)),
            height,
            !s.tale.skiff &&
              !s.tale.dock.freeLook &&
              !document.querySelector("#still")?.checked
              ? 1 - T.MathUtils.smoothstep(s.tale.age, 36, 53)
              : 0,
          );
        else renderer.render(scene, lens);
      }
      frame = requestAnimationFrame(draw);
    }
    draw(last);
  } catch (e) {
    dispose();
    throw e;
  }
}

