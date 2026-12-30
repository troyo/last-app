// Everything trackUse (analytics.ts) may send to Google Analytics, and nothing else.
//
// Before adding a line: only counts, yes/no and names we wrote ourselves. Never something a
// person typed, picked about themselves or saved: no search words, places, map areas, plan or
// checklist contents, medicine, names or numbers. docs/privacy.html promises this, so a new
// kind of event has to be added there too.
type YesNo = 'yes' | 'no';

export type Use = {
  /** First setup only: which question they reached. Not the answer. */
  setup_step: { step: 'place' | 'risks' | 'goal' | 'home' };
  /** The welcome tour was skipped, and on which page (1 to 4). */
  welcome_skip: { page: number };
  /** Saving a guide library. */
  guides_download: { status: 'started' | 'carried_on' | 'finished' | 'stopped'; pack: string };
  /** Saving a map. Not which area. */
  map_download: { status: 'started' | 'finished' | 'stopped' };
  /** Asked for walking directions on a saved map. */
  walk_route: { result: 'ok' | 'no-data' | 'outside' | 'no-path' };
  /** Search was used (once typing stops). Not the words. */
  search_use: { found: YesNo };
  /** A search result was opened: what kind it was. */
  search_open: { kind: 'emergency' | 'disaster' | 'guide' | 'locked' | 'ask' | 'prep' };
  /** The step-by-step pictures were closed: how far they got, and if the voice and hands-free were on. */
  picture_steps: {
    guide_id: string;
    reached: number;
    steps: number;
    finished: YesNo;
    voice: YesNo;
    hands_free: YesNo;
  };
  /** "Power's out" was started or ended. Not when it began. */
  power_out: { status: 'started' | 'ended' };
  /** Night mode or a text size was changed. */
  setting_change: { setting: 'night_mode' | 'text_size' | 'guide_text_size'; choice: string };
  /** We asked iPhone to show its rating question (Apple decides if it appears), or "Rate Last
   * App" was tapped in Settings. Never the rating: Apple doesn't tell us. */
  rating_prompt: { status: 'asked' | 'button' };
  /** One trusted-circle invite was sent. Once per invite, never to whom. */
  circle_invite_sent: Record<string, never>;
  /** Someone's invite was opened in the app. Never whose. `new_here`: they came to the app with
   * it, so we can see if invites bring new people. */
  circle_invite_opened: { new_here: YesNo };
  /** They joined that person's circle. */
  circle_invite_accepted: { new_here: YesNo };
};
