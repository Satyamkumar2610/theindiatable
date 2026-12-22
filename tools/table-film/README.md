# The table film

Source of the closing scene on the home page (`public/film/`). The room is not a photograph of a
place: it is modelled in `scene.glsl` and path traced on this machine's graphics card in a private
Chrome window.

```bash
node jobs.cjs                      # writes all.json, the list of frames
node run.cjs all.json <frames>     # renders them (about 45 minutes on an Apple M3; safe to stop and resume)
node pack.cjs <frames>             # writes public/film/table-{wide,tall}.{bin,webp} and table-wide-lit.webp
```

- `path.cjs`: the camera's journey, the order the candles light, exposure.
  `wideStops` and `tallStops` set where pictures are taken: close together where the view changes fast.
  The player shows one whole picture at a time there, because fading between two shows every chair twice.
  After changing them, check the page during a slow scroll; at rest the fault does not show.
- `scene.glsl`: the table, chairs, candles, room, materials and light.
- `post.glsl`: noise clean-up, candle bloom and tone.
- `wlit` is the last frame with the lamp over the empty chair turned up; it fades in while the invitation is hovered.
- `LIFT` in `pack.cjs` sets how far the shadows are opened; changing it needs no new render.
- `<frames>` is any folder outside the repository.
