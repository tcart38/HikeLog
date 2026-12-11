# Sign-in modes

HikeLog has three sign-in modes. An admin picks one in **Settings > Account > Sign-in**; it is stored in the database (`meta.auth_mode`). New and existing installs start on **password**, so nothing changes until an admin switches.

| Mode | Value | Behavior |
|---|---|---|
| Users with passwords | `password` | Username and password. Optional public sign-up (Settings > Account > Sign-up). |
| Several users, no passwords | `users` | `/login` is a "who's hiking?" picker (`POST /api/auth/switch {userId}`); the user menu says "Switch user". Password login and public sign-up are rejected. |
| No sign-in at all | `none` | No login page and no cookie needed; every page and API call acts as one admin account. Pick which in the same setting (it must be an admin; defaults to the first admin). API tokens still work and identify their own user. |

## Admins in every mode

- **Settings > Account > Accounts** (admin toggle per account) is available in every mode. The last admin can't be demoted.
- In `none` mode everyone acts as an admin, so anyone who reaches the app can open the admin settings. In `users` mode anyone can pick an admin account. That is the trade-off of these modes; use them on a trusted network, or put the app behind your own access control.
- Accounts created in a no-password mode have no password and can't sign in with one. Set a password under Settings > Account > Password (as that user) before switching back to `password`.

## Not getting locked out

- Switching to `password` is refused unless the admin making the change has a password.
- `AUTH_MODE=password|users|none` in the environment overrides the saved mode and disables the control in Settings (it shows why). If you are locked out, start the container with `AUTH_MODE=none`, set a password in Settings, then remove the variable and restart.
- Unsafe requests from a browser are still same-origin checked in every mode, so another website can't post to a no-sign-in HikeLog from your browser.

## API

- `GET /api/v1/settings/auth-mode` (admin): `{ mode, savedMode, locked, noAuthUserId }`.
- `PUT /api/v1/settings/auth-mode` (admin): `{ mode?, noAuthUserId? }`. 409 when `AUTH_MODE` is set or the change would lock you out.
- `POST /api/auth/switch` (public, `users` mode only): `{ userId }`, sets the session cookie.
