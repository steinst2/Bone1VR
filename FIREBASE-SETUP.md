# Class sync with Firebase (one-time setup, about 10 minutes)

Firebase carries the small "where is the teacher" and "who has the bone" messages over plain HTTPS.
Students don't sign in to anything. Only the teacher signs in, on the laptop, so only the teacher can change the lesson.
The free Spark plan is enough for one class (up to 100 connections at once).

1. Go to https://console.firebase.google.com and choose **Create a project**. Name it (for example `bone1vr`). Turn off Google Analytics.
2. Left menu: **Build > Realtime Database > Create database**. Pick a United States location. Choose **Start in locked mode**.
3. Left menu: **Build > Authentication > Get started**. Under **Sign-in method**, enable **Email/Password**.
4. Still in Authentication, open **Users > Add user**. Enter the email and a password you'll use to sign in on your laptop. After it's created, copy the **User UID** shown in the list.
5. Back in **Realtime Database**, open the **Rules** tab. Paste the contents of `database.rules.json` from this repo, replace `TEACHER_UID` with the UID you copied, and click **Publish**.
6. Gear icon > **Project settings > General**. Copy the **Web API key**. (If there's no key yet, under "Your apps" click the web icon `</>`, give it a nickname and register it; you don't need Firebase Hosting.)
7. Copy the database address from the top of the Realtime Database page (it looks like `https://bone1vr-xxxx-default-rtdb.firebaseio.com`).
8. Put the address and the key into `sync-config.js` in this repo (or send them to Claude to do it).

In class: open the app on the laptop, sign in under **Class session**, press **Start class session**, and project the QR code.
Students scan it with the headset and choose **Join class**, or type the 4-digit code on the keypad.

What's stored: the current section, view, tools, highlighted structure, figure, "Eyes on me", and a heartbeat per headset
(a random device ID and a time). No names or student data.
