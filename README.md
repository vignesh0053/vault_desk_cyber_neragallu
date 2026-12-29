<!--
  VaultDesk | RE:WIND 2026 — CYBER NERAGALLU
  README aligned with REPORT.md and evidence/RESULTS.md
-->

<div align="center">

# 🔐 VaultDesk
### A security-hardened account portal

**RE:WIND 2026 · Track 01 — Cybersecurity · Team CYBER NERAGALLU**

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.21.2-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Tests](https://img.shields.io/badge/Regression_tests-63%2F63_passing-2ea44f?logo=githubactions&logoColor=white)](./evidence/RESULTS.md)
[![Track](https://img.shields.io/badge/RE%3AWIND-2026-blue)](https://github.com/dhanushveerla/rewind-2026)
[![Security](https://img.shields.io/badge/Focus-Application_Security-8A2BE2)](#security-improvements)

*A fictional staff account portal repaired and strengthened through security-focused code review, regression testing, and browser verification.*

</div>

---

## 📌 Project at a glance

| | |
|---|---|
| **Project** | VaultDesk — account and administration portal |
| **Event / Track** | RE:WIND 2026 · Track 01 |
| **Team** | CYBER NERAGALLU |
| **Participants** | B. Srishanth, B. Srishanth, CH Haneesh, P. Vignesh |
| **Representative** | Haneesh |
| **Stack** | Node.js · Express · HTML · CSS · JavaScript |
| **Test environment** | Node.js 24.22.3 on Linux |
| **Submission date** | 29 December 2026 |
| **Repository** | [vault_desk_cyber_neragallu](https://github.com/vignesh0053/vault_desk_cyber_neragallu) |

## 🛡️ What is VaultDesk?

VaultDesk is a fictional company portal for staff account management. Users can sign in, register, recover passwords, edit their profiles, manage preferences, and browse a staff directory. Administrators have additional access to role management, statistics, secrets, and CSV exports.

The original challenge contained **12 intentional security bugs**. During review, the team also identified and corrected additional weaknesses. The final implementation documents **23 fixes**, alongside compatibility and hardening checks.

## ✨ Features

| Area | Capabilities |
|---|---|
| 🔑 Authentication | Password-based login, signed sessions, consistent login-denial responses |
| 🧾 Registration | New account creation, input validation, case-insensitive duplicate prevention |
| ♻️ Password recovery | One-time reset credentials, expiry checks, session invalidation after reset |
| 👤 Profile | Validated display-name and email updates |
| 🎨 Preferences | Theme and digest settings with safe nested updates |
| 📇 Staff directory | Public, allow-listed staff fields only |
| 🛠️ Administration | Role management, statistics, secrets, and administrator-only CSV export |
| 📤 CSV safety | Credential-field exclusion and formula-leading value protection |
| 🚦 Request handling | Input-size errors, authentication limits, and safer response headers |

## 🧭 How the application fits together

The following high-level view shows the main request flow and security boundaries.

```mermaid
flowchart TD
    A[Browser] --> B[Express application]
    B --> C[Input validation]
    C --> D[Authentication middleware]
    D --> E{Authenticated?}
    E -- No --> F[401 response]
    E -- Yes --> G{Role / permission check}
    G -- Standard user --> H[Profile · Preferences · Directory]
    G -- Administrator --> I[Admin tools · CSV export]
    H --> J[Account store]
    I --> J
    B --> K[Public allow-listed status]
```

## 🔒 Security improvements

The fixes below are grouped by the protection they provide. The full report contains the original root cause, source location, code change, and test evidence for each numbered bug.

| Security area | What was fixed | Report references |
|---|---|---|
| Authentication & sessions | Missing-password login, token algorithm/signature validation, required expiry, generic login errors, random per-instance signing keys, session invalidation after password reset | 01–03, 12–13, 21 |
| Account & recovery | Duplicate usernames, partial/expired reset codes, reset-response information leakage, malformed registration input | 04–06, 18, 20 |
| Authorization & privacy | Protected profile fields, private directory fields, administrator-only export, public status allow-list, demotion revoking old admin rights | 07, 09–11, 15 |
| Data integrity | Safe nested preference merging, preference value validation, formula-safe CSV cells | 08, 16–17 |
| Request & browser safety | Oversized JSON handling, sign-out content cleanup, hidden controls respecting the hidden state | 19, 22–23 |

### Security design highlights

- **Strict token checks:** only the supported signing algorithm is accepted; signatures and future integer expirations are checked.
- **Safer defaults:** an unconfigured instance generates its own random signing key rather than sharing a built-in default.
- **Least-privilege responses:** directory, status, and CSV outputs expose only intended fields.
- **Administrator boundaries:** sensitive administrative operations require administrator authorization.
- **Safer account changes:** profile and preference inputs are validated before any mutation.
- **Recovery hardening:** reset credentials must match exactly, must be unexpired, and successful resets invalidate earlier sessions.
- **CSV protection:** password hashes and salts are excluded, and formula-leading values are exported as text.

## 🧪 Test results

<div align="center">

[![Regression suite](https://img.shields.io/badge/Regression_suite-63_tests-2ea44f?style=for-the-badge)](./evidence/RESULTS.md)
[![Starter baseline](https://img.shields.io/badge/Starter-15_pass%20%2F%2048_fail-orange?style=for-the-badge)](./evidence/RESULTS.md)
[![Final build](https://img.shields.io/badge/Final-63_pass%20%2F%200_fail-brightgreen?style=for-the-badge)](./evidence/RESULTS.md)

</div>

The same **63 tests** were run against the original starter and the repaired application:

| Test run | Passed | Failed | Skipped |
|---|---:|---:|---:|
| Original starter | 15 | 48 | 0 |
| Final application | **63** | **0** | **0** |
| Final application with `VD_LOOPBACK=1` | **63** | **0** | **0** |

The team also checked the five supplied demo accounts and the main user and administrator workflows in Chromium.

**Run the tests locally:**

```bash
npm ci
npm test
```

For the loopback test mode:

```bash
VD_LOOPBACK=1 npm test
```

Detailed test-by-test outcomes are available in **[evidence/RESULTS.md](./evidence/RESULTS.md)**.

## 🚀 Run locally

### Requirements

- Node.js 18 or later
- npm
- A terminal

### Install and start

```bash
git clone https://github.com/vignesh0053/vault_desk_cyber_neragallu.git
cd vault_desk_cyber_neragallu
npm ci
npm start
```

Open **http://localhost:4101** in your browser.

### Useful commands

| Command | Purpose |
|---|---|
| `npm ci` | Install the exact dependencies in the lock file |
| `npm start` | Start the VaultDesk server |
| `npm test` | Run the complete Node.js test suite |

> **Demo data:** The project includes fictional practice accounts. See [START_HERE.md](./START_HERE.md) for the supplied local demo-account details. Use these accounts only with your own local copy.

## 🗂️ Project structure

```text
VaultDesk/
├── data/
│   └── users.json              # Supplied fictional account data
├── evidence/
│   └── RESULTS.md              # Regression test comparison
├── public/
│   ├── app.js                  # Browser-side application logic
│   ├── index.html              # Portal interface
│   └── style.css               # Portal styling
├── src/
│   ├── routes/                 # Authentication, account, admin and user routes
│   ├── config.js               # Application configuration
│   ├── merge.js                # Safe preference merging
│   ├── middleware.js           # Authentication and authorization
│   ├── security.js             # Token and security helpers
│   ├── store.js                # Account data access
│   └── views.js                # Public response shaping
├── tests/                      # Regression and compatibility tests
├── REPORT.md                   # Detailed 23-fix technical report
├── START_HERE.md               # Original challenge instructions
├── package.json
└── server.js                   # Express application entry point
```

## 📚 Documentation

| Document | What it contains |
|---|---|
| **[REPORT.md](./REPORT.md)** | Detailed explanation of all 23 fixes, root causes, implementation changes, and verification |
| **[evidence/RESULTS.md](./evidence/RESULTS.md)** | Starter-versus-final regression results |
| **[START_HERE.md](./START_HERE.md)** | Original challenge brief and local demo instructions |

## ⚠️ Known limitations

This project is a security challenge implementation and **is not presented as production-ready software**. The report records these remaining limitations:

- Password-reset codes are printed to the server console in the demo.
- Account updates, session versions, and rate-limit state are held in memory.
- A copied session token may remain usable until expiry or a password reset.
- CSV formula handling was verified through tests; the exported file was not separately opened in a spreadsheet application.

A production deployment would need persistent storage, a managed secret configuration, a production-grade recovery delivery process, and additional operational security review.

## 👥 Team CYBER NERAGALLU

**RE:WIND 2026 · Track 01 — VaultDesk**

| Participant | Team role |
|---|---|
| B. Srishanth | Project contributor |
| B. Srishanth | Project contributor |
| CH Haneesh | Representative |
| P. Vignesh | Project contributor |

---

<div align="center">

**Built for RE:WIND 2026 by CYBER NERAGALLU**

*Understand the weakness · Fix the root cause · Prove the fix with tests*

[⬆ Back to top](#-vaultdesk)

</div>
