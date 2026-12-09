# Insubordination — Classroom Server

Students play each other online; the teacher pairs them and watches every game live.

- `public/` — the web pages: `index.html` (students), `teacher.html` (teacher dashboard), `practice.html` (play the computer), card images and styles.
- `src/` — the game server: `worker.js` (classes, students, pairing, live updates) and `rules.js` (the game rules).
- `wrangler.jsonc` — tells Cloudflare how to run it. Keep the name `insubordination` unless you also rename the Cloudflare project.

After it's deployed:
- Students: `https://insubordination.<your-subdomain>.workers.dev`
- Teacher: `https://insubordination.<your-subdomain>.workers.dev/teacher.html`

The teacher password is the secret `TEACHER_PASSWORD`, set in Cloudflare under the Worker's Settings → Variables and Secrets.
