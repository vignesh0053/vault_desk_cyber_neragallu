# VaultDesk regression results

Node.js 24.22.3 on Linux. The starter ran the same tests with the original application files. For commands and test setup, see section 5 of REPORT.md.

| Test | Starter | Final | Final loopback |
|---|---|---|---|
| RISK-01 independent default signing keys and stable configured keys | Fail | Pass | Pass |
| RISK-02 administrative attachment contains only intended CSV fields | Fail | Pass | Pass |
| VD-01 login requires a supplied credential | Fail | Pass | Pass |
| VD-02 Reject unsupported token algorithms and invalid signatures | Fail | Pass | Pass |
| VD-03 Require a future integer expiry | Fail | Pass | Pass |
| VD-04 Reject duplicate canonical usernames | Fail | Pass | Pass |
| VD-05 Require an exact nonempty reset credential | Fail | Pass | Pass |
| VD-06 Enforce reset expiration | Fail | Pass | Pass |
| VD-07 Limit profile edits to display name and email | Fail | Pass | Pass |
| VD-08 Keep recursive preferences isolated | Fail | Pass | Pass |
| VD-09 Return only directory fields | Fail | Pass | Pass |
| VD-10 Restrict CSV to administrators | Fail | Pass | Pass |
| VD-11 Limit public status metadata | Fail | Pass | Pass |
| VD-12 Use identical login failure responses | Fail | Pass | Pass |
| CSV treats formula-leading user values as text while preserving ordinary values | Fail | Pass | Pass |
| Admin export control authenticates the download and uses a blob URL | Fail | Pass | Pass |
| Password and explicitly configured recovery login | Fail | Pass | Pass |
| Registration creates a unique ordinary account and rejects invalid input | Pass | Pass | Pass |
| Forgot and reset issue a single-use credential and change the password | Pass | Pass | Pass |
| Profile, preferences and directory retain legitimate updates | Pass | Pass | Pass |
| Admin statistics, secrets, user management and access boundaries | Fail | Pass | Pass |
| 01 Login requires the real password; missing password or a recovery override is rejected | Fail | Pass | Pass |
| 02 Unknown username and incorrect password produce the same generic denial | Fail | Pass | Pass |
| 03 Registration rejects case-insensitive duplicates, preserving the original account | Fail | Pass | Pass |
| 04 Password reset requires the complete issued token | Fail | Pass | Pass |
| 05 An expired reset token cannot change a password | Fail | Pass | Pass |
| 06 Tokens enforce the configured signature algorithm, valid signature and required expiry | Fail | Pass | Pass |
| 07 Unconfigured instances have unpredictable, independent signing keys | Fail | Pass | Pass |
| 08 Profile edits accept the intended fields without changing privileges | Fail | Pass | Pass |
| 09 Preference merge ignores inherited and prototype-mutating properties | Fail | Pass | Pass |
| 10 Staff directory exposes public staff fields, not credential or reset records | Fail | Pass | Pass |
| 11 CSV export requires an administrator and excludes credential fields and active formulas | Fail | Pass | Pass |
| 12 Public status contains only allow-listed build metadata | Fail | Pass | Pass |
| Compatibility: valid registration, login, profile and preferences, directory, and one-time reset still work | Pass | Pass | Pass |
| Compatibility: admin statistics, secrets, CSV export, user listing and legitimate role changes still work | Pass | Pass | Pass |
| A: all five original accounts can sign in | Pass | Pass | Pass |
| B: sign-up length boundaries, missing and invalid inputs | Pass | Pass | Pass |
| C: profile trim, empty email, invalid email, no partial mutation | Pass | Pass | Pass |
| D: preference values can be set and cleared; partial update preserves existing preference | Pass | Pass | Pass |
| E: admin rejects invalid role, unknown user and own role changes | Pass | Pass | Pass |
| F: replacing a reset code invalidates the earlier code | Pass | Pass | Pass |
| G: malformed registration displayName should get 400 rather than 500 | Fail | Pass | Pass |
| H: invalid theme and digest types should be rejected, with no mutation | Fail | Pass | Pass |
| I: oversized JSON receives 413 | Fail | Pass | Pass |
| J: prior sign-in session is invalid after a successful password reset (security hardening) | Fail | Pass | Pass |
| K: all protected endpoints reject missing credentials (including regular profile, directory and admin) | Fail | Pass | Pass |
| Headers protect HTML and prevent API caching | Fail | Pass | Pass |
| Auth limit returns a retry time and expires without blocking the directory | Fail | Pass | Pass |
| Recovery is scoped to the named administrator | Fail | Pass | Pass |
| Email length limit is inclusive | Fail | Pass | Pass |
| Preference limits preserve earlier settings on rejection | Fail | Pass | Pass |
| Session across registration, profile, preferences, role changes and reset | Pass | Pass | Pass |
| Malformed input and failed edits preserve state | Pass | Pass | Pass |
| Public health metadata and authorized CSV remain usable | Pass | Pass | Pass |
| Rejected reset and duplicate signup preserve an active recovery and account state | Fail | Pass | Pass |
| Explicit demotion revokes historical administrator access on active sessions | Fail | Pass | Pass |
| Sign out clears forms, session storage and account panels | Fail | Pass | Pass |
| Hidden controls stay hidden despite flex layout | Fail | Pass | Pass |
| Invalid theme or digest values cannot change saved choices | Fail | Pass | Pass |
| Profile input types and nullable email are enforced without partial updates | Fail | Pass | Pass |
| Recovery simulation rotates codes and keeps them out of public replies | Pass | Pass | Pass |
| Malformed JSON and oversized requests return client errors without account changes | Fail | Pass | Pass |
| Reset errors do not distinguish account existence for invalid credentials | Fail | Pass | Pass |

All runs completed. No skipped or cancelled tests.
