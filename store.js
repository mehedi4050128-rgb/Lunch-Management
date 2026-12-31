// Data: Microsoft 365 (SharePoint Lists). Demo mode if clientId is empty.
(function () {
  const C = window.LUNCH_CONFIG;
  // Fixed-date holidays only. Verify in the Admin tab and add moon-dependent ones.
  const DEFAULTS = {
    cutoff: "17:00", lounges: ["Rahman's Regnum Center", "Trade Intercontinental"], admins: [], employees: [],
    menu: window.MENU, menuStart: "2027-01-04",
    holidays: [["2027-02-21", "International Mother Language Day"], ["2027-03-26", "Independence Day"],
      ["2027-04-14", "Bengali New Year"], ["2027-05-01", "May Day"], ["2027-12-16", "Victory Day"],
      ["2027-12-25", "Christmas Day"]].map(([d, name]) => ({ from: d, to: d, name }))
  };

  function demoStore() {
    const KEY = "lunch-buddy-demo";
    const me = { email: "demo@example.com", name: "Demo User" };
    let db;
    try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    db = db || { config: { ...DEFAULTS, admins: [me.email] }, bookings: [], autos: [] };
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };
    const put = (list, row) => { const i = list.findIndex(x => x.id === row.id); i < 0 ? list.push(row) : list[i] = row; save(); };
    return {
      demo: true,
      async signedIn() { return me; }, signIn() {}, signOut() {},
      async load(from) { return structuredClone({ config: { ...DEFAULTS, ...db.config }, autos: db.autos.map(a => ({ periods: [], places: [], ...a })), bookings: db.bookings.filter(b => b.date >= from) }); },
      async saveBooking(date, booked) { put(db.bookings, { id: date + "|" + me.email, date, email: me.email, name: me.name, booked, modified: new Date().toISOString() }); },
      async saveAuto(record) { put(db.autos, { id: me.email, email: me.email, name: me.name, ...record }); },
      async removeAuto(id) { db.autos = db.autos.filter(a => a.id !== id); save(); },
      async saveConfig(config) { db.config = config; save(); }
    };
  }

  // The Periods column holds the auto-book periods and location choices as JSON.
  const record = text => ({ periods: [], places: [], ...JSON.parse(text || "{}") });

  function graphStore() {
    const scopes = ["User.Read", "Sites.ReadWrite.All"];
    const app = new msal.PublicClientApplication({
      auth: { clientId: C.clientId, authority: "https://login.microsoftonline.com/" + C.tenantId, redirectUri: location.origin + location.pathname },
      cache: { cacheLocation: "localStorage" }
    });
    let account, siteId, me;

    async function token() {
      try { return (await app.acquireTokenSilent({ scopes, account })).accessToken; }
      catch (e) {
        if (e instanceof msal.InteractionRequiredAuthError) await app.acquireTokenRedirect({ scopes, account });
        throw e;
      }
    }
    async function graph(path, method = "GET", body) {
      const res = await fetch(path.startsWith("https:") ? path : "https://graph.microsoft.com/v1.0" + path, {
        method, body: body && JSON.stringify(body),
        headers: { Authorization: "Bearer " + await token(), "Content-Type": "application/json",
          Prefer: "HonorNonIndexedQueriesWarningMayFailRandomly" }
      });
      if (!res.ok) {
        const info = await res.json().catch(() => ({}));
        const err = new Error(res.status === 403 ? "You do not have permission in SharePoint." : info.error?.message || "Microsoft error " + res.status);
        err.status = res.status; throw err;
      }
      return res.status === 204 ? null : res.json();
    }
    const listPath = list => `/sites/${siteId}/lists/${list}/items`;
    async function items(list, query = "") {
      let url = `${listPath(list)}?$expand=fields&$top=999${query}`, out = [];
      while (url) { const page = await graph(url); out = out.concat(page.value); url = page["@odata.nextLink"]; }
      return out;
    }
    // Ignore entries made in someone else's name: creator email must match.
    const own = i => (i.createdBy?.user?.email || "").toLowerCase() === (i.fields.Email || "").toLowerCase();
    async function upsert(list, title, fields) {
      const find = async () => (await items(list, `&$filter=fields/Title eq '${encodeURIComponent(title.replace(/'/g, "''"))}'`))[0];
      const found = await find();
      if (found) return graph(`${listPath(list)}/${found.id}/fields`, "PATCH", fields);
      return graph(listPath(list), "POST", { fields: { Title: title, ...fields } });
    }

    return {
      demo: false,
      async signedIn() {
        await app.initialize();
        const res = await app.handleRedirectPromise();
        account = res?.account || app.getAllAccounts()[0];
        if (!account) return null;
        const u = new URL(C.siteUrl);
        siteId = (await graph(`/sites/${u.hostname}:${u.pathname.replace(/\/$/, "")}`)).id;
        const p = await graph("/me?$select=displayName,mail,userPrincipalName");
        me = { email: (p.mail || p.userPrincipalName).toLowerCase(), name: p.displayName };
        return me;
      },
      signIn: () => app.loginRedirect({ scopes }),
      signOut: () => app.logoutRedirect({ account }),
      async load(from) {
        const [settings, autos, bookings] = await Promise.all([
          items("LunchSettings"), items("LunchAuto"), items("LunchBookings", `&$filter=fields/LunchDate ge '${from}'`)]);
        const row = settings.find(i => i.fields.Title === "config");
        return {
          config: { ...DEFAULTS, ...(row ? JSON.parse(row.fields.Value) : {}) },
          autos: autos.filter(own).map(i => ({ id: i.id, email: i.fields.Email.toLowerCase(), name: i.fields.UserName, ...record(i.fields.Periods) })),
          bookings: bookings.filter(own).map(i => ({ id: i.id, date: i.fields.LunchDate, email: i.fields.Email.toLowerCase(), name: i.fields.UserName, booked: i.fields.Booked === "yes", modified: i.lastModifiedDateTime }))
        };
      },
      saveBooking: (date, booked) => upsert("LunchBookings", date + "|" + me.email, { LunchDate: date, Email: me.email, UserName: me.name, Booked: booked ? "yes" : "no" }),
      saveAuto: value => upsert("LunchAuto", me.email, { Email: me.email, UserName: me.name, Periods: JSON.stringify(value) }),
      removeAuto: id => graph(`${listPath("LunchAuto")}/${id}`, "DELETE"),
      saveConfig: config => upsert("LunchSettings", "config", { Value: JSON.stringify(config) })
    };
  }

  window.store = C.clientId ? graphStore() : demoStore();
})();
