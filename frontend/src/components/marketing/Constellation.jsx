/** The backdrop behind the hero and the closing call to action.
 *
 *  Curved threads converging on a single point, with a scatter of nodes along
 *  them -- many sources resolving into one answer, which is what a run does.
 *  Decorative only: aria-hidden, no layout cost, and it degrades to nothing on
 *  small screens where it would just be noise behind the text.
 */

import React, { useMemo } from "react";

import styles from "./Constellation.module.css";

const WIDTH = 1440;
const HEIGHT = 560;
/* The threads converge above the viewport rather than at its top edge -- meeting
   at a visible point turns the field into a teepee instead of atmosphere. */
const ORIGIN_Y = -260;

/** Deterministic pseudo-random so the field doesn't reshuffle on every render. */
function seeded(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function buildThreads(origin) {
  const rand = seeded(7);
  const threads = [];
  for (let i = 0; i < 30; i += 1) {
    const t = i / 29;
    const spread = (t - 0.5) * 2;
    const endX = origin.x + spread * WIDTH * 1.15;
    const endY = HEIGHT - rand() * 140;
    const ctrlX = origin.x + spread * WIDTH * 0.3;
    const ctrlY = origin.y + HEIGHT * 0.95;
    threads.push({
      d: `M ${origin.x} ${origin.y} C ${ctrlX} ${ctrlY}, ${endX} ${ctrlY + 40}, ${endX} ${endY}`,
      nodes: Array.from({ length: 2 }, () => ({
        t: 0.35 + rand() * 0.6,
        lit: rand() > 0.72,
      })),
    });
  }
  return threads;
}

export default function Constellation({ flip = false, className = "" }) {
  const origin = { x: WIDTH / 2, y: flip ? HEIGHT - ORIGIN_Y : ORIGIN_Y };
  const threads = useMemo(() => buildThreads(origin), [origin.x, origin.y]);

  return (
    <svg
      className={`${styles.field} ${flip ? styles.flip : ""} ${className}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {threads.map((thread, index) => (
        <g key={index}>
          <path className={styles.thread} d={thread.d} />
          {thread.nodes.map((node, nodeIndex) => (
            <NodeOnPath
              key={nodeIndex}
              d={thread.d}
              t={node.t}
              lit={node.lit}
              index={index * 2 + nodeIndex}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** A small square parked partway along a thread. Positioned with a path offset
 *  rather than trigonometry, so it always sits exactly on the curve. */
function NodeOnPath({ d, t, lit, index }) {
  return (
    <g style={{ offsetPath: `path("${d}")`, offsetDistance: `${Math.round(t * 100)}%` }}>
      <rect
        className={lit ? styles.nodeLit : styles.node}
        x={-2}
        y={-2}
        width={4}
        height={4}
        style={{ animationDelay: `${(index % 9) * 420}ms` }}
      />
    </g>
  );
}
