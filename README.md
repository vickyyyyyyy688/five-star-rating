# Five Star Rating

A digital specimen archive of nine interactive glass sculptures. Three groups trace a progression from surface residue to hidden disruptions and spreading contamination.

## Explore

- Enter through the microscope, or open the index to see all nine specimens.
- Choose a dish. Drag the glass to stretch it, then release to let it spring back. Drag the empty space to rotate the view.
- Scroll or pinch to zoom. Open **Interaction controls** to change the softness, try **Wobble** or **Drop**, or use **Reset** to restore the original view and shape.
- **Wobble** holds a new pose. Pulling and releasing the glass returns it to that pose.

## Run locally

From the root of this repository, serve the files with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the archive](http://127.0.0.1:8000/) or [specimen 05](http://127.0.0.1:8000/#05) in a modern browser. Use a local server so the browser can load the models and animation data. No build step is required.

## Files

| Path | Contents |
| --- | --- |
| `index.html`, `archive.css` | Page structure, layout and responsive styles |
| `archive.js` | Navigation, index and specimen controls |
| `instrument.js` | Microscope entry sequence |
| `jelly.js` | Glass rendering, picking and elastic deformation |
| `models/` | Nine web-ready meshes |
| `assets/` | Images and diagonal flip sequences |
