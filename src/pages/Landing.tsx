import { useEffect, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { usePageMeta } from "../hooks/usePageMeta";
import { useRevealOnScroll } from "../hooks/useRevealOnScroll";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import "./Landing.css";

const NAV = [
  { href: "#grid", label: "The grid" },
  { href: "#clashes", label: "Clashes" },
  { href: "#carry", label: "Export" },
  { href: "#faq", label: "Questions" },
];

/** Inline motion index for CSS stagger delays. */
const stagger = (i: number): CSSProperties =>
  ({ ["--i" as string]: i } as CSSProperties);

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const HOURS = ["8:00", "9:00", "10:00", "11:00", "12:00", "1:00", "2:00"];

type Block = {
  day: number;
  row: number;
  span: number;
  tone: "blue" | "green" | "amber" | "rose";
  code: string;
  note: string;
};

const BLOCKS: Block[] = [
  { day: 1, row: 2, span: 2, tone: "blue", code: "CS 301", note: "Operating Systems" },
  { day: 1, row: 4, span: 1, tone: "green", code: "MATH 214", note: "Linear Algebra" },
  { day: 1, row: 6, span: 1, tone: "green", code: "PHYS 112", note: "Mechanics" },
  { day: 2, row: 3, span: 2, tone: "amber", code: "ENG 105", note: "Academic Writing" },
  { day: 2, row: 7, span: 1, tone: "blue", code: "CS 301", note: "Lab · B-210" },
  { day: 3, row: 2, span: 2, tone: "rose", code: "HIST 201", note: "Modern Europe" },
  { day: 3, row: 4, span: 1, tone: "green", code: "MATH 214", note: "Tutorial" },
  { day: 4, row: 2, span: 2, tone: "amber", code: "ENG 105", note: "Seminar" },
  { day: 4, row: 5, span: 1, tone: "green", code: "PHYS 112", note: "Lab · S-12" },
  { day: 5, row: 4, span: 2, tone: "blue", code: "CS 301", note: "Project studio" },
];

const FACTS = [
  { head: "Free, complete", body: "Every feature. No paid tier, no trial timer." },
  { head: "No account", body: "Nothing to sign up for, nothing to sign in to." },
  { head: "Your device only", body: "Stored in your browser. Nothing goes to a server." },
  { head: "JPG · PDF · .ics", body: "Export, print, or copy a share link." },
];

const STEPS = [
  {
    title: "Put the term in",
    body: "Add classes by hand, or paste the messy list from the registrar and let Gemini read it into clean blocks.",
  },
  {
    title: "Arrange until it fits",
    body: "Drag a block to move it, pull an edge to stretch it. Move one class and the rest of the week re-settles.",
    kbd: ["Ctrl", "Z"],
    kbdNote: "Undo, and redo, everything.",
  },
  {
    title: "Take it with you",
    body: "A JPG for the group chat, a PDF for the wall, a .ics for your calendar — or a link that reopens the whole week.",
  },
];

const FAQ = [
  {
    q: "Is Slotly free?",
    a: "Yes. Every feature, no paid tier, no trial. It runs entirely in your browser.",
  },
  {
    q: "Do I need an account?",
    a: "No. Open the planner and start adding classes.",
  },
  {
    q: "Where is my data stored?",
    a: "In your browser’s local storage, on your device. Nothing is uploaded. Download a JSON backup to restore it later, even on another machine.",
  },
  {
    q: "My classes start at odd times and keep changing — will it cope?",
    a: "That’s the point. Slot size, day range, and starting hour are all yours to set, so half-hours, evening labs, and a class that moved in week four still fit one grid.",
  },
  {
    q: "I’m taking subjects across different years. Can I put them together?",
    a: "Yes. Drop in any mix of classes — different years, different sections. Nothing expects one tidy track.",
  },
  {
    q: "Can I import my Google Calendar?",
    a: "Yes. Export a .ics from Google Calendar and import it here — weekly recurring events become class blocks. You can send the schedule back the same way.",
  },
  {
    q: "My schedule is just a wall of text. Can I still use it?",
    a: "Paste it into Gemini with the built-in prompt and Slotly turns it into blocks on the grid.",
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. The grid pinch-zooms, a quick-actions button covers add, import, and export, and Fit all days squeezes the whole week onto a small screen.",
  },
];

function WeekPanel() {
  return (
    <div className="lp-week-crop">
      <div
        className="lp-week"
        data-ui
        role="img"
        aria-label="The Slotly planner: a five-day timetable with class blocks placed on the week, from an 8am Operating Systems lecture to a Friday project studio."
      >
        <div className="lp-week__cells" aria-hidden="true">
          <div className="lp-week__head" />
          {DAYS.map((d) => (
            <div className="lp-week__head" key={d}>
              {d}
            </div>
          ))}
          {HOURS.map((h) => (
            <div key={h} style={{ display: "contents" }}>
              <div className="lp-week__time">{h}</div>
              {DAYS.map((d) => (
                <div className="lp-week__cell" key={d} />
              ))}
            </div>
          ))}
        </div>
        <div className="lp-week__blocks">
          {BLOCKS.map((b, index) => (
            <div
              key={`${b.code}-${b.day}-${b.row}`}
              className={`lp-week__block lp-week__block--${b.tone}`}
              style={{
                gridColumn: b.day + 1,
                gridRow: `${b.row} / span ${b.span}`,
                ...stagger(index),
              }}
            >
              <strong>{b.code}</strong>
              <span>{b.note}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ConflictPanel() {
  return (
    <div className="lp-conflict" data-ui aria-hidden="true">
      <span className="lp-conflict__rule lp-conflict__rule--1" />
      <span className="lp-conflict__rule lp-conflict__rule--2" />
      <div className="lp-conflict__bar lp-conflict__bar--a" style={stagger(0)}>
        <strong>ENG 105</strong>
        <span>Academic Writing · 10:00–12:00</span>
      </div>
      <div className="lp-conflict__bar lp-conflict__bar--b" style={stagger(1)}>
        <strong>HIST 201</strong>
        <span>Modern Europe · 10:30–12:00</span>
      </div>
      <span className="lp-conflict__badge">overlap · 90 min</span>
    </div>
  );
}

function AgendaPanel() {
  return (
    <div className="lp-agenda" data-ui aria-hidden="true">
      <div className="lp-agenda__day" style={stagger(0)}>
        <span className="lp-agenda__label">Monday</span>
        <ul>
          <li>
            <span className="lp-agenda__time">8:00</span>
            <span>CS 301 · Operating Systems</span>
          </li>
          <li>
            <span className="lp-agenda__time">10:00</span>
            <span>MATH 214 · Linear Algebra</span>
          </li>
          <li>
            <span className="lp-agenda__time">12:00</span>
            <span>PHYS 112 · Mechanics</span>
          </li>
        </ul>
      </div>
      <div className="lp-agenda__day" style={stagger(1)}>
        <span className="lp-agenda__label">Tuesday</span>
        <ul>
          <li>
            <span className="lp-agenda__time">9:00</span>
            <span>ENG 105 · Academic Writing</span>
          </li>
          <li>
            <span className="lp-agenda__time">1:00</span>
            <span>CS 301 · Lab, room B-210</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

function ComparePanel() {
  return (
    <div className="lp-compare" data-ui aria-hidden="true">
      <div className="lp-compare__row" style={stagger(0)}>
        <span />
        <span className="lp-compare__head">Section A</span>
        <span className="lp-compare__head">Section B</span>
      </div>
      <div className="lp-compare__row" style={stagger(1)}>
        <span>Clashes with your classes</span>
        <span>2</span>
        <span>1</span>
      </div>
      <div className="lp-compare__row" style={stagger(2)}>
        <span>Earliest start</span>
        <span>7:30</span>
        <span>9:00</span>
      </div>
      <div className="lp-compare__row" style={stagger(3)}>
        <span>Free afternoon on Friday</span>
        <span>No</span>
        <span>Yes</span>
      </div>
      <div className="lp-compare__row" style={stagger(4)}>
        <span>Fits your week</span>
        <span />
        <span className="lp-compare__pick">Section B</span>
      </div>
    </div>
  );
}

export default function Landing() {
  usePageMeta(
    "Slotly — The timetable builder for the term you actually have.",
    "index, follow"
  );

  useRevealOnScroll();

  // The marketing page is always editorial light; App re-applies the stored
  // theme for the html element when the planner mounts.
  useEffect(() => {
    const prev = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = "light";
    return () => {
      if (prev !== undefined) document.documentElement.dataset.theme = prev;
    };
  }, []);

  return (
    <div className="landing">
      <SiteHeader nav={NAV} />

      <main id="top">
        {/* ---- Hero ---- */}
        <section className="lp-hero" id="grid">
          <div className="lp-wrap">
            <div className="lp-diptych lp-diptych--hero">
              <div className="lp-diptych__copy">
                <h1 className="lp-display lp-hero__title" style={stagger(0)}>
                  The term you actually have.
                </h1>
                <p className="lp-lede lp-hero__lede" style={stagger(1)}>
                  Slotly lays a whole term onto one weekly grid — cross-year
                  subjects, the two sections you’re torn between, the lab that
                  moved to Thursday. Drag things around until the week fits.
                </p>
                <div className="lp-hero__cta" style={stagger(2)}>
                  <Link className="lp-btn lp-btn--solid" to="/app">
                    Open the planner
                  </Link>
                  <a className="lp-link" href="#clashes">
                    See how it handles clashes
                  </a>
                </div>
                <p className="lp-hero__hint" style={stagger(3)}>
                  No account, no sign-in. Runs in your browser.
                </p>
              </div>
              <div className="lp-diptych__media">
                <WeekPanel />
                <p className="lp-panel-cap" style={stagger(2)}>
                  A sample term, laid out on the grid.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---- Clashes ---- */}
        <section className="lp-section" id="clashes" data-reveal>
          <div className="lp-wrap">
            <div className="lp-diptych lp-diptych--flip">
              <div className="lp-diptych__copy">
                <h2 className="lp-h2">Catch the clash in week one, not in week three.</h2>
                <p className="lp-body">
                  Two classes in the same hour are flagged on the grid with the
                  exact overlap written on them — so you sort it out before both
                  roll calls land on the same slot.
                </p>
                <p className="lp-body">
                  The check runs while you drag. Drop one class onto another and
                  the overlap appears; move it away and it’s gone.
                </p>
              </div>
              <div className="lp-diptych__media">
                <ConflictPanel />
                <p className="lp-panel-cap">Two blocks, one hour, flagged.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---- Grid or list, then export ---- */}
        <section className="lp-section" id="carry" data-reveal>
          <div className="lp-wrap">
            <div className="lp-diptych">
              <div className="lp-diptych__copy">
                <h2 className="lp-h2">Read it as a grid, or as a list.</h2>
                <p className="lp-body">
                  Switch to Agenda for a day-by-day list with times down the
                  left — total hours and free windows fall out without you
                  counting anything.
                </p>
                <p className="lp-body">
                  Then take the week with you: a JPG for the group chat, a PDF
                  for the wall, a .ics for Google Calendar, or a link that
                  reopens the schedule.
                </p>
              </div>
              <div className="lp-diptych__media">
                <AgendaPanel />
                <p className="lp-panel-cap">The same two days, read as a list.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---- Compare sections ---- */}
        <section className="lp-section" id="compare" data-reveal>
          <div className="lp-wrap">
            <div className="lp-diptych lp-diptych--flip">
              <div className="lp-diptych__copy">
                <h2 className="lp-h2">Two sections, side by side.</h2>
                <p className="lp-body">
                  Paste in both section schedules and let Gemini read them.
                  Slotly lays each against your week: which one clashes with
                  fewer classes, when each starts, where the free windows fall.
                </p>
                <p className="lp-body">
                  It won’t tell you which to take. It just puts both on the same
                  grid, honestly.
                </p>
              </div>
              <div className="lp-diptych__media">
                <ComparePanel />
                <p className="lp-panel-cap">Section A and Section B, measured against your week.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---- Facts band ---- */}
        <section className="lp-section lp-section--band" id="quiet" data-reveal>
          <div className="lp-wrap">
            <ul className="lp-facts">
              {FACTS.map((f) => (
                <li key={f.head}>
                  <strong>{f.head}</strong>
                  {f.body}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ---- How it works ---- */}
        <section className="lp-section" id="how" data-reveal>
          <div className="lp-wrap">
            <h2 className="lp-h2">Three moves, one browser tab.</h2>
            <ol className="lp-steps">
              {STEPS.map((s) => (
                <li className="lp-step" key={s.title}>
                  <h3 className="lp-step__title">{s.title}</h3>
                  <p>{s.body}</p>
                  {s.kbd && (
                    <p>
                      {s.kbd.map((k) => (
                        <kbd key={k}>{k}</kbd>
                      ))}
                      <span className="lp-step__note">{s.kbdNote}</span>
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ---- Privacy ---- */}
        <section className="lp-section" data-reveal>
          <div className="lp-wrap">
            <div className="lp-prose">
              <h2 className="lp-h2">It never asks who you are.</h2>
              <p className="lp-body">
                No account, no sign-in, no server holding your timetable.
                Everything stays in your browser, and Download backup gives you
                a JSON copy you can carry to another machine.
              </p>
              <p className="lp-body">
                A planner for a week that’s already complicated enough shouldn’t
                need a password.
              </p>
            </div>
          </div>
        </section>

        {/* ---- FAQ ---- */}
        <section className="lp-section" id="faq" data-reveal>
          <div className="lp-wrap">
            <h2 className="lp-h2">Questions</h2>
            <dl className="lp-faq">
              {FAQ.map((item, index) => (
                <div className="lp-faq__item" key={item.q} style={stagger(index)}>
                  <dt>{item.q}</dt>
                  <dd>{item.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---- Closing ---- */}
        <section className="lp-closing" data-reveal>
          <div className="lp-wrap">
            <div className="lp-closing__inner">
              <h2 className="lp-display lp-closing__title">
                Plan the week while the kettle boils.
              </h2>
              <Link className="lp-btn lp-btn--solid" to="/app">
                Open the planner
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
