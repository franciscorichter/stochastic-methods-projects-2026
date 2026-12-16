# Stochastic Methods 2026–27 · project presentations

The slides for the Stochastic Methods slot at the Faculty Autumn Semester Project
Presentations, USI, Thursday 17 December 2026:

- **Daniil Coloscov** — how long is a message trapped inside one community? (random walk on a barbell graph)
- **Matteo Carrer** — winning points, winning games (a tennis game as an absorbing Markov chain)
- **Aida Gasanova** — will the chain survive its start? (a branching process for a computer worm)

It is one HTML page with live animations. Download it (**Code → Download ZIP**), unzip, and open
`index.html` in Chrome, Firefox or Safari. It needs no internet connection and no installation.

## Presenting

| Key | |
|---|---|
| → · space · page down | next step, then next slide |
| ← · page up | previous slide |
| R | replay the animation of this slide |
| P | pause / resume the animation |
| F | full screen |

`index.html#12` opens slide 12. Each animation starts when its slide appears and is drawn from a
fixed random seed, so it runs the same way every time.

## What is where

| File | Contents |
|---|---|
| `index.html` | the slides: one `<section class="slide">` each, in order. The text you see is here |
| `deck.css` | layout, and one style per presenter: `data-theme="dan"`, `"mat"`, `"matDark"`, `"aida"`, `"aidaDark"`, `"aidaOrange"` on a slide picks it |
| `js/world.js` | the scenes that pose each question: the title, the message between communities, the tennis court, the closing panels |
| `js/anim-daniil.js` | Daniil's theory and simulation plots (barbell graph, first-step analysis, crossing times, mixing, batch means) |
| `js/anim-matteo.js` | Matteo's (the game chain, fundamental matrix, simulation check, the set, amplification, odds) |
| `js/anim-aida.js` | Aida's (the opening tree, two runs of the simulation, the survival curve, the limits of the model, the worm at m = 1 and m = 2.56); most of these slides are still |
| `js/deck.js` | the engine: slide navigation, colours, `RNG` (seeded random numbers), `Plot` (axes, lines, points), `text` |
| `vendor/katex` | KaTeX, which typesets the formulas (MIT licence) |

## Changing it

- **Text:** edit `index.html`. A formula in `<div class="tex">…</div>` (display) or
  `<span class="m">…</span>` (inline) is LaTeX.
- **A step:** give an element `class="step"` and it appears on the next →.
- **An animation:** a slide shows the one named in `<div class="fig" data-anim="name">`. Each is
  registered in a `js/` file as

  ```js
  register('name', (v) => {      // v.g is the canvas context, v.W × v.H its size
    let r;                       // state
    return {
      reset() { r = RNG(1); },   // called when the slide appears: rebuild the state from a seed
      frame(t, dt) { … },        // called every frame: t seconds since the slide appeared
    };
  });
  ```

  `v.step` counts the steps revealed so far on the slide, so a plot can change on →.
- **Checking a slide frozen in time:** `index.html?t=8&s=1#5` shows slide 5 as it stands 8 seconds
  in, after one step.

The typefaces are each presenter's own: Source Serif 4 and Inter (Daniil, Matteo), IBM Plex Sans
(Aida). They are free fonts from Google Fonts; where they are not installed the slides fall back
to Charter, Georgia or Helvetica.
