(function () {
  const $ = id => document.getElementById(id);
  let me, data, selected, busy = false;

  const fmt = (d, o) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(L.toDate(d));
  const mine = d => data.bookings.find(b => b.date === d && b.email === me.email);
  const myRecord = () => data.autos.find(a => a.email === me.email) || { periods: [], places: [] };
  const myPeriods = () => myRecord().periods;
  const myPlace = d => L.placeOn(myRecord().places, d, data.config.lounges);
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat & Sun"];
  const booked = d => L.isBooked(d, data.config, mine(d), myPeriods());
  // With an empty admin list nobody is admin; set the first one in SharePoint.
  const isAdmin = () => data.config.admins.map(a => a.toLowerCase()).includes(me.email);

  async function reload() { data = await store.load(L.addDays(L.today(new Date()), -14)); }

  function renderHome() {
    const now = new Date(), cfg = data.config, t = L.today(now), next = L.nextOpen(cfg, now);
    if (!selected) selected = next || t;
    const open = L.isOpen(selected, cfg, now), on = booked(selected);
    const day = fmt(selected, { weekday: "short", day: "numeric", month: "short" });
    $("title").textContent = selected === L.addDays(t, 1) ? `Book Lunch for Tomorrow (${day})` : `Book Lunch for ${day}`;
    const h = L.holidayOn(selected, cfg);
    const until = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", hour: "2-digit", minute: "2-digit" }).format(L.deadline(selected, cfg));
    $("sub").textContent = h ? "Holiday: " + h.name :
      `Lounge: ${myPlace(selected)} · ${open ? "Open until " + until : "Booking closed"}`;
    const sw = $("toggle");
    sw.setAttribute("aria-checked", on); sw.textContent = on ? "Yes" : "No"; sw.disabled = !open || busy;
    sw.setAttribute("aria-label", "Book lunch");

    // Start two days back, keeping the selected date visible.
    let start = L.addDays(t, -2);
    if (selected > L.addDays(start, 6)) start = L.addDays(selected, -3);
    $("week").replaceChildren(...Array.from({ length: 7 }, (_, i) => {
      const d = L.addDays(start, i), b = document.createElement("button");
      const state = !L.isServed(d, cfg) ? "off" : booked(d) ? "yes" : !L.isWorking(d, cfg) ? "off" : d <= t || d === selected ? "no" : "";
      b.className = `day ${state} ${d === selected ? "sel" : ""}`;
      b.title = L.holidayOn(d, cfg)?.name || "";
      const n = document.createElement("b"), w = document.createElement("span");
      n.textContent = d.slice(8); w.textContent = fmt(d, { weekday: "short" });
      b.append(n, w);
      b.onclick = () => { selected = d; renderHome(); };
      return b;
    }));
    const slot = L.menuSlot(selected, cfg.menuStart);
    $("menuTitle").textContent = h ? "" : `Menu · Week-${slot.week + 1}`;
    $("dayMenu").replaceChildren(...(h ? [] : dishes(cfg.menu[slot.week][slot.day])));
    const p = myPeriods();
    $("auto").checked = p.some(x => !x.to); $("auto").disabled = busy;
    $("changePlace").disabled = busy;
  }

  const dishes = text => text.split(";").map(s => s.trim()).filter(Boolean).map(s => {
    const li = item(s); if (s.startsWith("(")) li.className = "muted"; return li;
  });

  function renderMenu() {
    const cfg = data.config, t = L.today(new Date()), now = L.menuSlot(t, cfg.menuStart);
    $("menuNow").textContent = `Today: ${fmt(t, { weekday: "long", day: "numeric", month: "short" })} · Week-${now.week + 1}`;
    const cell = (tag, text, cls = "") => { const c = document.createElement(tag); c.textContent = text; c.className = cls; return c; };
    const head = document.createElement("tr");
    head.append(cell("th", "Week"), ...DAYS.map(d => cell("th", d)));
    $("menuTable").replaceChildren(head, ...cfg.menu.map((week, w) => {
      const tr = document.createElement("tr");
      tr.append(cell("th", `Week-${w + 1}`), ...week.map((text, d) => {
        const td = cell("td", "", w === now.week && d === now.day ? "now" : ""), ul = document.createElement("ul");
        ul.append(...dishes(text)); td.append(ul); return td;
      }));
      return tr;
    }));
  }

  const menuToText = menu => menu.flatMap((w, i) => w.map((text, d) => `${i + 1} ${DAYS[d]}: ${text}`)).join("\n");
  function textToMenu(text) {
    const menu = [0, 1, 2, 3].map(() => Array(6).fill(""));
    text.split("\n").map(s => s.trim()).filter(Boolean).forEach(line => {
      const m = line.match(/^([1-4]) (Mon|Tue|Wed|Thu|Fri|Sat & Sun):(.*)$/);
      if (!m) throw new Error("Invalid menu line: " + line);
      menu[m[1] - 1][DAYS.indexOf(m[2])] = m[3].trim();
    });
    return menu;
  }

  const empId = email => data.config.employees.find(e => e.email === email)?.id;
  const withId = (email, name) => empId(email) ? `${empId(email)} · ${name}` : name;

  function parseEmployees(text) {
    const seen = new Set();
    return text.split("\n").map(s => s.trim()).filter(Boolean).map(line => {
      const m = line.match(/^([^,]+),\s*([^\s,]+@[^\s,]+)$/);
      if (!m) throw new Error("Invalid employee line: " + line);
      const id = m[1].trim(), email = m[2].toLowerCase();
      if (seen.has(id) || seen.has(email)) throw new Error("Duplicate employee line: " + line);
      seen.add(id).add(email);
      return { id, email };
    });
  }

  function report(date) {
    const cfg = data.config, people = new Map();
    data.autos.forEach(a => people.set(a.email, a));
    data.bookings.filter(b => b.date === date).forEach(b => people.set(b.email, { ...people.get(b.email), ...b }));
    return [...people.keys()].flatMap(email => {
      const b = data.bookings.find(x => x.date === date && x.email === email);
      const a = data.autos.find(x => x.email === email);
      if (!L.isBooked(date, cfg, b, a?.periods || [])) return [];
      const late = b && new Date(b.modified) > L.deadline(date, cfg);
      return [{ name: withId(email, b?.name || a.name) + (late ? " (late change)" : ""), place: L.placeOn(a?.places || [], date, cfg.lounges) }];
    }).sort((x, y) => x.place.localeCompare(y.place) || x.name.localeCompare(y.name));
  }

  const item = text => { const li = document.createElement("li"); li.textContent = text; return li; };

  const perPlace = rows => data.config.lounges.map(l => `${l}: ${rows.filter(r => r.place === l).length}`).join("  |  ");

  function openPlaces() {
    const cfg = data.config, current = myPlace(L.nextOpen(cfg, new Date()) || L.today(new Date()));
    const chosen = myRecord().places.length > 0;
    $("places").replaceChildren(...cfg.lounges.map(name => {
      const label = document.createElement("label"), radio = document.createElement("input"), text = document.createElement("span");
      const title = document.createElement("b"), city = document.createElement("small");
      radio.type = "radio"; radio.name = "place"; radio.checked = chosen && name === current;
      title.textContent = name; city.textContent = "Dhaka, Bangladesh";
      text.append(title, city); label.append(radio, text);
      radio.onclick = () => {
        $("placeDialog").close();
        act(async () => {
          await reload();
          const from = L.nextOpen(data.config, new Date());
          if (!from) throw new Error("No open working day found.");
          const places = L.setPlace(myRecord().places, name, from);
          await store.saveAuto({ periods: myPeriods(), places });
        }, "Location saved.");
      };
      return label;
    }));
    $("placeDialog").showModal();
  }
  $("changePlace").onclick = openPlaces;
  $("closePlace").onclick = () => $("placeDialog").close();

  function renderReport() {
    const rows = report($("reportDate").value);
    $("total").textContent = rows.length;
    $("byPlace").textContent = perPlace(rows);
    $("names").replaceChildren(...rows.map(r => item(`${r.name} · ${r.place}`)));
  }

  function renderAdmin() {
    const cfg = data.config;
    if (!$("reportDate").value) $("reportDate").value = L.nextOpen(cfg, new Date()) || L.today(new Date());
    renderReport();
    $("autoList").replaceChildren(...data.autos.filter(a => a.periods.some(p => !p.to)).map(a => {
      const li = item(`${withId(a.email, a.name)} (${a.email})`), btn = document.createElement("button");
      btn.textContent = "Remove";
      btn.onclick = () => act(() => store.removeAuto(a.id), "Member removed.");
      li.append(btn); return li;
    }));
    $("menuStart").value = cfg.menuStart; $("menuText").value = menuToText(cfg.menu);
    $("lounges").value = cfg.lounges.join("\n"); $("cutoff").value = cfg.cutoff; $("admins").value = cfg.admins.join(", ");
    $("employees").value = cfg.employees.map(e => `${e.id}, ${e.email}`).join("\n");
    $("holidays").value = cfg.holidays.map(h => `${h.from}${h.to !== h.from ? ".." + h.to : ""} ${h.name}`).join("\n");
  }

  async function act(fn, done = "") {
    if (busy) return;
    busy = true; $("msg").textContent = "Saving…"; renderHome();
    try { await fn(); await reload(); $("msg").textContent = done; if (!$("admin").hidden) renderAdmin(); }
    catch (e) { $("msg").textContent = "Could not save. " + e.message; }
    busy = false; renderHome();
  }

  // Re-check the deadline at the moment of saving.
  const stillOpen = d => { if (!L.isOpen(d, data.config, new Date())) throw new Error("The booking window has closed."); };

  $("toggle").onclick = () => { const d = selected, v = !booked(d); act(async () => { await reload(); stillOpen(d); await store.saveBooking(d, v); }, v ? "Lunch booked." : "Booking cancelled."); };
  $("auto").onchange = e => { const on = e.target.checked; act(async () => {
    await reload();
    const from = L.nextOpen(data.config, new Date());
    if (!from) throw new Error("No open working day found.");
    await store.saveAuto({ periods: L.setAuto(myPeriods(), on, from), places: myRecord().places });
  }, on ? "Auto-book is on." : "Auto-book is off."); };

  document.querySelectorAll("nav button").forEach(b => b.onclick = () => {
    if (!data) return;
    document.querySelectorAll("nav button").forEach(x => x.classList.toggle("active", x === b));
    ["home", "menu", "admin"].forEach(v => $(v).hidden = b.dataset.view !== v);
    if (b.dataset.view === "menu") renderMenu();
    $("msg").textContent = "";
    act(async () => {});
  });
  $("reportDate").onchange = renderReport;
  $("copy").onclick = async () => {
    const d = $("reportDate").value, rows = report(d);
    try { await navigator.clipboard.writeText(`Lunch ${d}: ${rows.length}\n${perPlace(rows)}\n${rows.map(r => `${r.name} - ${r.place}`).join("\n")}`); $("msg").textContent = "List copied."; }
    catch (e) { $("msg").textContent = "Copy failed. Select the list and copy it manually."; }
  };
  $("settings").onsubmit = e => {
    e.preventDefault();
    let config;
    try {
      config = { lounges: [...new Set($("lounges").value.split("\n").map(s => s.trim()).filter(Boolean))], cutoff: $("cutoff").value,
        admins: $("admins").value.split(",").map(s => s.trim().toLowerCase()).filter(Boolean),
        holidays: L.parseHolidays($("holidays").value),
        employees: parseEmployees($("employees").value), menuStart: $("menuStart").value, menu: textToMenu($("menuText").value) };
      if (L.toDate(config.menuStart).getUTCDay() !== 1) throw new Error("The Week-1 date must be a Monday.");
      if (!config.lounges.length) throw new Error("Add at least one location.");
      if (!config.admins.includes(me.email)) throw new Error("You cannot remove your own email from the admin list.");
    } catch (err) { $("msg").textContent = err.message; return; }
    act(() => store.saveConfig(config), "Settings saved.");
  };

  $("signIn").onclick = () => store.signIn();
  $("signOut").onclick = () => store.signOut();

  (async () => {
    try {
      me = await store.signedIn();
      if (!me) { $("msg").textContent = ""; $("signIn").hidden = false; return; }
      await reload();
      $("userName").textContent = withId(me.email, me.name);
      $("signOut").hidden = store.demo; $("demo").hidden = !store.demo;
      $("adminTab").hidden = !isAdmin();
      $("home").hidden = false; $("msg").textContent = "";
      renderHome();
      if (!myRecord().places.length) openPlaces();
    } catch (e) { $("msg").textContent = "Could not load. " + e.message; }
  })();
})();
