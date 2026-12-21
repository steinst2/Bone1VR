# Bone1VR: Firebase security review and hardening (December 2026)

Response to the external review. Everything below is based on the actual frontend code (`index.html`), not assumptions.

## 1. What the app actually reads and writes

| Client | Operation | Path (under `bone1vr/anatomy/<code>/`) | Auth |
|---|---|---|---|
| Teacher | Create lesson (PUT), update lesson (PATCH), heartbeat (PUT) | `lesson`, `lesson/hb` | Google sign-in |
| Teacher | Watch check-ins (server-sent events) | `presence` (read) | Google sign-in |
| Teacher | End session (DELETE) | `<code>` (whole session) | Google sign-in |
| Headset | Check in every 15 s (PUT `{t: server timestamp}`) | `presence/<id>` | none before; anonymous after |
| Headset | Follow the lesson (server-sent events) | `lesson` (read) | none |
| Anyone | Teams | **not used anywhere yet** (bone passing isn't built) | n/a |

## 2. Assessment of the previous rules

| Concern | Finding | Severity |
|---|---|---|
| A. Public reads | `.read: true` on the whole session exposed `presence` and `teams` to anyone, though headsets only need `lesson`. Lesson data is section/tool state with no personal data, so reading it is low-risk. 4-digit codes can be enumerated, but an active code only reveals what section the class is on. | Low |
| B. Presence | Any client could write or overwrite any device's check-in, because device IDs were just strings. Worst case: inflated or wiped headset counts. No data exposure. | Low–medium |
| C. Teams | Anyone could write or delete anything under `teams` while a session existed, and the app never uses this path. Unnecessary open write. | Medium |
| D. Validation | Session code and timestamp type were validated; extra fields in a check-in were not rejected; timestamps could be any number. | Low |

## 3. New rules (`database.rules.json`) and what changed

1. **Reads narrowed.** Public read only on `lesson` (what headsets follow). `presence` readable by the teacher only. `teams` and everything else: no read.
2. **Teams closed.** No student write rule, so only the teacher can write (inherited from the session-level teacher rule). When bone passing is built, it will get its own narrow path with its own rules, reviewed then.
3. **Presence tied to identity.** Each headset signs in with Firebase anonymous auth (no account, email or name) and may write only `presence/<its own uid>`, only while the session's lesson exists.
4. **Presence validated.** Only the field `t` is allowed; `t` must be a number within 60 s of server time (the app writes the server timestamp).
5. **Unchanged.** Only the teacher's verified Google email can create, change or end a session; session codes must be 4 digits.

Session codes stay at 4 digits: easy to type on a headset keypad, and the only data they unlock is non-sensitive lesson state. Moving to 6 digits is a one-line change if wanted.

## 4. Frontend changes (already pushed; compatible with old and new rules)

- Headsets sign in anonymously through the Identity Toolkit REST API on join, keep the refresh token in that browser, and check in at `presence/<uid>` with the token.
- The teacher's check-in listener sends the teacher's token and reconnects when it expires.
- If anonymous sign-in fails, the headset still follows the lesson (public read); only the check-in count is affected.

## 5. Migration (no class running, so no live sessions to disrupt)

1. Firebase console: **Authentication > Sign-in method > Add new provider > Anonymous > Enable > Save.**
2. Test the new rules in the **Rules Playground** (Realtime Database > Rules > Rules Playground) before publishing (section 6).
3. Paste `database.rules.json` (with `TEACHER_EMAIL` replaced) and **Publish**.
4. Run the app test in section 6.

Between pushing the frontend and publishing the rules, headsets still follow the lesson; only the headset count may read 0.

## 6. Test plan

**Rules Playground (before publishing).** Location paths use a real-looking code, e.g. `/bone1vr/anatomy/1234/...`. For "exists" checks, first create a lesson in the Data tab at `/bone1vr/anatomy/1234/lesson` with `{"m":"skull"}`.

| # | Simulate | Auth | Location | Expect |
|---|---|---|---|---|
| 1 | Read | unauthenticated | `/bone1vr/anatomy/1234/lesson` | allowed |
| 2 | Read | unauthenticated | `/bone1vr/anatomy/1234/presence` | denied |
| 3 | Read | Google, your email | `/bone1vr/anatomy/1234/presence` | allowed |
| 4 | Set `{"m":"skull"}` | Google, your email | `/bone1vr/anatomy/1234/lesson` | allowed |
| 5 | Set `{"m":"skull"}` | anonymous | `/bone1vr/anatomy/1234/lesson` | denied |
| 6 | Set `{"m":"skull"}` | Google, another email | `/bone1vr/anatomy/1234/lesson` | denied |
| 7 | Set `{"t":{".sv":"timestamp"}}` | anonymous, uid `abc123` | `/bone1vr/anatomy/1234/presence/abc123` | allowed |
| 8 | same | anonymous, uid `abc123` | `/bone1vr/anatomy/1234/presence/zzz999` | denied (someone else's) |
| 9 | Set `{"t":{".sv":"timestamp"},"x":1}` | anonymous, uid `abc123` | `.../presence/abc123` | denied (extra field) |
| 10 | Set `{"t":1}` | anonymous, uid `abc123` | `.../presence/abc123` | denied (old timestamp) |
| 11 | Set `{"t":{".sv":"timestamp"}}` | anonymous, uid `abc123` | `/bone1vr/anatomy/9999/presence/abc123` (no lesson) | denied |
| 12 | Set `{"a":1}` | anonymous | `/bone1vr/anatomy/1234/teams` | denied |
| 13 | Set `{"m":"skull"}` | Google, your email | `/bone1vr/anatomy/12345/lesson` | denied (5-digit code) |
| 14 | Remove | Google, your email | `/bone1vr/anatomy/1234` | allowed |

**App test (after publishing).** Teacher signs in, starts a session; laptop shows the code. Headset (or phone) joins: follows section, tools, highlight, Eyes on me; laptop count reads 1. End session: the session disappears from the Data tab.

**Malicious client checks** (optional, from any computer):
`curl -X PUT -d '{"m":"x"}' https://bone1vr-default-rtdb.firebaseio.com/bone1vr/anatomy/1234/lesson.json` → `Permission denied`.

## 7. Rollback

Paste `database.rules.previous.json` (with the email filled in) into Rules and Publish. The current app works with the old rules too (the headset count may read 0). To roll back the app as well, revert the commit on GitHub.

## 8. App Check and the API key

- **App Check (reCAPTCHA Enterprise):** deferred. It would add Google's reCAPTCHA scripts to every headset, which is untested on managed Quest browsers and the school filter. If added later: monitoring mode first, confirm Quest clients get tokens, then enforce. Not a substitute for the rules above.
- **API key:** confirm in Google Cloud Console > APIs & Services > Credentials that the auto-created browser key is restricted to Firebase APIs (it needs Identity Toolkit and Token Service). Don't add unrelated paid APIs (Gemini, Maps) to it. A website restriction to `steinst2.github.io/*` and `bone1vr.firebaseapp.com/*` is possible but optional; test sign-in right after if applied. No rotation needed: the key is public by design.
