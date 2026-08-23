/** FAQ-style disclosure list.
 *
 *  Built on <details>/<summary>: the platform already gives us keyboard
 *  operation, screen-reader semantics, and find-in-page expansion, none of
 *  which a div-and-ARIA version would get for free.
 */

import React from "react";

import styles from "./Accordion.module.css";

export default function Accordion({ items }) {
  return (
    <div className={styles.list}>
      {items.map((item) => (
        <details key={item.question} className={styles.item}>
          <summary className={`${styles.summary} t-body-lg`}>
            {item.question}
            <span className={styles.marker} aria-hidden="true" />
          </summary>
          <div className={`${styles.answer} t-body`}>{item.answer}</div>
        </details>
      ))}
    </div>
  );
}
