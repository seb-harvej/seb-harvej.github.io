"use strict";

// Reads the links made by PlanLink.swift in the app. The sizes are those of TrackGeometry.duplo, in millimetres.
// The app's tests run this file and compare the two.
const Plan = (() => {
  const straight = 128, radius = 256, width = 64, endStop = 16;
  const kinds = [
    { kind: "straight", turns: [0] },
    { kind: "curve", turns: [1] },
    { kind: "curve", turns: [-1] },
    { kind: "switchTrack", turns: [1, -1] },
    { kind: "endStop", turns: [0] },
  ];
  const names = {
    straight: ["lige", "lige"],
    curve: ["kurve", "kurver"],
    switchTrack: ["skiftespor", "skiftespor"],
    endStop: ["endestykke", "endestykker"],
  };

  function bytesFrom(text) {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    const bytes = [];
    let bits = 0, count = 0;
    for (const letter of text) {
      const value = letters.indexOf(letter);
      if (value < 0) return null;
      bits = ((bits << 6) | value) & 0xffff;
      count += 6;
      if (count >= 8) {
        count -= 8;
        bytes.push((bits >> count) & 0xff);
      }
    }
    return bytes;
  }

  function textFrom(bytes) {
    try {
      const text = decodeURIComponent(bytes.map((byte) => "%" + byte.toString(16).padStart(2, "0")).join(""));
      return Array.from(text.replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\u2028\u2029]/gu, "").trim()).slice(0, 40).join("");
    } catch {
      return null;
    }
  }

  // Points along the middle of one way through a piece.
  function line(x, y, heading, turn, length) {
    const angle = (heading * Math.PI) / 6;
    return Array.from({ length: 9 }, (_, index) => {
      const share = index / 8;
      if (turn === 0) return [x + Math.cos(angle) * length * share, y + Math.sin(angle) * length * share];
      const end = angle + (turn * share * Math.PI) / 6;
      return [x + turn * radius * (Math.sin(end) - Math.sin(angle)), y - turn * radius * (Math.cos(end) - Math.cos(angle))];
    });
  }

  // Returns { name, pieces: [{ kind, lines }] }, or { problem: "broken" | "newer" }.
  function read(fragment) {
    const parts = fragment.replace(/^#/, "").split(".");
    if (!/^[1-9][0-9]*$/.test(parts[0])) return { problem: "broken" };
    if (parts[0] !== "1") return { problem: "newer" };
    const bytes = parts.length === 2 ? bytesFrom(parts[1]) : null;
    if (!bytes || bytes.length <= 1 + bytes[0]) return { problem: "broken" };
    const name = textFrom(bytes.slice(1, 1 + bytes[0]));
    const rest = bytes.slice(1 + bytes[0]);
    if (name === null || rest.length % 5 !== 0 || rest.length / 5 > 400) return { problem: "broken" };

    const pieces = [];
    for (let at = 0; at < rest.length; at += 5) {
      const type = kinds[Math.floor(rest[at] / 12)];
      if (!type) return { problem: "broken" };
      const number = (index) => (((rest[index] << 8) | rest[index + 1]) << 16 >> 16) / 2;
      const length = type.kind === "endStop" ? endStop : straight;
      const lines = type.turns.map((turn) => line(number(at + 1), number(at + 3), rest[at] % 12, turn, length));
      pieces.push({ kind: type.kind, lines });
    }
    return { name, pieces };
  }

  // ["8 lige", "12 kurver"], with the kind for the colour.
  function count(pieces) {
    return Object.keys(names)
      .map((kind) => ({ kind, count: pieces.filter((piece) => piece.kind === kind).length }))
      .filter((entry) => entry.count > 0)
      .map((entry) => ({ kind: entry.kind, text: entry.count + " " + names[entry.kind][entry.count === 1 ? 0 : 1] }));
  }

  return { read, count, width };
})();
