// What one home-screen widget shows from a moment on. The app writes a few days
// of these ahead; iPhone and Android draw the same entries with their own layout.
export type WidgetItem = { name: string; time: string; done?: boolean; now?: boolean };

export type WidgetEntry = {
  /** Shown from this moment (ms) until the next entry */
  at: number;
  /** Small line at the top */
  label: string;
  title?: string;
  /** Large text, when there is no countdown */
  big?: string;
  /** For the round Lock Screen widget */
  short?: string;
  /** Live countdown to this moment (ms) */
  until?: number;
  /** When the countdown's period began (ms), for its bar */
  from?: number;
  /** 0–1 */
  progress?: number;
  line?: string;
  items?: WidgetItem[];
  /** One letter per day: k kept, m missed, t today, o odd night to come, . to come */
  dots?: string;
  arabic?: string;
  body?: string;
  /** Opens this screen */
  url: string;
};

/** Entries by widget name (the names in app.json and the Android module). */
export type WidgetPlan = Record<string, WidgetEntry[]>;
