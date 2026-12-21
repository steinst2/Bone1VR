# Class sync with Firebase (one-time setup, about 10 minutes)

Firebase carries the small "where is the teacher" and "who has the bone" messages over plain HTTPS.
Students don't sign in to anything. Only the teacher signs in, on the laptop, with Google, so only the teacher can change the lesson.
The free Spark plan is enough for one class (up to 100 connections at once), with no time limit and no card needed.

1. Go to https://console.firebase.google.com, choose **Create a project**, name it (for example `bone1vr`) and turn off Google Analytics.
2. **Build > Realtime Database > Create database.** Pick a United States location and **Start in locked mode**. Copy the address at the top of the Data tab (like `https://bone1vr-xxxx-default-rtdb.firebaseio.com`).
3. **Build > Authentication > Get started > Sign-in method > Google.** Turn it on, pick your email as the support email, and **Save**.
4. Authentication **Settings > Authorized domains > Add domain**: `steinst2.github.io`
5. **Realtime Database > Rules.** Paste `database.rules.json` from this repo, replace `TEACHER_EMAIL` with the Google email you sign in with (all lowercase), and **Publish**. These rules only accept 4-digit session codes, let headsets read the lesson but write only their own check-in (via anonymous sign-in), and keep teams teacher-only. Also enable **Authentication > Sign-in method > Anonymous**. See SECURITY-REVIEW.md.
6. Gear icon > **Project settings > General.** Copy the **Web API key**. If there's none yet, under "Your apps" click the web icon `</>`, give it a nickname, register it (no Hosting), and the key appears.
7. Put the database address and the API key into `sync-config.js` (or send them to Claude to do it).

In class: open the app on the laptop, click **Sign in with Google** under **Class session** (the laptop remembers you),
press **Start class session**, and project the QR code. Students scan it and choose **Join class**, or type the 4-digit code.

What's stored: the current section, view, tools, highlighted structure, figure, "Eyes on me", and a heartbeat per headset
(a random device ID and a time). No names or student data.
