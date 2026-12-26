# Graffiti Turf War

[Play the local demo](https://thomasjmcgovern.github.io/graffiti-turf-war/) · [Read the full project story](https://teejmcgovern.com/work/graffiti-turf-war)

If I undo my paint after you’ve painted over it, what should happen to yours?

I built this two-player demo to make that question playable. It isolates one rule from my multiplayer game. Two crews take turns in the same browser, and every pixel belongs to whoever painted it last.

[![The opening mural. A pink pixel cat faces a blue ghost across a lightning bolt.](https://thomasjmcgovern.github.io/graffiti-turf-war/wall.svg)](https://thomasjmcgovern.github.io/graffiti-turf-war/)

## Try it

Choose **Watch undo** for a four-second replay. Or try it together on one device.

1. Pick **Fangs** and draw a pink line.
2. Switch to **Spooks** and draw a blue line across it.
3. Within 12 seconds, switch back to **Fangs** and hit **Undo**. The blue line stays intact.
4. Undo the blue stroke too. The original wall shows through. The canceled pink stroke stays gone.

On a keyboard, focus the mural and move with the arrow keys. Hold Space to paint, switch crews with 1 and 2, and press Z to undo. The scores track each crew’s share of the whole wall.

## Why I keep the strokes

A screenshot taken before the pink stroke would also erase the blue line. Saving the previous color under each blue pixel can cause another problem. When blue undoes, that old pink paint could reappear.

In [the wall model](./wall.mjs), I keep a dry base and a short, ordered list of wet strokes. A stroke records the cells it touched in a set. Undo removes one stroke and replays the rest over the base. Once paint dries, it becomes part of the base.

A rebuild costs one copy of the 180 × 84 wall plus a pass over the cells in the remaining wet strokes. That’s a reasonable trade at this size. For a larger wall I’d track which tiles changed and replay only strokes that touched those tiles.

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
