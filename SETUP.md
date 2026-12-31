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
Fill in `config.js`, then host the whole folder over HTTPS, for example on **Azure Static Web Apps** (Free plan)
or a company web server. HTML uploaded to a SharePoint document library will not run.

## 4. Verify
Sign in as two different users, book lunch, and compare the Admin tab count with the SharePoint list.

## Users, employee IDs and admins
- **Users:** every Member of the SharePoint site can sign in and book.
- **Employee IDs:** Admin tab > "Employees", one per line: `1023, rahim@yourcompany.com`.
- **Admins:** add the email under Admin tab > "Admin emails" **and** give that person **Edit** on the three lists.

## Good to know
- The booking cut-off is enforced in the browser. Direct edits in SharePoint are not blocked, but the admin list marks them "(late change)".
- When someone leaves the company, remove them under Admin > "Auto-book members".
- Only fixed-date 2027 holidays are preloaded. Check them against the company calendar.
- Weekend is Saturday and Sunday. Lunch can be booked manually; auto-book skips weekends.
- Menu: set the "Week-1 starts on" Monday in the Admin tab.
