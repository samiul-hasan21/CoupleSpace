export type Command =
  | "wander"
  | "jump"
  | "nap"
  | "play"
  | "feed"
  | "window"
  | "go"
  | "scratch"
  | "pose"
  | "come";
type Point = { x: number; y: number };
type Leg = Point & { ms: number; arc: number; pose: string };
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const roll = (a: number, b: number) => mix(a, b, Math.random());

// Commands build paths between floor coordinates. The pose and shadow are
// animated independently so the pet's feet meet the floor at every landing.
export function startRoom(
  svg: SVGSVGElement,
  tall: boolean,
  cat: boolean,
  describe: (v: string) => void,
) {
  const part = (key: string) =>
    svg.querySelector<SVGGElement>('[data-motion="' + key + '"]')!;
  const body = part("body"),
    shadow = part("shade"),
    ball = part("ball"),
    ballShadow = part("ballShade"),
    spring = part("spring"),
    mark = part("mark"),
    ears = part("head"),
    face = part("face"),
    tail = part("tail"),
    front = part("front"),
    rear = part("rear");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const floor = tall ? 588 : 504,
    limit = tall ? 713 : 575;
  const center = { x: 500, y: floor },
    bed = { x: 151, y: 402 },
    pad = { x: 852, y: 408 },
    windowSeat = { x: 500, y: 300 };
  let position: Point = { ...center },
    from: Point = position,
    ground = position.y;
  let queue: Leg[] = [],
    leg: Leg | undefined,
    elapsed = 0,
    time = 0,
    last = 0,
    raf = 0;
  let idle = 1200,
    control: Command = "wander",
    still = false,
    paused = reduce.matches,
    sequence = 0,
    pose = "";
  let ballFrom = { x: 739, y: floor + 32 },
    ballTo = { ...ballFrom },
    ballTime = 0,
    ballDuration = 0;
  let marker: Point | null = null;
  const attr = (el: Element, value: string) =>
    el.setAttribute("transform", value);
  function setPose(next: string) {
    if (next === pose) return;
    pose = next;
    svg.setAttribute("data-pose", next);
  }
  function add(to: Point, ms: number, arc = 0, pose = "idle") {
    queue.push({ ...to, ms, arc, pose });
  }
  function endpoint() {
    return queue.at(-1) || position;
  }
  function stay(ms: number, pose = "idle") {
    add(endpoint(), ms, 0, pose);
  }
  function walk(to: Point) {
    const start = endpoint(),
      d = Math.hypot(start.x - to.x, start.y - to.y);
    if (d < 6) return;
    const steps = Math.max(1, Math.round(d / (cat ? 82 : 147)));
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      add(
        { x: mix(start.x, to.x, f), y: mix(start.y, to.y, f) },
        cat ? 207 : 365,
        cat ? 10 : 29,
        "run",
      );
    }
  }
  function launch(to: Point, h: number, ms: number) {
    stay(125, "crouch");
    add(to, ms, h, "jump");
    stay(125, "land");
  }
  function route(to: Point) {
    if (endpoint().y < 343 && to.y > 343)
      launch({ x: position.x < 500 ? 409 : 591, y: 444 }, 54, 580);
    walk(to);
  }
  const actions: Command[] = [
    "window",
    "go",
    "jump",
    "go",
    "play",
    "nap",
    "go",
  ];
  function command(move: Command, point?: Point) {
    control = move;
    // Finish the current airborne step before changing direction.
    queue = [];
    if (leg && leg.arc > 0)
      queue.push({ x: leg.x, y: leg.y, ms: 65, arc: 0, pose: "land" });
    else {
      leg = undefined;
      elapsed = 0;
    }
    marker = null;
    idle = roll(1600, 3000);
    if (move === "pose" || move === "come") {
      route(center);
      stay(400, "happy");
      describe(move === "pose" ? "Ready for a new look" : "Here I am!");
    } else if (move === "go") {
      const dest = point ?? {
        x: position.x > 500 ? roll(125, 355) : roll(655, 875),
        y: roll(483, limit),
      };
      marker = point || null;
      route(dest);
      stay(520, "look");
      describe(cat ? "Exploring the room" : "Hopping around");
    } else if (move === "window") {
      route({ x: position.x < 500 ? 395 : 605, y: 445 });
      launch(windowSeat, 91, 620);
      stay(2200, "look");
      describe("Watching the clouds");
    } else if (move === "jump") {
      route({ x: 670, y: floor });
      launch(pad, 72, 515);
      for (const h of [105, 164, 128]) {
        stay(135, "spring");
        add(pad, Math.sqrt(h) * 64, h, "jump");
      }
      stay(125, "spring");
      add({ x: 647, y: floor + 3 }, 645, 100, "jump");
      stay(145, "land");
      stay(630, "happy");
      describe("Trampoline time!");
    } else if (move === "nap") {
      route({ x: 313, y: floor - 10 });
      launch(bed, 59, 510);
      stay(5400, "sleep");
      stay(530, "happy");
      describe("A cozy nap");
    } else if (move === "feed") {
      route(center);
      stay(2100, "eat");
      stay(800, "happy");
      describe("Snack time");
    } else if (move === "play") {
      describe("Chasing the ball");
      const side = ballTo.x > 500 ? -1 : 1;
      ballFrom = ballTo;
      ballTime = 0;
      ballTo = { x: side === 1 ? 830 : 170, y: floor + 43 };
      ballDuration = 980;
      stay(130, "look");
      route({ x: ballTo.x - 87 * side, y: ballTo.y - 4 });
      const wait = ballDuration - queue.reduce((n, l) => n + l.ms, 0);
      if (wait > 0) stay(wait, "look");
      stay(220, "pounce");
      stay(550, "happy");
      walk(center);
    } else if (move === "scratch") {
      launch(endpoint(), 40, 430);
      stay(980, "happy");
      describe("That tickles!");
    } else {
      describe(paused ? "Tap anywhere to explore" : "Exploring the room");
      idle = 850;
    }
  }
  function run(ms: number) {
    if (!leg) {
      leg = queue.shift();
      if (leg) {
        from = position;
        elapsed = 0;
        if (leg.pose === "pounce") {
          ballFrom = ballTo;
          ballTo = { x: ballFrom.x > 500 ? 227 : 773, y: floor + 27 };
          ballTime = 0;
          ballDuration = 1330;
        }
      }
    }
    if (!leg) {
      marker = null;
      if (pose && pose !== "idle" && control !== "pose")
        describe(paused ? "Tap anywhere to explore" : "Taking a breather");
      setPose("idle");
      if (!paused && !still && (idle -= ms) < 0)
        command(actions[sequence++ % actions.length]);
      return { air: 0, progress: 0, dir: 0 };
    }
    elapsed += ms;
    const progress = clamp(
      elapsed / (reduce.matches && leg.arc ? 45 : leg.ms),
      0,
      1,
    );
    const air = reduce.matches ? 0 : 4 * progress * (1 - progress) * leg.arc;
    const dir = Math.sign(leg.x - from.x);
    ground = mix(from.y, leg.y, progress);
    position = { x: mix(from.x, leg.x, progress), y: ground - air };
    setPose(leg.pose);
    if (progress === 1) leg = undefined;
    return { air, progress, dir };
  }
  function frame(now: number) {
    const dt = last ? Math.min(now - last, 60) : 0;
    last = now;
    time += dt;
    const { progress, air, dir } = run(dt);
    const { x, y } = position,
      swish = Math.sin(progress * Math.PI);
    const lift = air > 0,
      doze = pose === "sleep";
    const squash =
      pose === "spring" ||
      pose === "land" ||
      pose === "crouch" ||
      pose === "pounce"
        ? swish
        : 0;
    const down = pose === "spring" ? 12 * squash : 0;
    const sc =
      (cat ? 0.586 : 0.516) *
      (tall ? 1.18 : 1) *
      clamp(1 + (ground - floor) * 0.00052, 0.83, 1.08) *
      (still && control === "pose" && pose === "idle" ? 1.2 : 1);
    const turn =
      dir * (lift ? 6 : 0) +
      (pose === "look" ? Math.sin(progress * Math.PI * 2) * 5 : 0);
    const lean = doze ? 0.76 : 1 - squash * 0.17 + swish * (lift ? 0.046 : 0);
    attr(
      body,
      "translate(" +
        x +
        " " +
        (y + down) +
        ") rotate(" +
        turn +
        ") scale(" +
        sc * (1 + squash * 0.1) +
        " " +
        sc * lean +
        ") translate(-340 -405)",
    );
    attr(
      shadow,
      "translate(" +
        x +
        " " +
        (ground + 4 + down) +
        ") scale(" +
        sc * (1 - air / 325) +
        ")",
    );
    shadow.setAttribute("opacity", String(0.24 - air / 960));
    attr(spring, "translate(0 " + down + ")");
    attr(
      ears,
      "rotate(" +
        (doze
          ? -9
          : pose === "look"
            ? 7 * Math.sin(progress * Math.PI * 2)
            : dir * swish * 4) +
        " 340 300)",
    );
    attr(face, "translate(" + dir * 13 + " " + (lift ? -6 : 0) + ")");
    const gait = cat ? Math.sin(progress * Math.PI * 2) * 15 : swish * 12;
    attr(front, "translate(0 " + (lift ? -gait : 0) + ")");
    attr(rear, "translate(0 " + (lift && cat ? gait : lift ? -gait : 0) + ")");
    attr(
      tail,
      "rotate(" +
        (cat && !reduce.matches ? Math.sin(time / 410) * 11 : 0) +
        " 425 379)",
    );
    ballTime = Math.min(ballTime + dt, ballDuration);
    const t = ballDuration && !reduce.matches ? ballTime / ballDuration : 1;
    const bx = mix(ballFrom.x, ballTo.x, t),
      by = mix(ballFrom.y, ballTo.y, t);
    const bh = Math.abs(Math.sin(t * 3 * Math.PI)) * (1 - t) * 153;
    attr(
      ball,
      "translate(" +
        bx +
        " " +
        (by - 27 - bh) +
        ") rotate(" +
        (bx - 480) * 2 +
        ")",
    );
    attr(
      ballShadow,
      "translate(" + bx + " " + by + ") scale(" + (1 - bh / 205) + ")",
    );
    if (marker) attr(mark, "translate(" + marker.x + " " + marker.y + ")");
    mark.style.display = marker ? "" : "none";
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return {
    command,
    pause(v: boolean) {
      paused = v;
      if (v) command("wander");
      else idle = 650;
    },
    inspect(v: boolean) {
      still = v;
      if (v) command("pose");
      else idle = 1100;
    },
    point(x: number, y: number) {
      if (Math.hypot(x - position.x, y - (position.y - 91)) < 88)
        return "scratch";
      if (Math.hypot(x - ballTo.x, y - (ballTo.y - 27)) < 47) return "play";
      if (x < 280 && y > 187 && y < 454) return "nap";
      if (x > 712 && y > 340 && y < 473) return "jump";
      if (x > 283 && x < 717 && y < 340) return "window";
      command("go", {
        x: clamp(x, 112, 888),
        y: clamp(y, x < 275 || x > 715 ? 483 : 410, limit),
      });
      return "go";
    },
    destroy() {
      cancelAnimationFrame(raf);
    },
  };
}
