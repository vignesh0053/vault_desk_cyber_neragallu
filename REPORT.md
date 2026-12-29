# RE:WIND 2026 — Project Report

**Team / Solo name:** CYBER NERAGALLU  
**Project / Track:** Track 01 — VaultDesk (Cybersecurity)  
**Repository URL:** https://github.com/dhanushveerla/rewind-2026-cyber-neragallu.git  

**Team ID:** NA  
**Participants:** B.SRISHANTH, B SRISHANTH, CH HANEESH, P VIGNESH  
**Representative:** HANEESH  
**Submission:** 29-12-2026, 12:16 PM

## 1. Problem Understanding

VaultDesk lets staff manage accounts, reset passwords, edit profiles and search the directory. Administrators also manage roles, review statistics and secrets, and export user records. We found that the portal could accept invalid credentials, retain access after account changes and expose private information through routine requests.

## 2. Bug Fixes

Bugs 01–12 correspond to our VD-01 through VD-12 tests. Bugs 13–23 cover additional fixes. Each root cause cites the original starter files.

### Bug 01 — Missing password accepted

- **Problem:** Login could succeed without a password.
- **Root cause:** `src/routes/auth.js:16–20` — The missing password matched an unset recovery code.
- **Fix:** Require a nonempty string and restrict emergency access to a configured administrator.
- **Verification:** `tests/VD-01.test.js` — The same request changed from 200 with a token to 401 without one.

### Bug 02 — Unsupported token algorithm accepted

- **Problem:** The server accepted a token with an unsupported signing algorithm.
- **Root cause:** `src/security.js:34–42` — Signature checking ran only when the algorithm branch produced an expected signature.
- **Fix:** Require HS256 and check every signature before using account claims.
- **Verification:** `tests/VD-02.test.js` — The unsupported token passed before. Now it and a bad signature both fail, while a valid token passes.

### Bug 03 — Missing token expiry accepted

- **Problem:** A session could remain valid without a usable expiry time.
- **Root cause:** `src/security.js:44` — The expiry check ran only for truthy values and permitted the current second.
- **Fix:** Require a safe integer strictly later than the current second.
- **Verification:** `tests/VD-03.test.js` — A missing expiry passed before. Missing, malformed, current and past values now fail.

### Bug 04 — Duplicate usernames with different capitalization

- **Problem:** A second registration could replace an existing account.
- **Root cause:** `src/routes/auth.js:32–40` — Registration checked the original spelling but stored the lowercase name.
- **Fix:** Use the same normalized key for lookup and insertion, and create a fresh record only if available.
- **Verification:** `tests/VD-04.test.js` — A case variant changed from 201 to 409. The original password still works.

### Bug 05 — Partial password reset codes accepted

- **Problem:** An incomplete reset code could change a password.
- **Root cause:** `src/routes/auth.js:60–61` — The handler checked whether the stored code contained the supplied text.
- **Fix:** Require a complete, nonempty string equal to the stored code.
- **Verification:** `tests/VD-05.test.js` — A partial code changed from 200 to 400. The previous password remained valid.

### Bug 06 — Expired password reset codes accepted

- **Problem:** The portal allowed resets after the deadline.
- **Root cause:** `src/routes/auth.js:47–48, 60–64` — The request handler stored the deadline but the reset handler never checked it.
- **Fix:** Require a future integer deadline and clear the code and deadline on success.
- **Verification:** `tests/VD-06.test.js` — An expired code changed from 200 to 400. Missing and malformed deadlines also failed.

### Bug 07 — Profile edits changed protected fields

- **Problem:** An ordinary profile edit could change account privileges.
- **Root cause:** `src/routes/account.js:14–27` — The route copied fields after excluding only a few protected names.
- **Fix:** Accept only display name and email. Validate the full edit before writing either field.
- **Verification:** `tests/VD-07.test.js` — A mixed edit changed from 200 to 400. The name stayed unchanged and admin access returned 403.

### Bug 08 — Nested preferences changed shared defaults

- **Problem:** One account’s updates could affect inherited settings.
- **Root cause:** `src/merge.js:3–12` — The merge reused nested objects inherited from the target’s prototype.
- **Fix:** Use only own keys, ignore reserved prototype names and create local objects for nested updates.
- **Verification:** `tests/VD-08.test.js` — A blue default previously turned green. Now only the edited object turns green.

### Bug 09 — Directory exposed private account data

- **Problem:** Staff could see internal fields in directory responses.
- **Root cause:** `src/views.js:12–14` — The directory returned fields from the stored account without a strict public field list.
- **Fix:** Build each entry from ID, username, display name, role and last-seen time.
- **Verification:** `tests/VD-09.test.js` — The starter returned extra keys. Both test entries now contain exactly the five public fields.

### Bug 10 — CSV export lacked an administrator check

- **Problem:** Anonymous visitors could download the user list.
- **Root cause:** `src/routes/users.js:12–18` — The export route did not apply the administrator check used on the list route.
- **Fix:** Require administrator access and send the browser session token with the download request.
- **Verification:** `tests/VD-10.test.js` — Anonymous export changed from 200 to 401. A member received 403 and an administrator downloaded the file with 200.

### Bug 11 — Status exposed private configuration

- **Problem:** Public service status included authentication settings.
- **Root cause:** `server.js:17–23` — The handler copied the entire configuration into the build response.
- **Fix:** Select only the application name, version and start time for the build object.
- **Verification:** `tests/VD-11.test.js` — The original included extra settings. The repaired service returned exactly three build fields and remained healthy.

### Bug 12 — Login errors disclosed registered names

- **Problem:** Failed logins revealed whether a username existed.
- **Root cause:** `src/routes/auth.js:16–20` — Unknown names returned early with a different status and message.
- **Fix:** Use the same denial response and perform comparable password checks for unknown accounts.
- **Verification:** `tests/VD-12.test.js` — Unknown and incorrect credentials previously returned 404 and 401 respectively. Both now return identical 401 responses.

### Bug 13 — Shared default signing key

- **Problem:** Separate installations could accept each other’s sessions.
- **Root cause:** `src/config.js:5` — Every unconfigured instance used the same built-in key.
- **Fix:** Generate a random 32-byte key at startup unless a nonblank key is supplied.
- **Verification:** `tests/RISK-01.test.js` — Two default starts previously shared a key. They now reject each other’s tokens, while matching configured keys still work.

### Bug 14 — Credential fields in the admin CSV

- **Problem:** The exported file contained password hashes and salts.
- **Root cause:** `src/routes/users.js:13–15` — The CSV header and data rows included credential fields.
- **Fix:** Export only ID, username, display name, email and role.
- **Verification:** `tests/RISK-02.test.js` — The file went from seven columns to five and excluded the sensitive values.

### Bug 15 — Legacy administrator rights survived demotion

- **Problem:** A demoted administrator retained access to statistics.
- **Root cause:** `src/routes/users.js:26` and `src/middleware.js:21–23` — The role changed but the legacy administrator flag stayed active.
- **Fix:** Clear the legacy flag on explicit role assignment so the current role controls access.
- **Verification:** `tests/legacy-role.test.js` — The same session received 200 after demotion before the fix and 403 afterwards.

### Bug 16 — Spreadsheet formulas in exported text

- **Problem:** Some profile values could be interpreted as formulas when imported.
- **Root cause:** `src/routes/users.js:17` — CSV quoting preserved field boundaries without marking formula-like values as text.
- **Fix:** Prefix formula-like cells with an apostrophe during export only.
- **Verification:** `tests/csv-text.test.js` — The prefix was absent before. All four tested leading characters now receive it and ordinary text stays unchanged.

### Bug 17 — Invalid preference values persisted

- **Problem:** The portal stored unsupported themes and nonboolean digest choices.
- **Root cause:** `src/routes/account.js:30–33` — The route merged input without checking supported values.
- **Fix:** Validate the theme and digest before applying any part of the update.
- **Verification:** `tests/preferences-values.test.js` — Invalid updates changed from 200 to 400. Earlier choices survived and valid partial changes worked.

### Bug 18 — Reset errors disclosed account existence

- **Problem:** A short replacement password produced different messages for different accounts.
- **Root cause:** `src/routes/auth.js:56–58` — The route looked up the username before checking password length.
- **Fix:** Validate the new password first so the response is independent of account lookup.
- **Verification:** `tests/reset-response.test.js` — The two error messages differed before and now match with status 400.

### Bug 19 — Oversized requests returned server errors

- **Problem:** An oversized JSON body appeared to cause an internal failure.
- **Root cause:** `server.js:28–31` — The error handler mapped the parser’s size error to the generic server response.
- **Fix:** Handle the size error explicitly and preserve the separate malformed JSON response.
- **Verification:** `tests/request-errors.test.js` — The oversized request changed from 500 to 413. Malformed JSON still returned 400.

### Bug 20 — Malformed registration display names

- **Problem:** An invalid display name could interrupt registration with a server error.
- **Root cause:** `src/routes/auth.js:35–39` — Registration converted arbitrary input to text without checking its type.
- **Fix:** Validate the type before creating the account and trim valid names.
- **Verification:** `tests/http.test.js` — Case G changed from 500 to 400 for malformed input. Correcting the same registration returned 201.

### Bug 21 — Old sessions survived password resets

- **Problem:** Previous sessions could still access the account after a password change.
- **Root cause:** `src/routes/auth.js:63–65` and `src/middleware.js:8–9` — Reset changed the password without invalidating previously issued sessions.
- **Fix:** Sign an account version into each token, compare it on every request and increment it on reset.
- **Verification:** `tests/http.test.js` — Case J previously received 200 with an old session. Both old sessions now receive 401 while a fresh login and another user still work.

### Bug 22 — Sign-out left private content in the page

- **Problem:** Forms and admin panels retained account details after sign-out.
- **Root cause:** `public/app.js:62–67` — The handler removed the session and hid the page without clearing its contents.
- **Fix:** Reset the six forms and empty account panels, messages and identity text on sign-out.
- **Verification:** `tests/logout.test.js` — The original failed the form cleanup check. The repaired test passed and Chromium confirmed that the password and secrets were cleared.

### Bug 23 — Hidden controls remained visible

- **Problem:** Navigation and inactive forms could appear on the initial screen.
- **Root cause:** `public/style.css:19, 28` — Flex layout rules overrode the browser’s default hidden state.
- **Fix:** Give the hidden attribute priority over layout display rules.
- **Verification:** `tests/logout.test.js` — The starter lacked the hidden rule and failed the check. The rule now passes and Chromium confirmed the controls stay hidden.

## 3. Testing Summary

- **Test command:** `npm test` after `npm ci` in the project root. We used Node.js 24.22.3 on Linux.
- **Test results:** The same 63 tests produced 15 passes and 48 failures on the starter. The final build passed all 63 with zero failures or skips, both normally and with `VD_LOOPBACK=1 npm test`. Several tests cover the same fix. See the [test-by-test results](evidence/RESULTS.md).
- **Existing features checked:** All five demo accounts, registration, duplicate rejection, one-time password reset, profile editing, theme and digest preferences, the directory, role changes, admin statistics, secrets and CSV download. We also checked sign-out, page reload and recovery in Chromium 156.
- **Additional safeguards checked:** The HTTP suite verified administrator-only emergency access, response headers, authentication rate limits, email length and preference complexity. These five safeguards are separate from the 23 fixes above.

## 4. Remaining Issues

The demo prints password reset codes to the server console. Account updates, session versions and rate limits are held in memory. Signing out clears the browser but a previously copied token may remain valid until expiry or password reset. We verified exported CSV text without opening it in a spreadsheet application.

## 5. Approach and Learning

Restricting CSV export to administrators also required changing the browser download. A regular link could not send the token stored in the browser. We switched to an authenticated request and checked the downloaded file in Chromium. We also kept nested preferences working by validating updates before merging them.

We used AI to compare three team implementations, combine selected fixes, adapt tests and draft this report. We checked the suggestions against the source, ran the same tests on the starter and repaired application, and verified key workflows in a browser. For the starter replay, we copied only `tests/` into a fresh starter directory and ran `npm ci` followed by `node --test tests/*.test.js`. This helped us distinguish a failing test from a separate defect.
