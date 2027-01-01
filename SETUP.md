# Lunch Buddy: Microsoft 365 setup

## 1. SharePoint site and lists
Create a SharePoint **Team site** named "Lunch" and add all staff as **Members**.
Create these three lists. List and column names must match **exactly** (no spaces). `Title` already exists.

| List | Column | Type |
|---|---|---|
| LunchBookings | LunchDate, Email, UserName, Booked | Single line of text |
| LunchAuto | Email, UserName | Single line of text |
| LunchAuto | Periods | Multiple lines of text (plain) |
| LunchSettings | Value | Multiple lines of text (plain) |

- LunchBookings: **index** the `LunchDate` and `Title` columns. Set **Enforce unique values** on `Title`.
- LunchAuto: set **Enforce unique values** on `Title`.
- LunchBookings and LunchAuto: List settings > Advanced settings > Item-level permissions:
  Read **all items**, create and edit **only their own**.

**Permissions (important).** Team site members get **Edit** by default, which bypasses "only their own".
On all three lists choose **Stop inheriting permissions**, then set:

| List | Members | Lunch admins |
|---|---|---|
| LunchBookings, LunchAuto | **Contribute** | **Edit** |
| LunchSettings | **Read** | **Edit** |

Add one item to LunchSettings: `Title` = `config`, `Value` = (use your own email):

    {"admins":["you@yourcompany.com"],"lounges":["Rahman's Regnum Center","Trade Intercontinental"],"cutoff":"17:00"}

## 2. IT admin: app registration (Microsoft Entra admin center)
1. App registrations > New registration. Name: Lunch Buddy. Accounts: **this organization only**.
2. Authentication > Add a platform > **Single-page application**. Redirect URI: the exact site address, including the trailing `/`.
3. API permissions > Microsoft Graph > **Delegated**: `User.Read`, `Sites.ReadWrite.All` > **Grant admin consent**.
4. Copy the Tenant ID and Client ID. No client secret is needed.

The permissions are delegated, so the app cannot exceed the signed-in user's own SharePoint access.
It does work across every site that user can access, so only trusted people should be able to change the site's code.

## 3. Hosting
Fill in the three values in `config.js`, then upload `index.html`, `config.js` and `msal-browser.min.js` to an HTTPS host:
GitHub Pages, **Azure Static Web Apps** (Free plan) or a company web server.
GitHub: repository > Add file > Upload files > Commit, then Settings > Pages > Deploy from a branch > main > / (root).
HTML uploaded to a SharePoint document library will not run.

## 4. Verify
Sign in as two different users, book lunch, and compare the Admin tab count with the SharePoint list.

## Daily use
**Employees:** sign in, choose a location, turn lunch Yes or No, and pick a choice when the menu offers one.

**Admins (Admin tab):**
- Lunch summary: pick a date, then Copy list, Download Excel or Save as PDF. The list is sorted by employee ID.
- Special menu: replaces the regular menu on one date. Leave Choices empty for no choice.
- Holidays, Employees and admins, Weekly menu, Locations, Settings.
- A new admin also needs **Edit** on the three SharePoint lists.

## Good to know
- The booking cut-off (default 17:00 on the previous working day) is checked in the browser. Direct edits in SharePoint are not blocked, but the admin list marks them "(late change)".
- Weekend is Saturday and Sunday. Lunch can still be booked on weekends.
- Only fixed-date 2027 holidays are preloaded. Check them against the company calendar.
- Set the "Week-1 starts on" Monday under Admin > Settings.
- Get IT and management approval before staff use this with their company accounts.
