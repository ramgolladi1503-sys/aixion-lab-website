# Aixion Lab — Living Lab

The six scenes share one Three.js stage. Each station has a hash route, and the page can be used with the keyboard, touch, mouse or reduced motion. The optional overhead opening plays on a direct visit to the root. Skip intro jumps to the controls. Pause freezes ambient motion. The Research lens uses a local distortion of the illustrative curves. No market data, agent commands or files are read by these simulations.

## Running the project

Use Node 22.12+ and run the following at the repository root.

    npm ci
    npm run dev

The development root points at public/redesign/index.html. For production run the following.

    npm run build
    node scripts/serve-export.mjs --port 3000

The existing export step publishes the landing page as out/index.html. The rest of the site keeps its detail routes. Publish the contents of out through the existing Netlify configuration. The static archive needs an HTTP server at the origin root. Use the standalone HTML to review from disk. Links from that file to detailed records use the public domain.

## Editing

- living/stage.js builds the geometry, material and interaction model.
- living/ui.js supplies chapter copy, simulation state and navigation.
- public/lab/style.css and public/redesign/index.html control the layout.
- public/lab/app.js is the committed browser bundle. Regenerate it after source changes, before running the root build, using the two commands below.
- WebGL fallback renders in public/lab use the same chapter names. Re-export them from the canvas after significant visual changes.
- The supplied metallic logo appears in the header. The overhead lettering is generated geometry.

    npm --prefix living install
    npm --prefix living run build

Run the focused browser checks after building.

    npx playwright install chromium
    npx playwright test tests/living-lab.spec.ts

The previous design's visual baselines and section assertions describe the retired homepage. The new tests cover the six scene controls on the exported site.

## Reading routes

Share /#ram for a recruiter introduction or /#services for a project enquiry. Both skip the opening. The other reading routes are /#projects, /#tradebot, /#governance, /#permissions, /#analytics and /#notes. Closing the reading view resumes the underlying scene. Edit these sections in public/redesign/index.html. The project records, longer research articles and career pages retain their existing URLs.

For the single-file review export, run python3 living/preview.py at the repository root. The review file includes the original résumé for local downloads. Detailed records open the public site.

Reading routes use scroll-snapped full screens. Each h3 or h4 in a reading section begins a shot. The shots object in living/ui.js selects the station for each heading. The portfolio adds a simulated mobile review and a replayable approval gate. The original six scenes resume on close. The motion preference applies to camera travel and ambient movement.

The lab directory uses directory.webp with DOM controls. The reading camera switches to dedicated Three.js instruments for shots 10–14. The NIFTY replay is synthetic and has no market or trading connections. Research curves are illustrative. To regenerate the standalone preview after changes, build the JS bundle first.

The orange terminal and “What we do” open the services directory. Service buttons jump to their corresponding headings. From living/, use blender -b -t 2 -P mark.py to recreate the animated model and export the bevelled meshes as mark.json. Rebuild the JavaScript after editing these assets. mark.js shares one transparent WebGL canvas between the current navigation surfaces, with signal.svg as fallback.
