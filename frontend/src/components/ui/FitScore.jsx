/** How relevant a person's role is to the outreach, as a labelled bar.
 *
 *  `role_relevance_score` has been on every DecisionMaker since the first
 *  version and nothing surfaced it. The band name is what the reader acts on;
 *  the colour is a second channel, never the only one.
 */

import React from "react";

import styles from "./FitScore.module.css";

/** Bands, not a continuous scale: the underlying score is a model's estimate,
 *  and rendering it to two decimals implies a precision it doesn't have. */
export function fitBand(score) {
  if (score >= 0.8) return { key: "strong", label: "Strong fit" };
  if (score >= 0.6) return { key: "likely", label: "Likely fit" };
  return { key: "weak", label: "Weak fit" };
}

export default function FitScore({ score, className = "" }) {
  const value = Math.max(0, Math.min(1, Number(score) || 0));
  const band = fitBand(value);
  const percent = Math.round(value * 100);

  return (
    <div className={`${styles.score} ${styles[band.key]} ${className}`}>
      <div className={styles.head}>
        <span className={`${styles.label} t-mono-label`}>{band.label}</span>
        <span className={`${styles.value} t-mono-data`} data-numeric>
          {percent}%
        </span>
      </div>
      <div
        className={styles.track}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={`Role fit: ${band.label}, ${percent} percent`}
      >
        <span className={styles.fill} style={{ transform: `scaleX(${value})` }} />
      </div>
    </div>
  );
}
