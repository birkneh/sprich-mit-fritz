/*
 * Course building blocks. Each level file (a0.js … c1.js) adds one level with COURSE.push(...).
 *
 * A unit has:
 *   words     – W(german, english, emoji, tip?)       → the "Words" lesson. Nouns keep their article
 *               (der/die/das) so learners also practise gender. Mark plurals with "(pl.)" in English.
 *   phrases   – P(german, english, tip?)              → the "Phrases" lesson.
 *   questions – Q(german, english, expect, model)     → personal questions Fritz asks in the "Talk" lesson.
 *   dialogue  – { scene, turns: [Q(...)], outro: [german, english] } → the role-play at the end of "Talk".
 *
 * `expect` is a list of accepted answer patterns separated by "|". `*` means "any words (or none)".
 * Write patterns in lower case with ae/oe/ue/ss instead of ä/ö/ü/ß (the matcher folds them anyway).
 * `model` is an example answer that is shown as a hint.
 */
const COURSE = [];
const W = (de, en, e, tip) => ({ de, en, e, tip });
const P = (de, en, tip) => ({ de, en, tip });
const Q = (de, en, expect, model) => ({ de, en, expect: expect.split('|').map(s => s.trim()).filter(Boolean), model });
