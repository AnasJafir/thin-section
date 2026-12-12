// One timeline for picture, sound and subtitles. 96 bpm: beat 0.625 s, bar 2.5 s, 33 bars = 82.5 s.
export const BPM = 96, BEAT = 60 / BPM, BAR = BEAT * 4;
export const FULL = 82.5;
export const bar = (m, b = 1) => (m - 1) * BAR + (b - 1) * BEAT;      // bar m, beat b (1-based) → seconds

export const CUE = {
  drop: bar(1),            // the droplet pulses
  pull: bar(2),            // fast pull-back out of the cell
  legend: bar(3, 3),       // the three layers are named
  close: bar(5, 3),        // the olive closes (cut sweeps out)
  fall: bar(6),            // the olive shrinks to life size and falls into the hopper
  fan: bar(7),             // the fan's air pulls the leaves away
  wash: bar(7, 3),
  crushArrive: bar(8, 3),
  crushCut: bar(9),
  crushExplode: bar(10),
  crushLand: bar(11, 1),
  paste: bar(11, 3),
  malaxArrive: bar(12, 3),
  malaxCut: bar(13),
  heat: bar(14),
  merge: bar(15),
  silence: bar(17, 3),     // room tone only
  decStart: bar(18, 3),    // first sound after the silence: the bowl starts
  decSeparate: bar(19),    // the layers separate (dye front)
  decExplode: bar(20),
  decSlow: bar(21),        // speed curve down to deep slow motion
  decOil: bar(22),         // the oil ring lights
  scrollLand: 51.0,
  decLand: bar(23),
  sepArrive: bar(23, 2),
  sepCut: bar(24, 3),
  sepWave: bar(25),
  sepLand: bar(27),
  hush: bar(27, 3),
  tank: bar(28),
  bottle: bar(29, 3),
  rise: bar(31),
  title: bar(32),
};

// subtitles (darija, Arabic script). No narration: the text carries the story.
export const SUBS = [
  { t0: 0.3, t1: 4.6, ar: 'فين كاتختبّى الزيت فالزيتونة؟' },
  { t0: 4.8, t1: 9.3, ar: 'هنا: فقطيرات صغار، داخل خلايا اللحمة' },
  { t0: 9.5, t1: 13.6, ar: 'باش نخرجوها، خاصنا 6 ديال الماكينات' },
  { t0: 13.8, t1: 19.8, ar: 'الريح كيجبد الورق، والما كيغسل الزيتون' },
  { t0: 20.2, t1: 25.0, ar: 'المطارق كيضربو الزيتون مع الشبكة' },
  { t0: 25.2, t1: 29.8, ar: 'والزيتون كيولّي عجينة' },
  { t0: 30.2, t1: 35.6, ar: 'العجّانة كتقلّب العجينة بشويّة، 30 حتى 60 دقيقة' },
  { t0: 35.8, t1: 41.0, ar: 'القطيرات الصغار كيتجمعو ويوليو كبار' },
  { t0: 44.0, t1: 49.6, ar: 'الديكانتور كيدور بزربة كبيرة' },
  { t0: 49.8, t1: 57.2, ar: 'الثقيل كيمشي للحيط، والزيت كتبقى فالوسط' },
  { t0: 57.8, t1: 62.5, ar: 'الفاصل العمودي كيحيّد آخر قطرات الما' },
  { t0: 62.7, t1: 67.2, ar: 'كيدور حتى 6000 دورة فالدقيقة' },
  { t0: 67.7, t1: 71.2, ar: 'كترتاح فخزّان ديال الإينوكس' },
  { t0: 71.4, t1: 75.4, ar: 'ومن بعد، فقرعة كحلة باش ما يضرّهاش الضو' },
];
