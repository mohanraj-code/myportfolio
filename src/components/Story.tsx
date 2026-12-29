import { useEffect, useRef, type CSSProperties } from "react";
import { chapters, links } from "@/story/chapters";
import { startStory } from "@/story/engine";
import "@/story/story.css";

/** One wheel of the year counter. It starts again at 0 so that it can keep turning. */
const DIGITS = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0";

/** Splits a paragraph so that its words can light up one after another. */
const Words = ({ text }: { text: string }) => (
  <p>
    {text.split(" ").map((w, i) => (
      <span key={i} className="word">
        {w}{" "}
      </span>
    ))}
  </p>
);

const Story = () => {
  const root = useRef<HTMLElement>(null);
  useEffect(() => startStory(root.current!), []);

  return (
    <main ref={root} className="story dark-bar">
      <div className="ghost" aria-hidden="true" />
      <canvas aria-hidden="true" />
      <header>
        <a className="name" href="#y2018" data-top>
          Mohanraj Parthasarathy
        </a>
        <a className="pill" href={links[0].href}>
          Email me
        </a>
      </header>
      <nav className="marks" aria-label="Years">
        <svg aria-hidden="true">
          <path className="ticks" />
          <path className="ahead" />
          <path className="branch" />
          <path className="past" />
        </svg>
        {chapters.map((c, i) => (
          <a key={c.id} href={`#${c.id}`} style={{ "--i": i } as CSSProperties}>
            <span>{c.year}</span>
          </a>
        ))}
        <div className="clock" aria-hidden="true">
          {[...String(chapters[0].year)].map((d, i) => (
            <span key={i} style={{ "--d": d } as CSSProperties}>
              <i>{DIGITS}</i>
            </span>
          ))}
        </div>
      </nav>
      {chapters.map((c, i) => {
        const Title = i === 0 ? "h1" : "h2";
        return (
          <section key={c.id} id={c.id} data-chapter className={c.dark ? "dark" : undefined} style={{ background: c.background }}>
            <div className="copy">
              <Title>{c.title}</Title>
              {c.text.map((t) => (
                <Words key={t} text={t} />
              ))}
              <ul className="chips" aria-label={`Tech I used in ${c.year}`}>
                {c.stack.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              {c.year === 2021 && (
                <div className="row">
                  <button type="button" className="pill" data-turn>
                    Turn the box
                  </button>
                </div>
              )}
              {i === chapters.length - 1 && (
                <div className="row">
                  {links.map((l, n) => (
                    <a key={l.href} className={n ? "pill quiet" : "pill"} href={l.href}>
                      {l.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </main>
  );
};

export default Story;
