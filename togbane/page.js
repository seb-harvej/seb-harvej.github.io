"use strict";

// Shows the layout in the link. Names come from strangers, so they are only ever set as text.
const byId = (id) => document.getElementById(id);

function svg(name, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

function draw(pieces) {
  // Track coordinates point up, screen coordinates point down.
  const lines = pieces.flatMap((piece) => piece.lines.map((line) => ({ kind: piece.kind, points: line.map(([x, y]) => [x, -y]) })));
  const xs = lines.flatMap((line) => line.points.map((point) => point[0]));
  const ys = lines.flatMap((line) => line.points.map((point) => point[1]));
  const [left, top] = [Math.min(...xs) - Plan.width, Math.min(...ys) - Plan.width];
  const size = [Math.max(...xs) + Plan.width - left, Math.max(...ys) + Plan.width - top];
  const drawing = byId("drawing");
  drawing.replaceChildren();
  drawing.setAttribute("viewBox", [left, top, ...size].join(" "));
  for (const line of lines) {
    drawing.append(svg("polyline", { points: line.points.join(" "), class: line.kind, "stroke-width": Plan.width }));
  }
  // A thin line across both ends of each piece, so that the pieces can be counted.
  for (const { points } of lines) {
    for (const [end, inner] of [[points[0], points[1]], [points.at(-1), points.at(-2)]]) {
      const [dx, dy] = [inner[0] - end[0], inner[1] - end[1]];
      const scale = Plan.width / 2 / Math.hypot(dx, dy);
      drawing.append(svg("line", {
        x1: end[0] - dy * scale, y1: end[1] + dx * scale, x2: end[0] + dy * scale, y2: end[1] - dx * scale,
        class: "joint", "stroke-width": 5,
      }));
    }
  }
}

function show() {
  document.title = "Togbane";
  const hasLink = location.hash.length > 1;
  const plan = hasLink ? Plan.read(location.hash) : null;
  const works = Boolean(plan && !plan.problem);
  byId("plan").hidden = !works;
  byId("problem").hidden = !hasLink || works;
  byId("welcome").hidden = hasLink;
  if (!hasLink) return;
  if (!works) {
    byId("problem-text").textContent = plan.problem === "newer"
      ? "Banen er lavet i en nyere udgave. Prøv at genindlæse siden, eller opdater appen."
      : "Linket er ikke helt. Måske blev noget af det skåret af, da det blev sendt. Bed om at få det igen.";
    return;
  }
  const name = plan.name || "En togbane";
  document.title = name;
  byId("name").textContent = name;
  byId("drawing").setAttribute("aria-label", name + ", set oppefra");
  draw(plan.pieces);
  byId("pieces").replaceChildren(...Plan.count(plan.pieces).map(({ kind, text }) => {
    const item = document.createElement("li");
    const mark = document.createElement("span");
    mark.className = "mark " + kind;
    item.append(mark, text);
    return item;
  }));
  byId("open").href = "togbane://bane" + location.hash;
}

addEventListener("hashchange", show);
show();
