# Graffiti Turf War

**[Play the multiplayer game](https://graffiti-turf-war-production.up.railway.app/)** · [Try the practice wall](https://thomasjmcgovern.github.io/graffiti-turf-war/) · [Project story](https://teejmcgovern.com/work/graffiti-turf-war)

[![Graffiti Turf War. Play the full game.](https://teejmcgovern.com/reels/projects/graffiti-turf-war.webp)](https://graffiti-turf-war-production.up.railway.app/)

I built a multiplayer game about tagging rooftops and making it home. Your crew keeps the paint if you reach the warehouse. Get knocked out on the way back and your wet paint disappears.

## What if someone painted over my tag?

I made a [practice wall](https://thomasjmcgovern.github.io/graffiti-turf-war/) so you can try that part of the game with a friend on one device. Each stroke stays wet for 12 seconds. This repository contains just the standalone practice wall.

Choose **Watch undo** for a four-second replay, or try this on the wall.

1. Pick **Fangs** and draw a pink line.
2. Switch to **Spooks** and draw a blue line across it.
3. Within 12 seconds, switch back to **Fangs** and hit **Undo**. The blue line stays intact.
4. Undo the blue stroke too. The original wall shows through. The canceled pink stroke stays gone.

On a keyboard, focus the mural and move with the arrow keys. Hold Space to paint, switch crews with 1 and 2, and press Z to undo. The scores track each crew’s share of the whole wall.

## Why I keep the strokes

A screenshot taken before the pink stroke would also erase the blue line. Saving the previous color under each blue pixel can cause another problem. When blue undoes, that old pink paint could reappear.

In [the wall model](./wall.mjs), I keep a dry base and a short, ordered list of wet strokes. A stroke records the cells it touched in a set. Undo removes one stroke and replays the rest over the base. Once paint dries, it becomes part of the base.

A rebuild copies the wall once and visits each cell in the remaining wet strokes. That’s a reasonable trade at this size. For a larger wall I’d track which tiles changed and replay only strokes that touched those tiles.

I drew the [two tags](./mural.mjs) on a 240 × 112 grid. On a phone in portrait, the wall starts with 48 extra rows so there’s more room to paint. The grid stays the same when you turn your phone.

The [replay](./app.mjs) uses the same brush and undo rules on a separate board. Your painting is local to this tab and disappears on reload.

## Run locally

No install, account or server credentials required. From the repository root, serve the static files and open [localhost:8000](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Run [the tests](./wall.test.mjs) with Node.js 20 or newer.

```sh
node --test
```
