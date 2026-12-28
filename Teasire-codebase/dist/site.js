// Strict mode, and not only for tidiness: without it, Safari before 17.4 loses
// a block's own variables inside the functions written in that block, and on
// those iPhones the tea wheel never spins.
"use strict";
let businessPhone = "";
// Set once the DuitNow QR is ready to show on the checkout page.
let qrReady = false;
// The payments worker's address, set once config/payments.json turns online payment on.
let onlineApi = "";
// True while online payment is only open to whoever is testing it (?testpay=1).
let onlineTesting = false;
const $ = (s) => document.querySelector(s);
const page = document.body.dataset.page;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
// `name` is the tea's own name and `blend` what's in it, shown under the name.
// `line` is said in the tea's own voice, on its page, on the Discovery card and
// in the message that shares it; a tea without one simply shows none.
// `price` is in RM for a pack of 10 individually packed teabags.
// `ingredients` also decide the tea page's brewing guide and caffeine line
// (brewGuides, below). A blend with no tea leaves says so with caffeine: false.
const teas = [
  {
    id: "green-tea-jasmine",
    name: "Daydreaming Jasmine",
    line: "Head in the clouds, cup in hand.",
    blend: "Green Tea · Jasmine",
    zh: "茉莉绿茶",
    series: "flower",
    price: 20,
    image: "01_Green_Tea_Jasmine",
    notes: "Light · Floral · Fresh",
    ingredients: ["Green tea", "Jasmine"],
    description:
      "Fresh green tea meets the soft, unmistakable fragrance of jasmine. A light floral cup for your everyday pause.",
  },
  {
    id: "oolong-osmanthus",
    name: "Flirty Osmanthus",
    line: "Golden, sweet and fully aware of it.",
    blend: "Oolong · Osmanthus",
    zh: "桂花乌龙",
    series: "flower",
    price: 20,
    image: "02_Oolong_Osmanthus",
    notes: "Golden · Floral · Mellow",
    ingredients: ["Oolong tea", "Osmanthus"],
    description:
      "A rounded oolong base with delicate golden osmanthus. Fragrant, mellow and easy to return to.",
  },
  {
    id: "oolong-rose",
    name: "Moody Oolong",
    line: "Deep, rosy and not ready to talk yet.",
    blend: "Oolong · Rose",
    zh: "玫瑰乌龙",
    series: "flower",
    price: 20,
    image: "03_Oolong_Rose",
    notes: "Rounded · Rosy · Aromatic",
    ingredients: ["Oolong tea", "Rose"],
    description:
      "The deeper character of oolong, softened by rose. An expressive floral blend for a slower moment.",
  },
  {
    id: "green-tea-rose",
    name: "Blushing Rose",
    line: "Goes pink at the first compliment.",
    blend: "Green Tea · Rose",
    zh: "玫瑰绿茶",
    series: "flower",
    price: 20,
    image: "04_Green_Tea_Rose",
    notes: "Fresh · Rosy · Delicate",
    ingredients: ["Green tea", "Rose"],
    description:
      "Fresh tea notes and gentle rose fragrance come together in a delicate everyday cup.",
  },
  {
    id: "osmanthus-rose",
    name: "Dreamy Osmanthus",
    line: "Just five more minutes.",
    blend: "Osmanthus · Rose",
    zh: "桂花玫瑰",
    series: "flower",
    price: 20,
    image: "09_Osmanthus_Rose",
    notes: "Rosy · Honeyed · Soft",
    ingredients: ["Osmanthus", "Rose"],
    caffeine: false,
    description:
      "Gentle rose with a touch of golden osmanthus. A softly sweet floral cup for letting your thoughts wander.",
  },
  {
    id: "rose-pandan",
    name: "Sweet Talk Pandan",
    line: "Says all the right things.",
    blend: "Rose · Pandan",
    zh: "玫瑰班兰",
    series: "flower",
    price: 20,
    image: "10_Rose_Pandan",
    notes: "Rosy · Sweet · Fragrant",
    ingredients: ["Rose", "Pandan"],
    caffeine: false,
    description:
      "Rose meets the warm, sweet fragrance of pandan. A gentle floral cup with a familiar Malaysian twist.",
  },
  {
    id: "chrysanthemum-orange",
    name: "Emotional Orange",
    line: "Sunny one minute, misty the next.",
    blend: "Chrysanthemum · Orange",
    zh: "菊花香橙",
    series: "fruit",
    price: 20,
    image: "05_Chrysanthemum_Orange",
    notes: "Bright · Floral · Citrus",
    ingredients: ["Chrysanthemum", "Orange"],
    caffeine: false,
    description:
      "Soft chrysanthemum and bright orange make a sunny, fragrant pairing.",
  },
  {
    id: "oolong-orange",
    name: "Chaotic Oolong",
    line: "No plan. Somehow it always works out.",
    blend: "Oolong · Orange",
    zh: "香橙乌龙",
    series: "fruit",
    price: 20,
    image: "06_Oolong_Orange",
    notes: "Rounded · Citrus · Smooth",
    ingredients: ["Oolong tea", "Orange"],
    description:
      "Rounded oolong with the lively character of orange. A little brightness for your daily ritual.",
  },
  {
    id: "green-tea-orange",
    name: "Cheeky Orange",
    line: "Winks first, explains later.",
    blend: "Green Tea · Orange",
    zh: "香橙绿茶",
    series: "fruit",
    price: 20,
    image: "07_Green_Tea_Orange",
    notes: "Crisp · Citrus · Fresh",
    ingredients: ["Green tea", "Orange"],
    description:
      "A fresh green tea base with a citrus finish. Bright, simple and full of everyday possibility.",
  },
  {
    id: "osmanthus-black-tea-red-dates",
    name: "Nostalgic Dates",
    line: "Loves to tell the old stories.",
    blend: "Osmanthus · Black Tea · Red Dates",
    zh: "桂花红枣红茶",
    series: "fruit",
    price: 20,
    image: "08_Osmanthus_Black_Tea_Red_Dates",
    notes: "Warm · Floral · Rich",
    ingredients: ["Osmanthus", "Black tea", "Red dates"],
    description:
      "Black tea, golden osmanthus and red dates create a warm, fragrant blend with a richer character.",
  },
];
// The tea whose own page this is; undefined on every other page.
const pageTea =
  page === "product"
    ? teas.find(
        (t) =>
          t.id ===
          (new URLSearchParams(location.search).get("id") ||
            document.body.dataset.product),
      )
    : undefined;
// How to brew a tea, by the tea leaf among its ingredients: `temp` is the water
// in °C and `time` the minutes to steep. These are the usual figures for each
// kind of tea. A blend of flowers and fruit (caffeine: false in the list above)
// follows "no tea leaves". A tea can carry its own, in full or in part, as in
// brew: { temp: 85 }.
const brewGuides = {
  "green tea": { temp: 80, time: "2–3" },
  "oolong tea": { temp: 90, time: "3" },
  "black tea": { temp: 95, time: "3–4" },
  "no tea leaves": { temp: 95, time: "4–5" },
};
// The tea leaf in a blend ("green tea"), if it is one of those above.
const teaLeaf = (t) =>
  t.ingredients
    .map((name) => name.trim().toLowerCase())
    .find((name) => Object.keys(brewGuides).includes(name));
// Whether a blend has tea leaves of any kind: an ingredient with the word
// "tea" in it, white tea too.
const hasTeaLeaves = (t) => t.ingredients.some((name) => /\btea\b/i.test(name));
// "Use one teabag per cup (about 200 ml). Steep in 80°C water for 2–3
// minutes." Empty for a tea whose leaf has no guide above, so a new kind of
// tea never gets the wrong one.
const brewText = (t) => {
  const leaf =
    teaLeaf(t) ||
    (t.caffeine === false && !hasTeaLeaves(t) ? "no tea leaves" : "");
  const { temp, time } = { ...brewGuides[leaf], ...t.brew };
  return temp && time
    ? `Use one teabag per cup (about 200\u00a0ml). Steep in ${temp}°C water for ${time} ${String(time) === "1" ? "minute" : "minutes"}.`
    : "";
};
// Any tea that has a guide above can be iced: twice as strong, so that the ice
// only brings it back to a normal cup.
const icedText =
  "steep two teabags the same way in half a cup (about 100\u00a0ml) of water, then pour over a glass full of ice.";
// Tea leaves have caffeine; flowers and fruit alone have none. Only a tea
// marked caffeine: false, with no tea leaves in its ingredients, is called
// caffeine-free, and a tea with neither tea leaves nor that mark says nothing
// about caffeine rather than guess.
const caffeineText = (t) =>
  t.caffeine || hasTeaLeaves(t)
    ? "Contains caffeine."
    : t.caffeine === false
      ? "Naturally caffeine-free."
      : "";
const productUrl = (id) => "tea-" + id + ".html";
// Price in RM for 10 teabags of a blend made in the Blend Studio.
const customBlendPrice = 20;
// Free delivery: orders of this amount (RM) and above, delivered to these locations.
const freeDeliveryFrom = 150;
const freeDeliveryLocations = ["Peninsular Malaysia"];
// Delivery fee in RM for each delivery location, unless delivery is free.
// Provisional, pending courier verification: RM8 Peninsular, RM15 East Malaysia.
const deliveryFees = {
  "Peninsular Malaysia": 8,
  Sabah: 15,
  Sarawak: 15,
  Labuan: 15,
};
// Delivery for an order: free on orders of RM150 and above within Peninsular
// Malaysia, otherwise the location's fee; null until a location is chosen.
const deliveryFor = (tea, location) =>
  !(location in deliveryFees)
    ? null
    : tea >= freeDeliveryFrom && freeDeliveryLocations.includes(location)
      ? 0
      : deliveryFees[location];
// Where a postcode is: 87 Labuan, 88 to 91 Sabah, 93 to 98 Sarawak, and every
// number before those Peninsular Malaysia. "" for one that isn't in use.
function postcodeZone(code) {
  const area = Math.floor(Number(code) / 1000);
  if (area >= 1 && area <= 86) return "Peninsular Malaysia";
  if (area === 87) return "Labuan";
  if (area >= 88 && area <= 91) return "Sabah";
  if (area >= 93 && area <= 98) return "Sarawak";
  return "";
}
// How long packing and the courier take: the Policies page states these, and
// the bag page repeats them beside the pay steps, so they are worded once here.
const packingText =
  "Signature teas are packed within 1–2 working days of payment. Custom blends are blended to order and packed within 3–5 working days.";
const courierText =
  "After dispatch, delivery takes 2–4 working days in Peninsular Malaysia and 4–7 working days to Sabah, Sarawak and Labuan.";
// Keeps a range such as "3–5 working days" on one line where the text is narrow.
const wholeRanges = (text) =>
  text.replace(
    /\d+–\d+( working days| minutes)?/g,
    '<span class="nowrap">$&</span>',
  );
// The eWallet's name as it is shown, its three words never parted at the end of
// a line.
const touchNGo = "Touch\u00a0’n\u00a0Go";
// "free delivery within Peninsular Malaysia on orders of RM150 and above"
const freeDeliveryText = `free delivery within ${freeDeliveryLocations.join(" and ")} on orders of RM${freeDeliveryFrom} and above`;
const sentence = (text) => text[0].toUpperCase() + text.slice(1);
// "RM1,250.00": two decimals, with commas between thousands.
const rm = (amount) =>
  "RM" + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
// In sentences, whole ringgit go without the cents: "RM20", "RM8".
const rmWhole = (amount) => rm(amount).replace(/\.00$/, "");
// "Sabah, Sarawak and Labuan"
const listed = (names) =>
  names.length > 1
    ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1]
    : names[0];
// The delivery fees in words, with locations that share a fee named together:
// "RM8.00 to Peninsular Malaysia and RM15.00 to Sabah, Sarawak and Labuan".
// Every page that states the fees uses this, so they change in one place.
const deliveryFeesText = listed(
  [...new Set(Object.values(deliveryFees))].map(
    (fee) =>
      `${rmWhole(fee)} to ${listed(Object.keys(deliveryFees).filter((zone) => deliveryFees[zone] === fee))}`,
  ),
);
// Price of a bag item: signature teas use their own price, custom blends the Blend Studio price.
const itemPrice = (item) =>
  ((teas.find((t) => t.name === item.name)?.price ?? customBlendPrice) *
    item.qty) /
  10;
const photo = (t) => "assets/clean/" + t.image + ".webp";
// Smaller copies of each photo: phones and small spots download far less,
// while large, sharp screens still get the full-size original.
const photoSet = (t) =>
  `assets/clean/${t.image}-480.webp 480w, assets/clean/${t.image}-800.webp 800w, ${photo(t)} 1086w`;
// How wide each kind of photo spot is on screen, so the browser picks the right copy.
const photoSizes = {
  card: "(max-width: 750px) 40vw, (max-width: 1100px) 26vw, 310px",
  // A row of exactly four teas (the fruit teas) is narrower on wider screens.
  four: "(max-width: 750px) 40vw, (max-width: 959px) 26vw, (max-width: 1100px) 20vw, 215px",
  large: "(max-width: 750px) 92vw, (max-width: 1100px) 45vw, 500px",
  thumb: "66px",
};
// "Osmanthus · Black Tea · Red Dates": what's in a tea, on screen. Each
// ingredient keeps its words together, and each dot stays on the line of the
// ingredient before it.
const blendLine = (blend) =>
  blend
    .split(" · ")
    .map((x) => x.replace(/ /g, "\u00a0"))
    .join("\u00a0· ");
// "Daydreaming Jasmine (Green Tea, Jasmine)": the tea's name with what's in it.
const teaAlt = (t) => `${t.name} (${t.blend.replace(/ · /g, ", ")})`;
const photoAttrs = (t, spot) =>
  `src="${photo(t)}" srcset="${photoSet(t)}" sizes="${photoSizes[spot]}"`;
// The teas' earlier names, which bags saved before they were renamed still hold.
const formerNames = {
  "Green Tea Jasmine": "green-tea-jasmine",
  "Oolong Osmanthus": "oolong-osmanthus",
  "Oolong Rose": "oolong-rose",
  "Green Tea Rose": "green-tea-rose",
  "Chrysanthemum Orange": "chrysanthemum-orange",
  "Oolong Orange": "oolong-orange",
  "Green Tea Orange": "green-tea-orange",
  "Osmanthus Black Tea Red Dates": "osmanthus-black-tea-red-dates",
};
// The bag saved in this browser (packs of 10 or more), with any tea under an
// earlier name given its current one; null if it can't be read. A tea that is
// no longer sold is left out (`teaGone` then has the bag page say so): it has
// no price any more.
let teaGone = false;
const bagItems = (saved) =>
  saved
    .filter(
      (i) =>
        i &&
        typeof i.name === "string" &&
        Number.isInteger(i.qty) &&
        i.qty >= 10,
    )
    .map((i) => {
      const t = !i.recipe && teas.find((t) => t.id === formerNames[i.name]);
      return t ? { ...i, name: t.name } : i;
    });
const stillSold = (i) => i.recipe || teas.some((t) => t.name === i.name);
function readBag() {
  try {
    const saved = JSON.parse(localStorage.getItem("teasire-bag") || "[]");
    if (Array.isArray(saved))
      return bagItems(saved).filter((i) => {
        if (stillSold(i)) return true;
        teaGone = true;
        // For the bag page, if the bag is saved without it before then.
        try {
          sessionStorage.setItem("teasire-gone", "1");
        } catch {}
        return false;
      });
  } catch {}
  return null;
}
let bag = readBag() || [];
// Saves the bag for the other pages; false when the browser won't keep it
// (a browser set to block all site data).
let bagUnsaved = false;
function saveBag() {
  let kept = true;
  try {
    localStorage.setItem("teasire-bag", JSON.stringify(bag));
  } catch {
    kept = false;
  }
  // While the browser refuses to keep the bag, this page's copy is the only
  // one: don't swap it for the older saved copy (see refreshBag).
  bagUnsaved = !kept;
  updateBag();
  // Once none of a sent order's teas are left in the bag, the same teas put in
  // later are a new order (see showSent).
  const last = lastOrder();
  if (last && !last.done && !leftInBag(last.items))
    keepOrder({ ...last, done: true });
  return kept;
}
// The last order taken to WhatsApp from this browser: its number, the day and
// its teas, with nothing about the customer. WhatsApp orders are sent and paid
// outside this site, so the site can't tell when to empty the bag: with this
// the bag page offers to (showSent), and an empty bag offers the same order
// again (lastOrderCard). `done` is set once its teas have left the bag, or were
// put back on purpose. Null when there is none, or none of its teas is sold any
// more.
function lastOrder() {
  try {
    const kept = JSON.parse(localStorage.getItem("teasire-last-order")),
      items = bagItems(kept.items).filter(stillSold);
    if (typeof kept.ref !== "string" || !Number.isFinite(kept.at)) return null;
    return items.length ? { ...kept, items } : null;
  } catch {
    return null;
  }
}
function keepOrder(order) {
  try {
    localStorage.setItem("teasire-last-order", JSON.stringify(order));
  } catch {}
}
// How much of an order is still in the bag: "all" (every tea, in at least its
// amount), "part", or "" for none of its teas.
function leftInBag(items) {
  const left = items.map(
    (o) => (bag.find((i) => i.name === o.name)?.qty || 0) / o.qty,
  );
  return left.every((n) => n >= 1) ? "all" : left.some(Boolean) ? "part" : "";
}
// The most teabags of one tea or blend the bag takes; larger orders are
// arranged on WhatsApp.
const maxQty = 500;
const tooMany = `For more than ${maxQty} teabags of one tea, please message us on WhatsApp.`;
const bagNotKept =
  "Your browser isn’t letting this site keep your bag between pages. Please allow this site to save data, or message us on WhatsApp.";
// Each bag link shows how many packs of 10 are in the bag, in a badge that
// hides when the bag is empty and pops when a tea goes in.
let shownPacks = null;
function updateBag() {
  const packs = Math.round(bag.reduce((n, i) => n + i.qty, 0) / 10);
  document.querySelectorAll(".bag-link").forEach((link) => {
    const badge = link.querySelector(".bag-count");
    link.setAttribute(
      "aria-label",
      packs
        ? `Your bag, ${packs} ${packs === 1 ? "pack" : "packs"} of 10 teabags`
        : "Your bag, empty",
    );
    badge.textContent = packs;
    badge.hidden = !packs;
    if (shownPacks !== null && packs > shownPacks && !reduced.matches)
      badge.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.45)" },
          { transform: "scale(1)" },
        ],
        { duration: 420, easing: "cubic-bezier(0.3, 1.5, 0.5, 1)" },
      );
  });
  // The floating bag button shows while there is something in the bag
  // (enhancements.css; transitions.js sets the same class before the first
  // frame, so the button doesn't blink as pages change).
  document.documentElement.classList.toggle("has-bag", packs > 0);
  shownPacks = packs;
}
// The button or link last pressed (noted further down, where the page's
// buttons are set up). A message with a link in it must not land on top of
// it: the next tap there would follow the link instead.
let lastPressed = null;
// A short message at the foot of the screen. `link` ([words, address]) follows
// it as a link, and the message then stays long enough to use it; it moves to
// the top of the screen when its usual place would cover what was pressed.
let toastTimer;
function toast(message, link) {
  const box = $("#toast");
  box.classList.remove("at-top");
  box.textContent = message;
  if (link) {
    const a = document.createElement("a");
    a.textContent = link[0];
    a.href = link[1];
    box.append(" · ", a);
    if (lastPressed?.isConnected) {
      const spot = box.getBoundingClientRect(),
        // While hidden the message waits 30px below where it will rest.
        rise = box.classList.contains("show") ? 0 : 30,
        // The button pressed and a button right beside it (the Blend Studio's
        // Save, under its Add) both stay clear of the message.
        near = [
          lastPressed.previousElementSibling,
          lastPressed,
          lastPressed.nextElementSibling,
        ].filter((el) => el?.matches("button, .button"));
      if (
        near.some((el) => {
          const pressed = el.getBoundingClientRect();
          return (
            pressed.bottom > spot.top - rise - 12 &&
            pressed.top < spot.bottom + 12 &&
            pressed.right > spot.left &&
            pressed.left < spot.right
          );
        })
      )
        box.classList.add("at-top");
    }
  }
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    () => {
      box.classList.remove("show");
      // Emptied once it has faded, so its link can't be reached unseen.
      toastTimer = setTimeout(() => (box.textContent = ""), 600);
    },
    link ? 5000 : 2500,
  );
}
// `note` is the message shown once it's in the bag, followed by a link to the
// bag; none when the page says so itself.
function addItem(name, qty = 10, extra = {}, note = "Added") {
  refreshBag();
  const first = !bag.length;
  const item = bag.find((i) => i.name === name);
  // Past the most the bag takes, nothing is added (null).
  if (item && item.qty + qty > maxQty) {
    toast(tooMany);
    return null;
  }
  if (item) item.qty += qty;
  else bag.push({ name, qty, ...extra });
  const kept = saveBag();
  // The first tea in the bag: the round bag button rises into place above the
  // WhatsApp button rather than appearing all at once. Only for a tea added on
  // this page: a page shown again by Back keeps its button still, and while the
  // round buttons are away below the screen it stays there with them.
  if (
    first &&
    !reduced.matches &&
    !document.documentElement.classList.contains("floats-away")
  )
    document.querySelector(".bag-float")?.animate(
      [
        { opacity: 0, transform: "translateY(14px) scale(0.85)" },
        { opacity: 1, transform: "none" },
      ],
      {
        duration: 480,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
    );
  if (!kept) toast(bagNotKept);
  else if (note) toast(note, ["Go to your bag", "checkout.html"]);
  return kept;
}
// Take a pack back out of the bag (Undo on the Discover wheel).
function takeOut(name, qty = 10) {
  refreshBag();
  const item = bag.find((i) => i.name === name);
  if (!item) return;
  item.qty -= qty;
  if (item.qty < 10) bag.splice(bag.indexOf(item), 1);
  saveBag();
}
// Aroma Bags (aroma.html) and Subscriptions (subscriptions.html) are left out
// of the menus, the sitemap and search results until they are ready; Gifts
// (gifts.html) is too, and was never in the menu. To bring one back, add it
// here, e.g. ["subscriptions.html", "Subscription"] after Discovery, and see
// "Hidden pages" in the README.
const navItems = [
  ["blend-studio.html", "Blend Studio"],
  ["about.html", "Our Story"],
  ["discover.html", "Discovery"],
];
function brand() {
  return `<a class="logo" href="index.html" aria-label="Teasire home"><img src="assets/teasire-magpie-264.png" alt="" width="103" height="63"><span>Teasire</span></a>`;
}
// The line under the header's menu item for the page you're on. It's an element
// of its own so it can glide to the next page's item (transitions.js).
const navMarker = '<span class="nav-marker" aria-hidden="true"></span>';
function signatureMenu(
  name = "Signature Blend",
  footer = false,
  current = false,
) {
  return `<details class="signature-menu ${footer ? "footer-signature" : ""}${current ? "is-current" : ""}"><summary>${name}${current ? navMarker : ""}</summary><div class="signature-dropdown glass"><a href="flower-tea.html">Flower Tea <span>↗</span></a><a href="fruit-tea.html">Fruit Tea <span>↗</span></a></div></details>`;
}
// The link to the bag: a line-drawn tote with the number of packs in a badge
// (updateBag fills it in). One sits in the header; a floating one stays on
// screen above the WhatsApp button while <html> has the class "has-bag".
// The two round buttons sit together in a labelled group after the footer, so
// screen readers list them among the page's regions.
// On phones both wait below the screen at the top of these pages, where they
// would rest on a price, a tea's name or the blend's photos; on tablets they do
// on every page. At the top of any page the round bag button waits, as the
// header's bag is right there. The saved pages carry the classes for this on
// <html> ("floats-away", "is-at-top"; transitions.js adds the first on
// tablets), so neither button flashes up first; the script then keeps them up
// to date.
const roundButtonsWait = [
  "flower",
  "fruit",
  "builder",
  "pricing",
  "discover",
  "checkout",
  "policies",
].includes(page);
const bagLink = (floating) =>
  `<a class="bag-link${floating ? " bag-float" : ""}" href="checkout.html" aria-label="Your bag"><svg class="bag-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.2 8.5h13.6l-.9 11.4a1.3 1.3 0 0 1-1.3 1.2H7.4a1.3 1.3 0 0 1-1.3-1.2L5.2 8.5Z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></svg><span class="bag-count" aria-hidden="true" hidden>0</span></a>`;
function header() {
  // The series pages and each tea's own page sit under Signature Blend.
  const inSignature = ["flower", "fruit", "product"].includes(page);
  return `<div class="progress" aria-hidden="true"></div><header class="site-header glass">${brand()}<nav class="site-nav" aria-label="Main navigation">${signatureMenu("Signature Blend", false, inSignature)}${navItems.map(([url, label]) => (location.pathname.endsWith(url) ? `<a href="${url}" aria-current="page">${label}${navMarker}</a>` : `<a href="${url}">${label}</a>`)).join("")}</nav><div class="header-tools">${bagLink()}<button class="plain menu-btn" id="menu" aria-label="Open menu" aria-expanded="false" aria-controls="mobile-menu"><svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9h16M4 15h16"/></svg></button></div></header><nav class="mobile-menu" id="mobile-menu" aria-label="Expanded navigation" inert><div class="mobile-menu-top"><span class="mobile-menu-label">Explore Teasire</span><button class="plain" id="menu-close" type="button" aria-label="Close navigation">Close ✕</button></div>${signatureMenu()}${navItems.map(([url, label]) => `<a href="${url}">${label}</a>`).join("")}</nav>`;
}
// Business details from config/business.json. scripts/prepare-site.mjs passes
// them in as `siteConfig` when it saves the pages, so they're in each page's HTML;
// in the browser the same file is fetched again and the details refreshed.
// Empty values stay hidden.
function businessInfo(config) {
  const details = config?.business || {},
    get = (key) =>
      typeof details[key] === "string" ? details[key].trim() : "",
    phone = String(config?.whatsappNumber || "").replace(/[+\s()-]/g, ""),
    email = get("email");
  return {
    name: get("registeredName"),
    registration: get("registrationNumber"),
    address: get("address"),
    email: /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email) ? email : "",
    phone: /^[1-9][0-9]{7,14}$/.test(phone) ? phone : "",
  };
}
// config/business.json as the build was given it (in the browser, nothing).
const pageConfig = typeof siteConfig === "object" ? siteConfig : null;
const pageBusiness = businessInfo(pageConfig);
// A holiday closing ("closed" in config/business.json): "We’re closed 5–10
// February for Chinese New Year. Orders made then are packed from 11 February."
// "" when no dates are set. The bag page, each tea's page and Delivery in
// Policies hold it unseen (.closed-note); transitions.js shows it from two weeks
// before the first closed day to the end of the last.
const closedText = (() => {
  const { from, to, reason = "" } = pageConfig?.closed || {};
  if (!from || !to) return "";
  const day = (date) =>
      new Date(date)
        .toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          timeZone: "UTC",
        })
        .replace(" ", "\u00a0"),
    [first, last] = [day(from), day(to)],
    [number, month] = first.split("\u00a0"),
    days =
      from === to
        ? "on " + first
        : last.endsWith(month)
          ? `${number}–${last}`
          : `from ${first} to ${last}`;
  return `We’re closed ${days}${reason.trim() && " for " + esc(reason.trim())}. Orders made then are packed from ${day(Date.parse(to) + 864e5)}.`;
})();
const closedNote = (look) =>
  closedText && `<p class="${look} closed-note">${closedText}</p>`;
// The footer's links to the shop's social pages: full https:// addresses only.
function socialLinks(config) {
  const details = config?.business || {};
  return [
    ["Instagram", details.instagram],
    ["Facebook", details.facebook],
    ["TikTok", details.tiktok],
  ]
    .filter(([, url]) => {
      try {
        return new URL(url).protocol === "https:";
      } catch {
        return false;
      }
    })
    .map(
      ([label, url]) =>
        `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`,
    )
    .join("");
}
// A link that opens WhatsApp to the shop with a message ready to send.
const waLink = (phone, text) =>
  "https://wa.me/" +
  phone +
  "?text=" +
  // Without half an emoji (left where a long name was cut short), which no
  // link can carry.
  encodeURIComponent(text.replace(/\p{Cs}/gu, ""));
// The site's own address, for links people share: the build passes it in, and in
// the browser it is the folder this page is in.
const siteAddress =
  typeof siteOrigin === "string"
    ? siteOrigin + "/"
    : new URL(".", location.href).href;
// A link that opens WhatsApp with a message and an address, for the visitor to
// choose who to send it to. Nothing goes to Teasire.
const shareLink = (text, address) =>
  waLink("", text + "\n" + siteAddress + address);
// The message for the last pay step, naming the order once one is prepared.
const receiptText = (order) =>
  "Hello Teasire! Here is my payment receipt for " +
  (order ? "order " + order : "my order") +
  ".";
// What the WhatsApp panel and the bag page's Touch ’n Go card show, worked out
// from config/business.json: the shop's WhatsApp number, and the DuitNow QR
// and payment link once Touch ’n Go is switched on there with a recipient's
// name. The saved pages are written from this, so they show it from the first
// moment, and the browser refreshes them with it (showPay, further down): the
// checks are made in one place.
function payInfo(config) {
  const tng = config?.touchNGo || {},
    name = String(tng.merchantName || "").trim(),
    on = Boolean(tng.enabled && name),
    phone = businessInfo(config).phone,
    qr =
      on &&
      typeof tng.qrImage === "string" &&
      /^assets\/[a-zA-Z0-9_./-]+$/.test(tng.qrImage) &&
      !tng.qrImage.includes("..")
        ? tng.qrImage
        : "";
  let link = "";
  if (on && typeof tng.paymentLink === "string")
    try {
      const url = new URL(tng.paymentLink);
      if (
        url.protocol === "https:" &&
        ["payment.tngdigital.com.my", "pay.tngdigital.com.my"].includes(
          url.hostname,
        )
      )
        link = url.href;
    } catch {}
  const ready = Boolean(qr || link);
  return {
    phone,
    chatLine: phone
      ? "Ask us about your tea blend, gifting ideas or order."
      : "WhatsApp enquiries are coming soon. Our contact details are being updated.",
    // From a tea's own page, the chat opens naming that tea.
    chatLink: phone
      ? waLink(
          phone,
          `Hello Teasire! I would like to ask about ${pageTea ? `${pageTea.name} (${pageTea.blend})` : "your teas"}.`,
        )
      : "",
    receiptLink: phone ? waLink(phone, receiptText("")) : "",
    ready,
    status: ready ? "READY" : "NOT ACTIVE YET",
    // The steps around the QR say what to do, so the "being set up" note shows
    // only until the QR is ready.
    note: ready
      ? ""
      : touchNGo +
        " eWallet payment is being set up. Please prepare your order first; the final amount and payment details must be confirmed before paying.",
    recipient: ready ? "Payment recipient: " + name : "",
    qrAlt: "DuitNow payment QR" + (ready ? " for " + name : ""),
    qr,
    link,
  };
}
const pagePay = payInfo(pageConfig);
const phoneText = (phone) =>
  phone
    .replace(/^60(1\d)(\d{3,4})(\d{4})$/, "+60 $1-$2 $3")
    .replace(/^(\d+)$/, "+$1");
// "Teasire is operated by SOLEIL CIRCLE SOLUTION (SSM: JR0166558-A)"
function operatorLine(info) {
  if (!info.name) return "";
  return `Teasire is operated by <strong>${esc(info.name)}</strong>${info.registration ? ` (SSM: ${esc(info.registration)})` : ""}`;
}
// The footer's business lines: who runs Teasire, then the WhatsApp number.
function footerBusiness(info) {
  return [
    operatorLine(info),
    info.phone && "WhatsApp " + esc(phoneText(info.phone)),
  ]
    .filter(Boolean)
    .map((line) => `<span>${line}</span>`)
    .join("");
}
// The Contact section of the Policies page.
function contactDetails(info) {
  const ways = [
    info.phone &&
      `WhatsApp at <a class="link" href="https://wa.me/${info.phone}" target="_blank" rel="noopener noreferrer">${esc(phoneText(info.phone))}</a>`,
    info.email &&
      `email <a class="link" href="mailto:${esc(info.email)}">${esc(info.email)}</a>`,
  ].filter(Boolean);
  return `<p id="policy-contact">${ways.length ? "Message us on " + ways.join(" or ") + "." : "Message us on WhatsApp using the button at the bottom of any page."}</p>${info.address ? `<p id="policy-address">Address: ${esc(info.address)}</p>` : ""}${info.name ? `<p class="fine" id="policy-business">${operatorLine(info)}.</p>` : ""}`;
}
function footer() {
  return `<footer class="site-footer"${pageConfig ? " data-business" : ""}><div class="footer-top"><div>${brand()}<p class="footer-mood">A small pause.<br>A cup that feels like you.</p></div><nav class="footer-links" aria-label="Footer navigation">${signatureMenu("Signature Blend", true)}${navItems.map(([url, label]) => `<a href="${url}">${label}</a>`).join("")}</nav></div><div class="footer-legal"><p class="footer-business" id="business-details">${footerBusiness(pageBusiness)}</p><nav class="footer-policies" aria-label="Shop policies"><a href="policies.html#delivery">Delivery</a><a href="policies.html#returns">Returns</a><a href="policies.html#terms">Terms</a><a href="policies.html#privacy">Privacy</a><span id="social-links">${socialLinks(pageConfig)}</span></nav></div><div class="footer-bottom"><span>Thoughtfully blended. Personally yours.</span><span>© <span id="year">2026</span> Teasire · Malaysia</span></div></footer><aside aria-label="Shortcuts">${bagLink(true)}<button class="whatsapp-float" id="whatsapp-toggle" aria-label="WhatsApp enquiries" aria-expanded="false" aria-controls="whatsapp-panel"><svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 .8A15.1 15.1 0 0 0 2.9 23.5L.8 31.2l7.9-2.1A15.1 15.1 0 1 0 16 .8Zm0 27.6a12.4 12.4 0 0 1-6.3-1.7l-.5-.3-4.7 1.2 1.3-4.6-.3-.5a12.5 12.5 0 1 1 10.5 5.9Zm6.9-9.3c-.4-.2-2.2-1.1-2.5-1.2-.3-.1-.6-.2-.8.2-.2.4-.9 1.2-1.1 1.4-.2.2-.4.3-.8.1-.4-.2-1.6-.6-3-1.8-1.1-1-1.8-2.2-2-2.6-.2-.4 0-.6.2-.8l.6-.7c.2-.2.2-.4.4-.6.1-.2.1-.5 0-.7-.1-.2-.8-2-1.1-2.8-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.2 1.4 3.4c.2.2 2.4 3.7 5.8 5.2.8.4 1.4.6 1.9.7.8.3 1.6.2 2.2.1.7-.1 2.2-.9 2.5-1.8.3-.9.3-1.6.2-1.8-.1-.2-.3-.3-.7-.5Z"/></svg><span>WhatsApp</span></button></aside><section class="whatsapp-panel glass hidden" id="whatsapp-panel" aria-labelledby="whatsapp-title"><button class="plain whatsapp-close" id="whatsapp-close" aria-label="Close WhatsApp enquiries">✕</button><h3 id="whatsapp-title" aria-level="2">Let’s talk tea.</h3><p id="whatsapp-message">${pagePay.chatLine}</p><a id="whatsapp-link" class="button full${pagePay.phone ? "" : " hidden"}"${pagePay.phone ? ` href="${esc(pagePay.chatLink)}" data-phone="${pagePay.phone}"` : ""} target="_blank" rel="noopener noreferrer">Open WhatsApp <span>↗</span></a><a class="link" href="checkout.html">Prepare your order ↗</a></section><div class="toast" id="toast" role="status"></div>`;
}
// A tea's card. On a series page the cards come straight after the page's
// title, so there their names count as second-level headings (`level`), and
// the first two photos load at once (`eager`): one of them is the largest
// thing on a phone's first screen. Elsewhere the photos load as they come near.
function card(t, { level, eager, four } = {}) {
  return `<article class="product reveal"><a class="product-image" href="${productUrl(t.id)}"><img ${photoAttrs(t, four ? "four" : "card")} alt="${teaAlt(t)} with its botanical ingredients" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" width="1086" height="1448"></a><h3${level ? ` aria-level="${level}"` : ""}><a href="${productUrl(t.id)}">${t.name}</a></h3><p class="tea-blend">${blendLine(t.blend)}</p><p class="tea-notes">${t.notes}</p><div class="product-foot"><span class="card-price"><strong>${rm(t.price)}</strong><small>10 teabags</small></span><button class="add-button" data-add="${t.id}" aria-label="Add 10 ${t.name} teabags"><span aria-hidden="true">+</span> Add 10</button></div></article>`;
}
// Tea cards in rows. The class with their number ("of-4") is how the stylesheet
// keeps every row even, however many there are. The first `eager` load at once.
const cardGrid = (list, { level, eager = 0 } = {}) =>
  `<div class="grid of-${list.length}">${list
    .map((t, i) =>
      card(t, { level, eager: i < eager, four: list.length === 4 }),
    )
    .join("")}</div>`;
function intro(kicker, title, copy) {
  return `<div class="page-intro"><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${copy}</p></div>`;
}
function cta() {
  return `<section class="cta"><span class="eyebrow">YOUR NOTES. YOUR MOOD. YOUR TEA.</span><h2>Make a little room<br>for your own ritual.</h2><a class="button" href="blend-studio.html">Create your blend <span>↗</span></a></section>`;
}
function home() {
  const series = (key, title) =>
    `<div class="shop-series"><div class="shop-series-head"><h3>${title}</h3><a class="link" href="${key}-tea.html">See the series ↗</a></div>${cardGrid(teas.filter((t) => t.series === key))}</div>`;
  const prices = [...new Set(teas.map((t) => t.price))];
  // What is sold and how, in plain words, on the first screen:
  // "10 teabags for RM20. Order on WhatsApp, delivered across Malaysia."
  const offer = `10 teabags ${prices.length === 1 ? "for" : "from"} ${rmWhole(Math.min(...prices))}. Order on WhatsApp, delivered across Malaysia.`;
  // How many teas there are, in words, so "Ten blends" stays right as teas are added.
  const count =
    [
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
    ][teas.length - 1] ?? teas.length;
  return `<section class="film-hero" aria-labelledby="hero-title"><div class="film-hero-ambient" aria-hidden="true"></div><div class="film-hero-inner"><div class="film-hero-copy"><span class="eyebrow">MALAYSIA · SMALL BATCHES</span><h1 id="hero-title">A little tea.<br>A little stillness.</h1><p>The gentle pour. The warmth of the light. The first unhurried sip.</p><div class="film-hero-actions"><a class="button" href="#blends">Explore our teas <span>↗</span></a><a class="button secondary" href="blend-studio.html">Create your own tea <span>↗</span></a></div><p class="film-hero-note">${offer}</p></div><figure class="film-hero-media"><video id="tea-film" muted playsinline preload="none" tabindex="0" aria-label="Tea pouring gently over ice in a glass, in warm natural light. Select to play or pause."><source src="assets/teasire-pouring-film.mp4" type="video/mp4"></video></figure></div></section><div class="marquee"><div class="marquee-track">${Array(2).fill("<span>YOUR NOTES. YOUR MOOD.</span><span>SMALL BATCH, HAND PACKED</span><span>A LITTLE RITUAL, ENTIRELY YOURS</span>").join("")}</div></div><section class="section home-shop" id="blends" aria-labelledby="blends-title"><div class="page-top"><div><span class="eyebrow">SIGNATURE BLENDS</span><h2 id="blends-title">Find your next<br>favourite cup.</h2></div><p>${prices.length === 1 ? `${count} blends, each ${rmWhole(prices[0])} for 10 individually packed teabags.` : `${count} blends in individually packed teabags.`}</p></div>${series("flower", "Flower Tea")}${series("fruit", "Fruit Tea")}<aside class="quiz-nudge" aria-labelledby="quiz-nudge-title"><div><span class="eyebrow">NOT SURE WHERE TO START?</span><h3 id="quiz-nudge-title">Let the tea wheel choose.</h3><p>Pick a mood and spin. The tea it lands on goes into your bag.</p></div><a class="button" href="discover.html">Spin the wheel <span>↗</span></a></aside></section><section class="section quiet-story"><div class="split"><figure class="story-film"><img src="assets/teasire-osmanthus-still.webp" srcset="assets/teasire-osmanthus-still-480.webp 480w, assets/teasire-osmanthus-still.webp 834w" sizes="${photoSizes.large}" alt="" loading="lazy" decoding="async" width="834" height="1112"><video id="story-film" muted loop playsinline preload="none" tabindex="0" aria-label="A glass cup of osmanthus tea on a stone ledge, with blossoms drifting down from the branch above into the cup. Select to play or pause."><source src="assets/teasire-osmanthus-film.mp4" type="video/mp4"></video></figure><div><span class="eyebrow">SLOW DOWN. STEEP SOMETHING GOOD.</span><h2>Nothing to rush.<br>Just a little ritual.</h2><p>A favourite cup, the fragrance of flowers, the warmth between your hands. Teasire is a small invitation to make room for yourself.</p><a class="link" href="about.html">Our Story ↗</a></div></div></section>${cta()}`;
}
function collection(series) {
  const flower = series === "flower";
  return `<div class="page">${intro(flower ? "THE FLOWER TEA SERIES" : "THE FRUIT TEA SERIES", flower ? "A softer kind<br>of everyday." : "A little sunshine<br>in your cup.", flower ? "Delicate florals, familiar tea leaves and small moments to yourself. Explore our flower tea collection." : "Bright citrus, warming tea notes and a fresh perspective on your daily ritual.")}<nav class="series-tabs" aria-label="Tea collections"><a href="flower-tea.html" class="${flower ? "active" : ""}" ${flower ? 'aria-current="page"' : ""}>Flower Tea <small>01</small></a><a href="fruit-tea.html" class="${flower ? "" : "active"}" ${flower ? "" : 'aria-current="page"'}>Fruit Tea <small>02</small></a></nav>${cardGrid(
    teas.filter((t) => t.series === series),
    { level: 2, eager: 2 },
  )}<p class="fine" style="margin-top:30px">Prices are for 10 individually packed teabags. Ingredient availability is checked before packing.</p></div>${cta()}`;
}
// "A different note?" on a tea page: the other teas of its series. An odd
// number would leave one card alone on the last row of a phone screen, so the
// first tea of the other series joins them.
function moreTeas(t) {
  const same = teas.filter((x) => x.series === t.series && x.id !== t.id);
  return same.length % 2
    ? [...same, teas.find((x) => x.series !== t.series)]
    : same;
}
function product() {
  const t = pageTea;
  if (!t)
    return `<div class="page">${intro("THE TEASIRE COLLECTION", "Find your cup.", "This blend could not be found. Explore our tea collections to find your next little ritual.")}<a class="button" href="flower-tea.html">Explore Flower Tea <span>↗</span></a></div>`;
  document.title = t.name + " (" + t.blend + ") — Teasire";
  // "Green tea and jasmine": what's in the tea, as the start of a sentence.
  const blendWords = listed(
    t.ingredients.map((name, i) => (i ? name.toLowerCase() : name)),
  );
  const brew = brewText(t),
    caffeine = caffeineText(t);
  const share = shareLink(
    `${t.name}, from Teasire.${t.line ? `\n“${t.line}”` : ""}`,
    productUrl(t.id),
  );
  return `<div class="page"><div class="tea-top"><a class="link" href="${t.series}-tea.html">← ${t.series === "flower" ? "Flower Tea" : "Fruit Tea"}</a><a class="link" href="${esc(share)}" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a></div><div class="product-layout"><div class="detail-image"><img ${photoAttrs(t, "large")} alt="${teaAlt(t)}" fetchpriority="high"></div><div class="product-details"><span class="eyebrow">${t.series.toUpperCase()} TEA SERIES · <span lang="zh-Hans">${t.zh}</span></span><h1>${t.name}</h1>${t.line ? `<p class="tea-line">${t.line}</p>` : ""}<p class="tea-blend">${blendLine(t.blend)}</p><p class="tea-notes">${t.notes}</p><p class="price-tag">${rm(t.price)} <span>per 10 teabags</span></p><p>${t.description}</p><label class="field">Choose your quantity<select id="product-qty">${[10, 20, 30, 50, 100].map((n) => `<option value="${n}">${n} teabags · ${rm((t.price * n) / 10)}</option>`).join("")}</select></label><button class="button full" id="product-add" data-id="${t.id}">Add to your bag</button><p class="fine" style="margin-top:18px">Delivery per order: ${deliveryFeesText}. ${sentence(freeDeliveryText)}.</p>${closedNote("fine")}<details open><summary>What’s in the blend?</summary><p>${blendWords}, blended and hand packed in small batches, in individually packed teabags.${caffeine ? " " + caffeine : ""}</p></details>${brew ? `<details><summary>How to brew</summary><p>${wholeRanges(brew)}</p><p><strong>Iced:</strong> ${icedText}</p></details>` : ""}<details><summary>Make it your own</summary><p>Want to try your own mix? Explore the Blend\u00a0Studio and create a personalised tea.</p><a class="link" href="blend-studio.html">Go to the Blend Studio ↗</a></details><details><summary>Delivery & payment</summary><p>We deliver anywhere in Malaysia, at the delivery fees above. Order on WhatsApp and pay by DuitNow QR.</p><a class="link" href="policies.html#delivery">Delivery & returns ↗</a></details></div></div></div><section class="section"><div class="page-top"><h2>A different note?</h2><a class="link" href="${t.series}-tea.html">Explore the collection ↗</a></div>${cardGrid(moreTeas(t))}</section>`;
}
// In the Blend Studio's live preview, `photo` is the ingredient's close-up and `color`
// its share of the label ribbon (and its dot in the summary). Our Story shows
// each one's photo, name and `taste`.
const ingredients = [
  {
    id: "green",
    name: "Green tea",
    taste: "Fresh · Light",
    max: 100,
    base: true,
    color: "#7f9a4e",
    photo: "assets/ingredients/green.webp",
  },
  {
    id: "black",
    name: "Black tea",
    taste: "Warm · Rich",
    max: 100,
    base: true,
    color: "#4a3024",
    photo: "assets/ingredients/black.webp",
  },
  {
    id: "oolong",
    name: "Oolong tea",
    taste: "Rounded · Smooth",
    max: 100,
    base: true,
    color: "#8b5e2f",
    photo: "assets/ingredients/oolong.webp",
  },
  {
    id: "jasmine",
    name: "Jasmine",
    taste: "Soft · Floral",
    max: 35,
    color: "#ece5cf",
    photo: "assets/ingredients/jasmine.webp",
  },
  {
    id: "rose",
    name: "Rose",
    taste: "Gentle · Fragrant",
    max: 35,
    color: "#c4506b",
    photo: "assets/ingredients/rose.webp",
  },
  {
    id: "chrysanthemum",
    name: "Chrysanthemum",
    taste: "Soft · Sunny",
    max: 35,
    color: "#dcb33a",
    photo: "assets/ingredients/chrysanthemum.webp",
  },
  {
    id: "osmanthus",
    name: "Osmanthus",
    taste: "Golden · Mellow",
    max: 25,
    color: "#e0912d",
    photo: "assets/ingredients/osmanthus.webp",
  },
];
let blend = {
  base: "green",
  main: "jasmine",
  side: "rose",
  qty: 10,
  name: "",
};
// The blend's name as typed, with stray spaces taken out; "My Tea Blend" if none.
const blendName = () =>
  blend.name.trim().replace(/\s+/g, " ") || "My Tea Blend";
function calculate() {
  // Recipe: 70% tea base, 20% main note, 10% finishing note (or more base if none).
  const p = {};
  p[blend.base] = 70;
  p[blend.main] = (p[blend.main] || 0) + 20;
  if (blend.side !== "none") p[blend.side] = (p[blend.side] || 0) + 10;
  else p[blend.base] += 10;
  const sum = Object.values(p).reduce((a, b) => a + Number(b), 0),
    errors = [];
  if (sum !== 100) errors.push("Percentages must total 100%.");
  for (const [id, v] of Object.entries(p)) {
    const i = ingredients.find((i) => i.id === id);
    if (!i || v < 0 || v > i.max)
      errors.push("Check " + (i?.name || id) + " percentage.");
  }
  if (
    !Object.entries(p).some(
      ([id, v]) => ingredients.find((i) => i.id === id)?.base && v > 0,
    )
  )
    errors.push("Choose a tea base.");
  return {
    p,
    sum,
    errors,
    price: (customBlendPrice * blend.qty) / 10,
  };
}
// The blend's ingredients in jar order: the tea base first (bottom layer), then the notes.
function blendParts() {
  return Object.entries(calculate().p)
    .filter(([, v]) => v > 0)
    .map(([id, v]) => ({ ...ingredients.find((i) => i.id === id), v }));
}
// The Blend Studio's three choices, written into the saved page with the
// starting blend already chosen, so the page doesn't move when the script
// starts. Each row is a named group, so screen readers say which step a choice
// belongs to. The tea bases show as Green, Black and Oolong: the step already
// says they are teas, and the shorter words keep the three on one row.
function studioChoices() {
  const options = (arr, key, step) =>
    `<div class="options options-${key}" role="group" aria-labelledby="${step}">${arr
      .map((i) => {
        const on = blend[key] === i.id;
        return `<button class="option${on ? " selected" : ""}" type="button" aria-pressed="${on}" data-choice="${key}" data-value="${i.id}">${key === "base" ? i.name.replace(/ tea$/, "") : i.name}</button>`;
      })
      .join("")}</div>`;
  const notes = ingredients.filter((i) => !i.base);
  return `<h3 aria-level="2" id="step-base">01 / Choose your tea base</h3>${options(
    ingredients.filter((i) => i.base),
    "base",
    "step-base",
  )}<h3 aria-level="2" id="step-main" style="margin-top:35px">02 / Choose a main note</h3>${options(
    notes,
    "main",
    "step-main",
  )}<h3 aria-level="2" id="step-side" style="margin-top:35px">03 / Add a finishing note</h3>${options([...notes, { id: "none", name: "No extra note" }], "side", "step-side")}`;
}
function builder() {
  const parts = blendParts();
  const trio = [0, 1, 2]
    .map((slot) => {
      const part = parts[slot];
      return `<figure class="trio-item${part ? "" : " empty"}" style="--s:${part ? trioSize(part.v) : 0}"><div class="trio-photo">${part ? `<img class="on" src="${part.photo}" alt="" width="400" height="400" data-id="${part.id}">` : ""}</div><figcaption><span class="trio-share">${part ? part.v + "%" : ""}</span><span class="trio-name">${part ? part.name : ""}</span></figcaption></figure>`;
    })
    .join("");
  const ribbon = [0, 1, 2]
    .map((slot) => {
      const part = parts[slot];
      return `<span class="ribbon-part" style="--p:${part ? part.v : 0};--c:${part ? part.color : "transparent"}"><span class="ribbon-pour" data-pour></span></span>`;
    })
    .join("");
  // On phones: the blend in one slim line, for when the preview has scrolled away.
  const bar = `<div class="blend-bar" aria-hidden="true"><span class="bar-photos">${[
    0, 1, 2,
  ]
    .map((slot) =>
      parts[slot]
        ? `<img src="${parts[slot].photo}" alt="" width="400" height="400">`
        : "",
    )
    .join(
      "",
    )}</span><span class="bar-recipe">${parts.map((x) => x.name).join(" · ")}</span><span class="label-ribbon">${ribbon}</span></div>`;
  return `<div class="page">${intro("THE TEASIRE BLEND STUDIO", "Your tea.<br>Your story.", "Choose your botanicals, name your creation and make everyday moments feel more personal.")}<div class="builder-layout studio"><div class="builder-steps"><div class="panel glass" id="builder-fields">${studioChoices()}</div><div class="panel glass"><h3 aria-level="2">04 / Name your blend</h3><label class="field">Blend name<input id="blend-name" maxlength="50" placeholder="e.g. Sunday Garden"></label><label class="field">Quantity<select id="blend-qty">${[10, 20, 30, 50, 100].map((n) => `<option value="${n}">${n} teabags · ${rm((customBlendPrice * n) / 10)}</option>`).join("")}</select></label></div><aside class="panel glass builder-summary"><span class="eyebrow">YOUR BLEND</span><h2>Your creation.</h2><div id="blend-summary"></div><div class="notice">Custom blends are ${rmWhole(customBlendPrice)} per 10\u00a0teabags. We review every recipe before packing.</div><button class="button full" id="blend-request">Add to your bag</button><button class="button secondary full" id="blend-save" style="margin-top:12px">Save this blend ♡</button><p class="fine" style="margin:18px 0 0">Saved blends stay in this browser.</p><a class="link" id="blend-share" href="https://wa.me/" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a></aside><section class="panel glass saved-blends"><h3>Your saved blends</h3><div id="saved-blends"></div></section></div><div class="blend-preview"><span class="eyebrow" id="preview-title">YOUR BLEND, LIVE</span><div class="blend-trio" aria-hidden="true">${trio}</div><div class="blend-label"><div class="label-top"><img src="assets/teasire-magpie-264.png" alt="" width="36" height="22"><span class="label-brand">TEASIRE</span><span class="label-kicker">BLENDED FOR YOU</span></div><p class="label-name placeholder" id="label-name">My Tea Blend</p><p class="label-recipe" id="label-recipe">${parts.map((x) => x.name).join(" · ")}</p><div class="label-ribbon" aria-hidden="true">${ribbon}</div><div class="label-foot"><span id="label-qty">${blend.qty} teabags</span><span>Custom blend</span></div></div></div></div>${bar}</div>`;
}
// Update the live preview to match the current blend. Each ingredient's photo
// is sized by its share; a new ingredient's photo dissolves in, and a slot that
// appears grows with its own photo. The label ribbon's parts slide to their
// shares, and a part that changes ingredient slides its new colour in.
// Sizes and positions are fixed around the largest share, so nothing jumps.
const pours = new WeakMap();
const trioSize = (share) => Math.round(64 + share * 1.25);
function renderBlendPreview() {
  const parts = blendParts(),
    name = blendName();
  document.querySelectorAll(".trio-item").forEach((item, slot) => {
    const part = parts[slot],
      wasEmpty = item.classList.contains("empty");
    item.classList.toggle("empty", !part);
    item.style.setProperty("--s", part ? trioSize(part.v) : 0);
    if (!part) return;
    item.querySelector(".trio-share").textContent = part.v + "%";
    item.querySelector(".trio-name").textContent = part.name;
    showPhoto(item, part, wasEmpty);
  });
  // The label's ribbon, and the same one in the slim bar.
  document.querySelectorAll(".ribbon-part").forEach((seg, i) => {
    const part = parts[i % 3],
      wasEmpty = Number(seg.style.getPropertyValue("--p")) === 0;
    seg.style.setProperty("--p", part ? part.v : 0);
    if (part) recolor(seg, part.color, "left", wasEmpty);
  });
  $("#label-name").textContent = name;
  $("#label-name").classList.toggle("placeholder", !blend.name.trim());
  $("#label-recipe").textContent = parts.map((x) => x.name).join(" · ");
  $("#label-qty").textContent = blend.qty + " teabags";
  renderBlendBar(parts);
  renderBlendShare(parts);
}
// The slim bar's photos and names. Where an ingredient changes, its photo fades
// in.
function renderBlendBar(parts) {
  const bar = $(".blend-bar");
  if (!bar) return;
  const photos = bar.querySelector(".bar-photos"),
    before = [...photos.children].map((img) => img.getAttribute("src"));
  if (parts.map((x) => x.photo).join() !== before.join()) {
    photos.innerHTML = parts
      .map((x) => `<img src="${x.photo}" alt="" width="400" height="400">`)
      .join("");
    if (!reduced.matches)
      [...photos.children].forEach((img, i) => {
        if (parts[i].photo !== before[i])
          img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
      });
  }
  bar.querySelector(".bar-recipe").textContent = parts
    .map((x) => x.name)
    .join(" · ");
}
// The link that shares this blend. It opens the Blend Studio with the same
// choices (see sharedBlend); the name goes in the message only, so a link can
// never put words of its own on a Teasire page.
function renderBlendShare(parts) {
  const link = $("#blend-share");
  if (!link) return;
  const recipe = parts.map((x) => `${x.name} ${x.v}%`).join(", "),
    choices = [blend.base, blend.main, blend.side].filter((x) => x !== "none");
  link.href = shareLink(
    `I blended my own tea at Teasire: ${blend.name.trim() ? `${blendName()} (${recipe})` : recipe}. Try it, or make yours:`,
    "blend-studio.html?blend=" + choices.join("-"),
  );
}
// The choices in a shared blend's link, blend-studio.html?blend=green-jasmine-rose
// (or oolong-osmanthus, with no extra note). Null unless every one is a choice
// the Blend Studio offers.
function sharedBlend() {
  const [base, main, side = "none", ...more] = (
      new URLSearchParams(location.search).get("blend") || ""
    ).split("-"),
    offers = (id, isBase) =>
      ingredients.some((i) => i.id === id && Boolean(i.base) === isBase);
  return offers(base, true) &&
    offers(main, false) &&
    (side === "none" || offers(side, false)) &&
    !(main === "osmanthus" && side === "osmanthus") &&
    !more.length
    ? { base, main, side }
    : null;
}
// Show an ingredient's photo in its circle. Each new photo fades in on top of
// whatever is showing (even mid-fade), then the photos underneath are removed.
// An empty circle, or a visitor who prefers reduced motion, switches instantly.
function showPhoto(item, part, instant) {
  const box = item.querySelector(".trio-photo");
  if (box.lastElementChild?.dataset.id === part.id) return;
  const img = new Image(400, 400);
  img.alt = "";
  img.dataset.id = part.id;
  img.src = part.photo;
  if (instant || reduced.matches) {
    img.className = "on";
    box.textContent = "";
    box.append(img);
    return;
  }
  box.append(img);
  img
    .decode()
    .catch(() => {})
    .then(() => {
      if (box.lastElementChild !== img) return; // a newer photo took over
      requestAnimationFrame(() => img.classList.add("on"));
      // Once it has faded in (0.5s), unless a newer photo is doing the same.
      setTimeout(() => {
        if (box.lastElementChild === img)
          while (box.firstElementChild !== img) box.firstElementChild.remove();
      }, 700);
    });
}
// Change an element's colour (its --c): pour the new colour in, or switch
// instantly when asked or when the visitor prefers reduced motion.
function recolor(el, color, from, instant) {
  const running = pours.get(el),
    current = running ? running.color : el.style.getPropertyValue("--c").trim();
  if (current === color) return;
  if (instant || reduced.matches) {
    if (running) {
      running.anim.cancel();
      pours.delete(el);
    }
    el.style.setProperty("--c", color);
  } else pourInto(el, color, from);
}
function pourInto(el, color, from) {
  const pour = el.querySelector("[data-pour]"),
    running = pours.get(el);
  // A pour still running finishes instantly, so the next one starts from its colour.
  if (running) {
    running.anim.cancel();
    el.style.setProperty("--c", running.color);
  }
  pour.style.backgroundColor = color;
  const hidden = from === "left" ? "inset(0 100% 0 0)" : "inset(0 0 100% 0)";
  const anim = pour.animate(
    [{ clipPath: hidden }, { clipPath: "inset(0 0 0 0)" }],
    {
      duration: 650,
      easing: "cubic-bezier(0.3, 0.7, 0.2, 1)",
      fill: "forwards",
    },
  );
  pours.set(el, { anim, color });
  anim.onfinish = () => {
    if (pours.get(el)?.anim !== anim) return;
    el.style.setProperty("--c", color);
    anim.cancel();
    pour.style.backgroundColor = "";
    pours.delete(el);
  };
}
// The small line over the live preview.
function previewTitle(words) {
  const title = $("#preview-title");
  if (title) title.textContent = words;
}
function renderBuilder() {
  // A page saved before the choices were written into it gets them now.
  if (!$("#builder-fields .options"))
    $("#builder-fields").innerHTML = studioChoices();
  $("#builder-fields").addEventListener("click", (e) => {
    const b = e.target.closest("[data-choice]");
    if (!b || b.disabled) return;
    previewTitle("YOUR BLEND, LIVE");
    blend[b.dataset.choice] = b.dataset.value;
    if (blend.main === "osmanthus" && blend.side === "osmanthus")
      blend.side = "none";
    updateChoices();
    renderSummary();
  });
  updateChoices();
  renderSummary();
}
// Mark the chosen options in place (no redrawing), so nothing flickers or jumps.
function updateChoices() {
  $("#builder-fields")
    .querySelectorAll("[data-choice]")
    .forEach((b) => {
      const chosen = blend[b.dataset.choice] === b.dataset.value,
        blocked =
          b.dataset.choice === "side" &&
          blend.main === "osmanthus" &&
          b.dataset.value === "osmanthus";
      b.classList.toggle("selected", chosen);
      b.setAttribute("aria-pressed", String(chosen));
      b.disabled = blocked;
      if (blocked) b.title = "Osmanthus is already your main note";
      else b.removeAttribute("title");
    });
}
// Whether the blend has caffeine and how to brew it, from its tea base, as on
// the tea pages: "Contains caffeine. How to brew. Use one teabag per cup…".
// Empty without a base.
function brewLine() {
  const recipe = { ingredients: blendParts().map((x) => x.name) },
    brew = brewText(recipe);
  return brew
    ? `<p class="fine blend-brew">${caffeineText(recipe)}<br><strong>How to brew.</strong> ${wholeRanges(brew)}</p>`
    : "";
}
function renderSummary() {
  const c = calculate();
  $("#blend-summary").innerHTML =
    Object.entries(c.p)
      .filter(([, v]) => v > 0)
      .map(
        ([id, v]) =>
          `<div class="summary-row"><span><i class="swatch" style="--c:${ingredients.find((i) => i.id === id)?.color || "transparent"}" aria-hidden="true"></i>${ingredients.find((i) => i.id === id)?.name || id}</span><strong>${v}%</strong></div>`,
      )
      .join("") +
    `<div class="summary-row"><span>Total</span><strong>${c.sum}%</strong></div><div class="summary-row"><span>${blend.qty} teabags</span><strong>${rm(c.price)}</strong></div>` +
    (c.errors.length
      ? `<p class="notice">${c.errors.join("<br>")}</p>`
      : brewLine());
  $("#blend-save").disabled = !!c.errors.length;
  $("#blend-request").disabled = !!c.errors.length;
  renderBlendPreview();
}
// Pricing: a short table for each series (its name is the table's caption).
// Each row is a blend, which heads the row, and its price, set out as on the
// tea cards: the price, with the pack size under it.
const priceTable = (series, list) =>
  `<table class="pricing-table"><caption>${series}</caption><tbody>${list
    .map(
      (t) =>
        `<tr><th scope="row"><a href="${t.href || productUrl(t.id)}">${t.name}</a>${
          t.blend
            ? `<small class="tea-blend">${blendLine(t.blend)}</small>`
            : ""
        }</th><td><span class="card-price"><strong>${rm(t.price)}</strong><small>10 teabags</small></span></td></tr>`,
    )
    .join("")}</tbody></table>`;
function pricing() {
  return `<div class="page">${intro("PRICING", "Simple pricing.", "Every Teasire blend comes as individually packed teabags, in packs of 10.")}<div class="panel glass price-lists">${priceTable(
    "Flower Tea",
    teas.filter((t) => t.series === "flower"),
  )}${priceTable(
    "Fruit Tea",
    teas.filter((t) => t.series === "fruit"),
  )}${priceTable("Blend Studio", [
    {
      href: "blend-studio.html",
      name: "Your own blend",
      price: customBlendPrice,
    },
  ])}</div><div class="grid two" style="margin-top:35px"><div class="panel glass"><h3 aria-level="2">Custom blending</h3><p>Choose your tea base and botanical notes in the Blend\u00a0Studio. Custom blends start at 10 individually packed teabags.</p><a class="link" href="blend-studio.html">Explore the Blend Studio ↗</a></div><div class="panel glass"><h3 aria-level="2">Delivery</h3><p>Delivery per order: ${deliveryFeesText}. ${sentence(freeDeliveryText)}.</p><a class="link" href="checkout.html">Review your bag ↗</a></div></div></div>`;
}
// The blends marked caffeine: false that have no tea leaves, for the wheel's
// Caffeine-free mood (it follows the tea list, so a new one joins by itself).
const caffeineFree = teas
  .filter((t) => t.caffeine === false && !hasTeaLeaves(t))
  .map((t) => t.id);
// Discover: the tea wheel. Each mood's wheel holds the teas listed for it, by
// id (a tea can be in more than one mood); a mood without a list holds every tea.
// `chip` is the mood's button; `name` and `line` make the line under the
// buttons once it's chosen: "Rosy & expressive · 4 blends with rose".
const moods = [
  { id: "all", chip: "Surprise me" },
  // Only while there are two or more caffeine-free blends: a wheel of one tea
  // has nothing to choose, and an empty one can't turn. It sits second, beside
  // "Surprise me", which also keeps the seven buttons in even rows on phones.
  ...(caffeineFree.length > 1
    ? [
        {
          id: "caffeine-free",
          chip: "Caffeine-free",
          name: "Caffeine-free",
          line: "blends without tea\u00a0leaves",
          teas: caffeineFree,
        },
      ]
    : []),
  {
    id: "rosy",
    chip: "Rosy",
    name: "Rosy & expressive",
    line: "blends with rose",
    teas: ["oolong-rose", "green-tea-rose", "osmanthus-rose", "rose-pandan"],
  },
  {
    id: "golden",
    chip: "Golden",
    name: "Golden & honeyed",
    line: "blends with osmanthus",
    teas: [
      "oolong-osmanthus",
      "osmanthus-rose",
      "osmanthus-black-tea-red-dates",
    ],
  },
  {
    id: "fresh",
    chip: "Fresh",
    name: "Fresh & green",
    line: "green tea blends",
    teas: ["green-tea-jasmine", "green-tea-rose", "green-tea-orange"],
  },
  {
    id: "fruity",
    chip: "Fruity",
    name: "Fruity & bright",
    line: "blends with orange",
    teas: ["chrysanthemum-orange", "oolong-orange", "green-tea-orange"],
  },
  {
    id: "warm",
    chip: "Warm",
    name: "Warm & comforting",
    line: "oolong & black teas",
    teas: [
      "oolong-osmanthus",
      "oolong-rose",
      "oolong-orange",
      "osmanthus-black-tea-red-dates",
    ],
  },
];
const moodTeas = (mood) =>
  mood.teas ? teas.filter((t) => mood.teas.includes(t.id)) : teas;
const moodLine = (mood) =>
  mood.teas
    ? `${mood.name} · ${moodTeas(mood).length} ${mood.line}`
    : `All ${teas.length} blends on the wheel`;
// A mood's teas, repeated until there are at least six slices, so a short
// list still makes a full wheel.
const wheelSlices = (list) =>
  Array.from({ length: Math.ceil(6 / list.length) }, () => list).flat();
// The wheel itself, which turns: each tea's photo fills its slice, and its name
// sits on a white ring round the edge. White lines part the slices. Where the
// wheel stops, that tea's part of the ring turns deep green. The first slice is
// centred under the pointer. Names are drawn bigger when there are fewer slices.
// Names on the lower half of the wheel are turned the right way up: a name
// whose slice points between 90° and 270° (clockwise from the top) is turned
// half round, and its lines swap so the first still reads first.
const upsideDown = (deg) => {
  const d = ((deg % 360) + 360) % 360;
  return d > 90 && d < 270;
};
// Where each line of a name sits (its baseline), from the wheel's centre. A
// turned name keeps its letters in the same band of the ring.
function nameY(line, lines, flip, outer, inner, size) {
  if (!flip) return -(line ? inner : outer);
  return +((lines === 2 && !line ? inner : outer) + size * 0.48).toFixed(2);
}
function wheelDisc(list) {
  const slices = wheelSlices(list),
    n = slices.length,
    a = 360 / n,
    size = n <= 6 ? 14.5 : n <= 8 ? 13.5 : 12.5,
    ring = 150, // where the photos end and the ring of names begins
    rim = 184,
    edge = 192.5, // the outside of the white rim round the ring
    // The two lines of each name sit in the middle of the white edge.
    outer = (ring + edge) / 2 + size * 0.26 + 1.25,
    inner = outer - size - 2.5,
    // Each photo is wide enough to fill its slice, with the cup near the middle.
    pw = Math.max(150, 3 * ring * Math.sin((a * Math.PI) / 360)),
    at = (deg, r) => {
      const t = (deg * Math.PI) / 180;
      return (r * Math.sin(t)).toFixed(2) + " " + (-r * Math.cos(t)).toFixed(2);
    },
    turn = (deg) => `rotate(${deg.toFixed(2)})`,
    each = (draw) => slices.map(draw).join("");
  const label = [...new Set(slices.map((t) => t.name))].join(", ");
  return `<div class="wheel-disc" role="img" aria-label="A tea wheel with ${label}"><svg viewBox="-195 -195 390 390" style="font-size:${size}px" aria-hidden="true" focusable="false" data-a="${a}" data-outer="${outer}" data-inner="${inner}" data-size="${size}"><defs><clipPath id="wheel-slice-${n}"><path d="M0 0L${at(-a / 2, ring)}A${ring} ${ring} 0 0 1 ${at(a / 2, ring)}Z"/></clipPath></defs>${each(
    (t, i) =>
      `<g transform="${turn(i * a)}" clip-path="url(#wheel-slice-${n})"><image href="assets/clean/${t.image}-480.webp" x="${(-pw / 2).toFixed(1)}" y="${(-98 - pw * 0.72).toFixed(1)}" width="${pw.toFixed(1)}" height="${((pw * 4) / 3).toFixed(1)}" preserveAspectRatio="xMidYMid slice"/></g>`,
  )}<circle class="wheel-veil" r="${ring}"/><circle class="wheel-ring" r="${(ring + rim) / 2}" stroke-width="${rim - ring}"/><circle class="wheel-rim" r="188"/><path class="wheel-mark" d="M${at(-a / 2, edge)}A${edge} ${edge} 0 0 1 ${at(a / 2, edge)}L${at(a / 2, ring)}A${ring} ${ring} 0 0 0 ${at(-a / 2, ring)}Z"/>${each(
    (_, i) =>
      `<line class="wheel-line" transform="${turn((i + 0.5) * a)}" y1="-40" y2="-${ring}"/><line class="wheel-tick" transform="${turn((i + 0.5) * a)}" y1="-${ring + 7}" y2="-${rim - 1}"/>`,
  )}<circle class="wheel-inner" r="${ring}"/>${each((t, i) => {
    const words = t.name.split(" "),
      last = words.pop(),
      lines = words.length ? [words.join(" "), last] : [last];
    const flip = upsideDown(i * a);
    return `<g class="wheel-label" data-slice="${i}" data-flip="${flip ? 1 : 0}" transform="${turn(i * a + (flip ? 180 : 0))}">${lines.map((line, l) => `<text class="wheel-name" y="${nameY(l, lines.length, flip, outer, inner, size)}">${line}</text>`).join("")}</g>`;
  })}</svg></div>`;
}
function discover() {
  const prices = [...new Set(teas.map((t) => t.price))];
  return `<div class="page">${intro("A LITTLE TEA DISCOVERY", "Spin for your<br>next cup.", "Choose a mood and spin. The tea it lands on goes into your bag.")}<div class="discover"><div class="moods" role="group" aria-label="Choose your mood">${moods
    .map(
      (m, i) =>
        `<button class="mood" type="button" data-mood="${m.id}" aria-pressed="${i === 0}">${m.chip}</button>`,
    )
    .join(
      "",
    )}</div><p class="mood-line" id="mood-line" role="status">${moodLine(moods[0])}</p><div class="wheel">${wheelDisc(moodTeas(moods[0]))}<svg class="wheel-pointer" viewBox="0 0 30 40" aria-hidden="true" focusable="false"><path d="M15 38 4 7.5Q3 3 7.5 3h15Q27 3 26 7.5Z"/></svg><span class="wheel-hub" aria-hidden="true"><img src="assets/teasire-magpie-264.png" alt="" width="264" height="161"><span>SPIN</span></span></div><button class="button wheel-spin" id="wheel-spin" type="button">Spin the wheel <span aria-hidden="true">↻</span></button><p class="fine">Each spin adds 10 teabags${prices.length === 1 ? " (" + rmWhole(prices[0]) + ")" : ""} of the tea it lands on to your bag. You can change or remove it in your bag.</p><p class="visually-hidden" id="wheel-status" role="status"></p></div><dialog class="spin-dialog" id="spin-dialog" aria-labelledby="spin-name"></dialog></div>`;
}
function upcoming(kind) {
  const content = {
    aroma: [
      "BOTANICAL AROMAS",
      "A little atmosphere.<br>Entirely yours.",
      "Botanical aroma sachets for your everyday spaces. This collection is being prepared.",
      "Botanical scents for everyday",
      "A new way to enjoy the flowers and tea leaves you love. The aroma collection will be available once materials and packing details are finalised.",
    ],
    gifts: [
      "GIFTS & PERSONALISATION",
      "A thoughtful<br>little gift.",
      "Personal gifts, blended with care. Make a daily ritual feel a little more personal.",
      "Small gestures. Personal touches.",
      "Gift options and personalisation will be added when packaging is finalised. You can already save a named blend in the Blend Studio.",
    ],
  };
  const c = content[kind];
  return `<div class="page">${intro(c[0], c[1], c[2])}<div class="split"><img ${photoAttrs(teas[kind === "gifts" ? 2 : 0], "large")} alt="${kind === "gifts" ? "Rose tea for a thoughtful gift" : "Jasmine tea and botanical flowers"}"><div class="panel glass"><span class="eyebrow">COMING SOON</span><h2>${c[3]}</h2><p>${c[4]}</p><a class="button" href="blend-studio.html">Create a personal blend ↗</a></div></div></div>`;
}
// Shop policies. The owner confirmed the packing and delivery times, returns,
// refunds and cancellations on 28 December 2026. The terms are as first drafted.
function policies() {
  return `<div class="page">${intro("SHOP POLICIES", "The small print.", "How ordering, delivery, returns and your details work at Teasire.")}<div class="policies">
<nav class="policy-nav" aria-label="On this page"><a href="#delivery">Delivery</a><a href="#returns">Returns & refunds</a><a href="#cancellations">Cancellations</a><a href="#terms">Terms of sale</a><a href="#privacy">Privacy</a><a href="#contact">Contact</a></nav>
<div class="policy-sections">
<section class="policy" tabindex="-1" id="delivery"><h2>Delivery</h2>
<p>We deliver within Malaysia by tracked courier and send you the tracking number on WhatsApp.</p>${closedNote("notice")}
<ul>
<li>${wholeRanges(packingText)}</li>
<li>${wholeRanges(courierText)}</li>
</ul>
${Object.entries(deliveryFees)
  .map(
    ([zone, fee]) =>
      `<div class="summary-row"><span>${zone}</span><strong>${rm(fee)}</strong></div>`,
  )
  .join("")}
<div class="summary-row"><span>${freeDeliveryLocations.join(" and ")}, orders of RM${freeDeliveryFrom} and above</span><strong>Free</strong></div>
</section>
<section class="policy" tabindex="-1" id="returns"><h2>Returns & refunds</h2>
<ul>
<li><strong>Damaged, wrong or missing items:</strong> message us on WhatsApp within 7 days of delivery with a photo of the parcel and items. We’ll send a replacement or refund you in full, including delivery.</li>
<li><strong>Change of mind:</strong> tea is a food product, so we can’t take back opened packs. Unopened Signature Blend teas can be returned within 7 days of delivery. You pay the return postage, and we refund the tea once it arrives.</li>
<li><strong>Custom blends</strong> are made just for you, so they can’t be returned for a change of mind.</li>
<li>Refunds go back to your original payment method where available; otherwise we pay them by bank transfer or DuitNow. Refunds are made within 7 working days of approval.</li>
</ul>
</section>
<section class="policy" tabindex="-1" id="cancellations"><h2>Cancellations</h2>
<ul>
<li>Before you pay, just tell us and we’ll cancel your order.</li>
<li>After you pay, you can cancel for a full refund until your order is packed. Custom blends can’t be cancelled once blending has started.</li>
<li>Once your order has been sent, our returns policy applies.</li>
</ul>
</section>
<section class="policy" tabindex="-1" id="terms"><h2>Terms of sale</h2>
<ul>
<li>Prices are in Malaysian Ringgit (RM), per pack of 10 individually packed teabags. Delivery for your location is added in your bag, with ${freeDeliveryText}.</li>
<li>You order by sending your bag to us on WhatsApp and paying the total shown. We confirm your order once we have checked your payment. If anything is unavailable, or a custom blend can’t be made as chosen, we refund that item in full, unless you agree to a substitute.</li>
<li>We accept DuitNow QR, including ${touchNGo} eWallet. Please pay the exact total shown in your order.</li>
<li class="online-only hidden">You can also pay online by FPX online banking, credit or debit card or eWallet through Billplz. Your order is confirmed as soon as Billplz confirms your payment.</li>
<li>Our teas are made from natural botanicals, so colour and flavour can vary slightly between batches.</li>
<li>Green, black and oolong teas contain caffeine. Our teas are not medicines. If you are pregnant, breastfeeding, taking medication or have allergies, check the ingredients and ask your doctor if unsure.</li>
<li>We may update these policies. The version on this page when you order applies to your order.</li>
</ul>
</section>
<section class="policy" tabindex="-1" id="privacy"><h2>Privacy</h2>
<ul>
<li>When you send an order on WhatsApp, we receive what is in your message: your name, your email if you give it, delivery details, notes and WhatsApp number, and then the payment receipt you send after paying. We use them only to confirm, deliver and support your order.</li>
<li class="online-only hidden">If you pay online, pressing Pay sends your order, name, email, phone number, delivery address and notes to our payment service, which runs on Cloudflare and keeps a record of the order. It passes your name, email, phone number, delivery address and a summary of your order to Billplz, our payment provider, to take your payment. This happens when you press Pay, even if you don’t finish paying. The payment service also checks your IP address, only to limit repeated tries. Card and bank details are entered only on Billplz’s page; we never see them.</li>
<li class="email-only hidden">After an online payment, we email your order confirmation through Resend, an email delivery service, which handles your email address and the order and delivery details in that email.</li>
<li>Your bag, your saved blends and your last order (its teas, date and number) are stored in your own browser, not with us. So is what you type under “Your details”, which stays in that browser tab until you close it. They reach us only when you send or pay for an order.<span class="online-only hidden"> When you start an online payment, a copy of your order message, including your delivery details, is also kept in your browser so we can show it after you pay. It is removed once your payment is confirmed, or the next time you visit after 24 hours.</span></li>
<li>We share your details only as needed to complete your order: our courier receives your name, phone number and address<span class="online-only hidden">, and Cloudflare and Billplz receive the details described above</span>. We never sell your details.</li>
<li>We keep order records for as long as needed for your order and our accounts. Orders sent on WhatsApp stay in our chat with you and aren’t deleted automatically.<span class="online-only hidden"> Online order records in our payment service are deleted automatically about 13 months after the order, or after about 90 days if it was never paid. Billplz keeps its own payment records under its privacy policy.</span></li>
<li>This site doesn’t use tracking or advertising cookies. It is hosted on GitHub Pages, so GitHub receives your IP address and browser details when pages load, as with any website. WhatsApp messages are covered by WhatsApp’s own privacy policy.</li>
<li>To see, correct or delete your details, message us on WhatsApp.</li>
</ul>
</section>
<section class="policy" tabindex="-1" id="contact"><h2>Contact</h2>
<div id="policy-contact-details">${contactDetails(pageBusiness)}</div>
</section>
</div></div></div>`;
}
// The page for an address that doesn't exist. GitHub Pages serves 404.html
// for every missing page, so a mistyped or old link still lands on the site,
// with the menu, the bag and a way on.
function notFound() {
  return `<div class="page">${intro("PAGE NOT FOUND", "This page has<br>wandered off.", "The page you’re looking for has moved or doesn’t exist. Your bag is just as you left it.")}<div class="not-found-actions"><a class="button" href="index.html">Back to Home <span>↗</span></a><a class="link" href="flower-tea.html">Explore our teas ↗</a></div></div>`;
}
function subscriptions() {
  return `<div class="page">${intro("GOOD TEA, ON REPEAT", "Your daily ritual.<br>On repeat.", "A little more tea, a lot more joy. Manual renewals are planned for launch.")}<div class="grid three">${[
    ["The Discovery Box", "A rotating selection of signature blends."],
    ["My Daily Ritual", "Repeat your favourite blend."],
    ["The Botanical Edit", "Seasonal botanical selections."],
  ]
    .map(
      ([name, copy]) =>
        `<article class="panel glass"><span class="eyebrow">COMING SOON</span><h3 aria-level="2">${name}</h3><p>${copy}</p><a class="link" href="flower-tea.html">Explore the teas ↗</a></article>`,
    )
    .join(
      "",
    )}</div><p class="notice">Subscriptions do not currently accept payment or automatic billing. Final contents and pricing will be confirmed before launch.</p></div>`;
}
// The teas and flowers of the Blend Studio, one by one: the tea bases, then the
// flowers.
function meetIngredients() {
  const item = (x) =>
    `<li${x.base ? ' class="base"' : ""}><img src="${x.photo}" alt="" loading="lazy" decoding="async" width="400" height="400"><strong>${x.name}</strong><span class="tea-notes">${x.taste}</span></li>`;
  return `<section class="meet" aria-labelledby="meet-title"><div class="page-top"><div><span class="eyebrow">YOURS TO BLEND</span><h2 id="meet-title">Meet the ingredients.</h2></div></div><ul class="meet-list">${ingredients.map(item).join("")}</ul></section>`;
}
function about() {
  return `<div class="page">${intro("OUR STORY", "More than tea.<br>A little ritual.", "Teasire is a place to explore botanical tea your way. Choose your favourite notes, create a blend and make everyday moments feel more personal.")}<div class="split"><img ${photoAttrs(teas[0], "large")} alt="A cup of jasmine green tea surrounded by flowers" fetchpriority="high"><div><h2>Your tea.<br>Your story.</h2><p>Natural botanicals. Custom blends made for you. Small batches, hand packed.</p><p>From a ready-to-love recipe to a blend of your own, we keep the ritual simple. You choose. We blend and pack. You take a moment.</p><a class="button" href="blend-studio.html">Start blending <span>↗</span></a></div></div>${meetIngredients()}<section class="faq" id="faq"><div class="faq-head"><span class="eyebrow">A FEW THINGS TO KNOW</span><h2>Before your first sip.</h2></div><div class="faq-list">${[
    [
      "How does custom blending work?",
      "Choose a tea base, a main botanical note and a finishing note, then give your blend a name. We review the final recipe and ingredient availability before packing.",
    ],
    [
      "What is the minimum quantity?",
      "Every tea, and every blend of your own, starts at 10 individually packed teabags.",
    ],
    [
      "How much does it cost?",
      `${new Set([...teas.map((t) => t.price), customBlendPrice]).size === 1 ? `Every tea, including your own blend from the Blend\u00a0Studio, is ${rmWhole(customBlendPrice)} for 10 individually packed teabags.` : "Every blend, including your own from the Blend Studio, is priced per 10 individually packed teabags."} You’ll see the price on each tea and in your bag. <a class="link" href="pricing.html">See all prices ↗</a>`,
    ],
    [
      "Do you deliver within Malaysia?",
      `Yes, anywhere in Malaysia. Delivery per order is ${deliveryFeesText}, and ${freeDeliveryText.replace("free delivery", "free")}.`,
    ],
    [
      "Can I pay by card?",
      "Not at the moment. Send your order on WhatsApp from your bag, then pay the total by DuitNow QR and send us the receipt.",
    ],
  ]
    .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
    .join("")}</div></section></div>`;
}
// Shown while the bag is empty. It is written into the saved page, so the page
// doesn't move when the script draws the bag; hidden from the first frame for
// visitors who have teas in their bag (html.has-bag, set by transitions.js).
const emptyBag =
  '<div class="empty"><p>Your bag is waiting for a little ritual.</p><a class="button" href="flower-tea.html">Explore teas <span>↗</span></a></div>';
function checkout() {
  return `<div class="page">${intro("YOUR BAG", "Make it yours.", "Review your tea selection, send your order on WhatsApp and pay by DuitNow QR. We’ll confirm once we’ve checked your payment.")}<div id="payment-result" class="notice hidden" role="status" tabindex="-1"></div>${closedNote("notice")}<div class="checkout-layout"><div class="panel glass"><h2 style="font-size:25px">Your details</h2><form id="order-form"><div class="row"><label class="field">Full name *<input id="customer-name" autocomplete="name" maxlength="100" required></label><label class="field">Email address <span id="email-mark">(optional)</span><input id="customer-email" autocomplete="email" type="email" maxlength="150"></label></div><div class="row"><label class="field">Phone (WhatsApp) *<input id="customer-phone" autocomplete="tel" type="tel" inputmode="tel" maxlength="20" minlength="9" placeholder="012-345 6789" required></label><label class="field">Delivery location *<select id="customer-delivery" required><option value="">Select a location</option>${Object.keys(
    deliveryFees,
  )
    .map((zone) => `<option value="${zone}">${zone}</option>`)
    .join(
      "",
    )}</select></label></div><label class="field">Delivery address *<textarea id="customer-address" autocomplete="street-address" maxlength="300" rows="3" placeholder="House or unit number, street, postcode and town" required></textarea></label><label class="field">Anything you’d like us to know?<textarea id="customer-notes" maxlength="1000" rows="3" placeholder="Taste preferences or gifting requests…"></textarea></label><p class="fine">Your details stay in this browser tab until you close it. They leave it only when you choose to <span class="online-only hidden">pay online, </span>open WhatsApp or copy your order.</p><p class="order-total" id="order-total"></p><button class="button" id="prepare" type="submit" disabled>Prepare your order</button></form><section class="pay-card" id="pay-card" aria-labelledby="pay-title"><h3 id="pay-title" aria-level="2">How to pay</h3><p class="fine" id="order-changed" role="status"></p><p class="fine online-only hidden">Pay online by FPX online banking, card or eWallet in one step. Or pay by DuitNow QR:</p><div id="order-review" class="pay-summary hidden" role="group" aria-label="Your order" tabindex="-1"><p class="pay-ref"><span class="eyebrow">YOUR ORDER</span><strong id="order-ref"></strong></p><div class="pay-amount"><span class="eyebrow">AMOUNT TO PAY</span><strong id="pay-amount"></strong><button class="button secondary" id="copy-amount" type="button" aria-label="Copy amount">Copy<span> amount</span></button></div><p class="fine">Includes delivery. We receive your order once you press send in WhatsApp<span class="online-only hidden"> or pay online</span>.</p><p class="fine" id="next-step"></p><button class="button full hidden" id="pay-online" type="button">Pay online ↗</button><p id="pay-status" role="status" class="fine"></p></div><ol class="order-steps"><li><p>Send your order on WhatsApp.</p><div class="step-tools"><div class="request-actions"><a id="send-request" class="button hidden" target="_blank" rel="noopener noreferrer">Send my order on WhatsApp ↗</a><button class="button secondary" id="copy-request" type="button">Copy order</button></div><p id="copy-status" role="status" class="fine"></p><details class="order-message"><summary>See the message</summary><label class="field">Your order, as it will be sent<textarea id="request-text" readonly rows="10"></textarea></label></details></div></li><li><p>Pay <span id="step-amount">the total</span> with the DuitNow\u00a0QR below, using ${touchNGo} or any banking app.</p><details class="tng-payment"><summary><span class="tng-payment-name"><span class="tng-mark" aria-hidden="true">TNG</span><span>${touchNGo} / DuitNow QR</span></span><span class="tng-status" id="tng-status">${pagePay.status}</span></summary><div class="tng-content"><p class="fine" id="tng-description">${pagePay.note}</p><div id="tng-ready"${pagePay.ready ? "" : ' class="hidden"'}><p id="tng-merchant" class="fine">${esc(pagePay.recipient)}</p><img id="tng-qr"${pagePay.qr ? ` src="${esc(pagePay.qr)}"` : ' class="hidden"'} alt="${esc(pagePay.qrAlt)}" width="827" height="1280" loading="lazy"><a id="tng-download" class="button secondary full${pagePay.qr ? "" : " hidden"}"${pagePay.qr ? ` href="${esc(pagePay.qr)}"` : ""} download="Teasire-DuitNow-QR.png">Save QR image ↓</a><a id="tng-open" class="button full${pagePay.link ? "" : " hidden"}"${pagePay.link ? ` href="${esc(pagePay.link)}"` : ""} target="_blank" rel="noopener noreferrer">Open payment link ↗</a><p class="fine">Use your banking or eWallet app to scan the QR. Paying on this phone? Save the QR (on iPhone, press and hold it and choose Save to Photos) or take a screenshot, then open it from your app’s scanner. Pay the exact total from your order and check the recipient name before confirming.</p><p class="fine">Payments are checked manually. Preparing an order or viewing this QR does not confirm payment.</p></div></div></details></li><li><p>Send your receipt in the same WhatsApp chat. We’ll confirm and pack your order.</p><div class="step-tools"><a id="tng-receipt" class="link${pagePay.phone ? "" : " hidden"}"${pagePay.phone ? ` href="${esc(pagePay.receiptLink)}"` : ""} target="_blank" rel="noopener noreferrer">Share your receipt on WhatsApp ↗</a></div></li></ol><p class="fine what-next"><strong>What happens next.</strong> We confirm on WhatsApp once we’ve checked your payment. ${wholeRanges(packingText)} ${wholeRanges(courierText)} We send your tracking number on WhatsApp.</p><div class="order-done hidden" id="order-done"><p><strong>All done?</strong> Once your order is sent and paid, empty your bag so it’s ready for next time.</p><button class="button secondary" id="empty-bag" type="button">Empty my bag</button></div><details class="card-availability online-only hidden"><summary><span>Online banking, card & eWallet</span><span class="tng-status" id="online-status">NOT ACTIVE YET</span></summary><div class="payment-option"><span>FPX · Credit / debit card · eWallet</span></div><p class="fine" id="online-description">Online payment is being set up. Please pay by DuitNow QR for now.</p><p class="fine">Online payments are made on Billplz’s secure page. No card or bank details are entered on this site.</p></details></section></div><aside class="panel glass"><span class="eyebrow">IN YOUR BAG</span><h3 aria-level="2" id="bag-title" tabindex="-1">Your tea selection</h3><div id="checkout-items">${emptyBag}</div><p class="visually-hidden" id="bag-status" role="status"></p><div id="checkout-totals"></div><div class="notice sent-note hidden" id="sent-note"><p id="sent-text"></p><button class="button secondary full" id="take-out-order" type="button">Take it out</button></div></aside></div></div>`;
}
// Tea total, delivery for the chosen location (see deliveryFor) and the total to pay.
// delivery and total are null until a location is chosen.
function orderTotals() {
  const tea = bag.reduce((n, i) => n + itemPrice(i), 0),
    location = $("#customer-delivery")?.value || "",
    delivery = deliveryFor(tea, location);
  return {
    tea,
    location,
    delivery,
    total: delivery === null ? null : tea + delivery,
  };
}
// The bag's totals. Until a location is chosen they state the fees and link to
// the chooser; the delivery fee and total also show just above the order button.
function renderTotals() {
  const { tea, location, delivery, total } = orderTotals(),
    // Short of free delivery where it applies: say how much more it needs.
    more =
      delivery && freeDeliveryLocations.includes(location)
        ? freeDeliveryFrom - tea
        : 0;
  $("#checkout-totals").innerHTML = bag.length
    ? `<div class="summary-row"><span>Tea selection</span><span>${rm(tea)}</span></div><div class="summary-row"><span>Delivery</span><span>${delivery === null ? '<a class="link" href="#customer-delivery">Choose your location</a>' : delivery === 0 ? "Free" : rm(delivery)}</span></div><div class="summary-row"><strong>Total (MYR)</strong><strong>${total === null ? rm(tea) + " + delivery" : rm(total)}</strong></div><p class="fine" style="margin-top:20px">${delivery === null ? `Delivery per order: ${deliveryFeesText}. ` : ""}${more > 0 ? `${rm(more)} more for free delivery.` : `${sentence(freeDeliveryText)}.`}</p><div class="bag-links"><a class="link" href="flower-tea.html">Add another tea ↗</a><a class="link" href="policies.html#delivery">Delivery & returns ↗</a></div>`
    : "";
  $("#order-total").textContent = !bag.length
    ? ""
    : total === null
      ? `Tea ${rm(tea)} + delivery. Choose a delivery location to see your total.`
      : `Delivery ${delivery ? rm(delivery) : "free"} · Total ${rm(total)}`;
}
// What the bag calls a tea, and its recipe if it is from the Blend Studio: a
// blend goes in the bag as "Sunday — Green tea 70%, Jasmine 20%, Rose 10%".
function nameParts({ name, recipe }) {
  const cut = recipe ? name.lastIndexOf(" — ") : -1;
  return cut > 0 ? [name.slice(0, cut), name.slice(cut + 3)] : [name, ""];
}
// How the bag's buttons and spoken messages name an item: a blend by its name
// alone, or with its recipe too if another blend in the bag has the same name.
function shortName(item) {
  const [title] = nameParts(item);
  return bag.some((i) => i !== item && nameParts(i)[0] === title)
    ? item.name
    : title;
}
// Under an empty bag: the last order, to put back with one press.
function lastOrderCard() {
  const last = lastOrder();
  return last
    ? `<div class="last-order"><span class="eyebrow">YOUR LAST ORDER</span>${last.items
        .map(
          (i) =>
            `<div class="summary-row"><span>${esc(nameParts(i)[0])}</span><span>${i.qty} teabags</span></div>`,
        )
        .join(
          "",
        )}<button class="button secondary full" id="order-again" type="button">Order again</button></div>`
    : "";
}
// The number of the WhatsApp order now prepared on this page, if any.
let whatsappOrder = "";
// An order already taken to WhatsApp (see lastOrder) may still be in the bag.
// While it is the one prepared on this page, its steps end with "All done? …
// Empty my bag". Otherwise, on a later visit or once the bag has changed, a
// note under the total says so and offers to take it out, so it isn't ordered
// twice by mistake. Down there it never moves the teas' buttons, nor comes up
// under a finger that presses Remove twice.
function showSent() {
  const last = lastOrder(),
    left = last && !last.done ? leftInBag(last.items) : "",
    here = left !== "" && last.ref === whatsappOrder;
  $("#order-done").classList.toggle("hidden", !here);
  $("#sent-note").classList.toggle("hidden", !left || here);
  if (!left || here) return;
  const day = new Date(last.at),
    order =
      day.toDateString() === new Date().toDateString()
        ? "today’s order"
        : `your order of ${day.toLocaleDateString("en-GB", { day: "numeric", month: "long" }).replace(" ", "\u00a0")}`;
  $("#sent-text").textContent =
    `${left === "all" ? sentence(order) : "Part of " + order} is still in your bag. If you’ve sent it, take it out so it isn’t ordered twice.`;
}
// Read out by screen readers after a change in the bag.
function bagStatus(text) {
  $("#bag-status").textContent = text;
}
function renderCart() {
  const items = $("#checkout-items");
  const goneNote = teaGone
    ? '<p class="fine">A tea in your bag is no longer available, so we’ve taken it out.</p>'
    : "";
  items.innerHTML =
    goneNote +
    (bag.length
      ? bag
          .map((i, index) => {
            // A blend from the Blend Studio shows its name, then its recipe
            // where a signature tea lists what's in it, beside a photo of its
            // main botanical. Each share and each dot stay on the line of the
            // word before them.
            const t = teas.find((t) => t.name === i.name),
              [title, contents] = nameParts(i),
              recipe = contents
                .replace(/ (\d+%)/g, "\u00a0$1")
                .replace(/, /g, "\u00a0· "),
              noteId = Object.keys((!t && i.recipe) || {}).find((id) =>
                ingredients.some((x) => x.id === id && !x.base),
              ),
              note = ingredients.find((x) => x.id === noteId);
            return `<article class="cart-item">${t ? `<img ${photoAttrs(t, "thumb")} alt="${esc(i.name)}">` : note ? `<img src="${note.photo}" alt="" width="400" height="400">` : '<div class="cart-placeholder">✳</div>'}<div><h3>${esc(title)}</h3>${t ? `<p class="tea-blend">${blendLine(t.blend)}</p>` : recipe ? `<p class="tea-blend">${esc(recipe)}</p>` : ""}<p>${i.qty} individually packed teabags</p><p>${rm(itemPrice(i))}</p><div class="cart-actions"><button data-qty="${index}" data-delta="-10" aria-label="Reduce ${esc(shortName(i))} quantity" ${i.qty <= 10 ? "disabled" : ""}>−</button><span>${i.qty}</span><button data-qty="${index}" data-delta="10" aria-label="Increase ${esc(shortName(i))} quantity">+</button><button class="cart-remove" data-remove="${index}" aria-label="Remove ${esc(shortName(i))}">Remove</button></div></div></article>`;
          })
          .join("")
      : saveBag()
        ? emptyBag + lastOrderCard()
        : `<div class="empty"><p>${bagNotKept}</p></div>`);
  if ($("#order-again")) $("#order-again").onclick = orderAgain;
  // The thanks for an order (finishOrder) go once the bag fills again: they
  // would seem to be about the new teas.
  if (bag.length && $("#order-thanks"))
    $("#payment-result").classList.add("hidden");
  showSent();
  renderTotals();
  $("#prepare").disabled = !bag.length;
  items.querySelectorAll("[data-qty]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(b.dataset.qty),
          qty = bag[i].qty + Number(b.dataset.delta);
        if (qty < 10) {
          toast("The minimum is 10 teabags.");
          return;
        }
        if (qty > maxQty) {
          toast(tooMany);
          return;
        }
        bag[i].qty = qty;
        if (!saveBag()) toast(bagNotKept);
        bagChanged();
        // The pressed button was drawn again: keep the keyboard on it (on +
        // when − can't go lower), without scrolling as it is where it was, and
        // say the new quantity.
        (
          items.querySelector(
            `[data-qty="${i}"][data-delta="${b.dataset.delta}"]:not(:disabled)`,
          ) || items.querySelector(`[data-qty="${i}"][data-delta="10"]`)
        )?.focus({ preventScroll: true });
        bagStatus(
          `${shortName(bag[i])}: ${qty} teabags, ${rm(itemPrice(bag[i]))}.`,
        );
      }),
  );
  items.querySelectorAll("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(b.dataset.remove),
          [gone] = bag.splice(i, 1);
        if (!saveBag()) toast(bagNotKept);
        bagChanged();
        pausePresses();
        // Keep the keyboard in the bag: on the next tea's Remove, else the
        // one before, else the bag's heading.
        const removes = items.querySelectorAll("[data-remove]");
        if (removes.length) removes[Math.min(i, removes.length - 1)].focus();
        else toBagTitle();
        bagStatus(`${shortName(gone)} removed.`);
      }),
  );
}
const content = {
  home,
  flower: () => collection("flower"),
  fruit: () => collection("fruit"),
  product,
  builder,
  pricing,
  discover,
  aroma: () => upcoming("aroma"),
  gifts: () => upcoming("gifts"),
  subscriptions,
  about,
  checkout,
  policies,
  notfound: notFound,
};
// A page's full markup: skip link, header, the page's content and footer.
function pageMarkup() {
  return (
    '<a class="skip-link" href="#main-content">Skip to content</a>' +
    header() +
    `<main id="main-content" tabindex="-1">${(content[page] || home)()}</main>` +
    footer()
  );
}
/* prepare-site: page content ends here */
// scripts/prepare-site.mjs saves this same markup into every page's HTML, so the
// browser only draws it when it's missing (a page that hasn't been rebuilt yet).
// Drawing it a second time would replace the page as it appears, which breaks
// the page transitions.
if (!document.getElementById("main-content"))
  document.body.innerHTML = pageMarkup();
document.querySelectorAll('img[src*="assets/clean/"]').forEach((img) => {
  img.width = 1086;
  img.height = 1448;
  img.decoding = "async";
});
// A tea card's photo still on its way fades in when it arrives, on a soft
// ground (enhancements.css), instead of popping into an empty white frame.
if (!reduced.matches)
  document.querySelectorAll(".product-image img").forEach((img) => {
    // Only a photo not yet begun: one already drawing stays as it is.
    if (img.complete || img.naturalWidth) return;
    img.classList.add("arriving");
    const done = () => img.classList.remove("arriving");
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
  });
updateBag();
// The saved pages carry the year they were first published; from the next New
// Year on, the footer shows the current one.
{
  const shown = $("#year"),
    year = new Date().getFullYear();
  if (shown && year > Number(shown.textContent)) shown.textContent = year;
}
// The not-found page reads every address from the site's own folder (its
// <base>, see prepare-site.mjs), so "#main-content" would lead to Home: links
// to a place on the page, like "Skip to content", stay on it.
if (page === "notfound")
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    const target =
      link && document.getElementById(link.getAttribute("href").slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView();
    target.focus();
  });
// Noted before the press reaches the button itself, for toast().
document.addEventListener(
  "click",
  (e) => (lastPressed = e.target.closest?.("button, a") || null),
  true,
);
document.querySelectorAll("[data-add]").forEach(
  (b) =>
    (b.onclick = () => {
      const t = teas.find((t) => t.id === b.dataset.add);
      if (t) addItem(t.name);
    }),
);
if ($("#product-add"))
  $("#product-add").onclick = () => {
    const t = teas.find((t) => t.id === $("#product-add").dataset.id);
    if (t) addItem(t.name, Number($("#product-qty").value));
  };
const menu = $("#menu"),
  menuPanel = $("#mobile-menu");
function toggleMenu(open, refocus = true) {
  menuPanel.classList.toggle("open", open);
  menuPanel.inert = !open;
  menu.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("menu-is-open", open);
  document.body.style.overflow = open ? "hidden" : "";
  for (const el of [
    $(".site-header"),
    $("main"),
    $(".site-footer"),
    $("#whatsapp-toggle"),
    $(".skip-link"),
  ])
    if (el) el.inert = open;
  if (open) {
    if (!$("#whatsapp-panel").classList.contains("hidden"))
      toggleWhatsApp(false);
    requestAnimationFrame(() => $("#menu-close").focus());
  } else if (refocus) menu.focus();
}
menu.onclick = () => toggleMenu(true);
$("#menu-close").onclick = () => toggleMenu(false);
menuPanel.addEventListener("transitionend", (e) => {
  if (
    e.target === menuPanel &&
    e.propertyName === "opacity" &&
    menuPanel.classList.contains("open")
  )
    $("#menu-close").focus();
});
document.addEventListener("keydown", (e) => {
  if (!menuPanel.classList.contains("open")) return;
  if (e.key === "Escape") toggleMenu(false);
  if (e.key === "Tab") {
    const all = [...menuPanel.querySelectorAll("button,a,summary")].filter(
      (el) => el.getClientRects().length && !el.disabled,
    );
    const index = all.indexOf(document.activeElement);
    if (e.shiftKey && index <= 0) {
      e.preventDefault();
      all[all.length - 1].focus();
    } else if (!e.shiftKey && (index < 0 || index === all.length - 1)) {
      e.preventDefault();
      all[0].focus();
    }
  }
});
matchMedia("(min-width: 751px)").addEventListener("change", (e) => {
  if (e.matches && menuPanel.classList.contains("open")) toggleMenu(false);
});
if (page === "builder") {
  const shared = sharedBlend();
  if (shared) {
    Object.assign(blend, shared);
    previewTitle("A BLEND SHARED WITH YOU");
  }
  renderBuilder();
  // The slim bar shows from when the preview has scrolled off the top until
  // "Your creation" comes up, which lists the blend in full.
  const bar = $(".blend-bar");
  if (bar) {
    const spot = (selector) => $(selector).getBoundingClientRect(),
      settleBar = () =>
        bar.classList.toggle(
          "show",
          spot(".blend-preview").bottom < 70 &&
            spot(".builder-summary").top > innerHeight * 0.55,
        );
    settleBar();
    addEventListener("scroll", settleBar, { passive: true });
    addEventListener("resize", settleBar);
  }
  setTimeout(
    () => ingredients.forEach((i) => (new Image().src = i.photo)),
    1200,
  );
  renderSavedBlends();
  $("#blend-name").oninput = (e) => {
    blend.name = e.target.value;
    renderBlendPreview();
  };
  $("#blend-qty").onchange = (e) => {
    blend.qty = Number(e.target.value);
    renderSummary();
  };
  // Coming back to the page, the browser may fill in the name and quantity by
  // itself: the blend must follow what the boxes show.
  addEventListener("pageshow", () => {
    blend.name = $("#blend-name").value;
    blend.qty = Number($("#blend-qty").value);
    renderSummary();
  });
  $("#blend-save").onclick = () => {
    const c = calculate();
    if (c.errors.length) return;
    try {
      // Saved blends that can't be read are replaced, not left to block saving.
      const saved = savedBlends(),
        // The same name and recipe saved again only updates its quantity.
        same = saved.find(
          (i) =>
            i.name === blendName() &&
            Object.keys({ ...i.recipe, ...c.p }).every(
              (id) => (i.recipe[id] || 0) === (c.p[id] || 0),
            ),
        );
      if (same) same.qty = blend.qty;
      else
        saved.push({
          name: blendName(),
          qty: blend.qty,
          recipe: c.p,
          selection: { base: blend.base, main: blend.main, side: blend.side },
        });
      localStorage.setItem("teasire_saved", JSON.stringify(saved));
      renderSavedBlends();
      toast("Blend saved. Find it under Your saved blends.");
    } catch {
      toast("This browser couldn’t save this blend.");
    }
  };
  $("#blend-request").onclick = () => {
    const c = calculate();
    if (c.errors.length) return;
    const description = Object.entries(c.p)
      .filter(([, v]) => v > 0)
      .map(
        ([id, v]) =>
          (ingredients.find((i) => i.id === id)?.name || id) + " " + v + "%",
      )
      .join(", ");
    addItem(blendName() + " — " + description, blend.qty, {
      recipe: c.p,
    });
  };
}
// Discover: choose a mood, then spin its wheel (the button, or the wheel itself).
// The wheel slows to a stop on a tea, which goes straight into the bag, and a
// card pops up to introduce it, with Undo to take it out again. The pointer
// flicks as each slice passes it. Visitors who prefer less motion see where it
// stops straight away.
if (page === "discover") {
  let disc = $(".wheel-disc"),
    leaving = null, // the last mood's wheel, fading out under the new one
    mood = moods[0],
    angle = 0, // how far the wheel has turned, in degrees clockwise
    spinning = false,
    closing = null, // the card's closing animation, while it plays
    chosen = null; // the last spin's tea, and whether it's still in the bag
  const wheel = $(".wheel"),
    pointer = $(".wheel-pointer"),
    spinButton = $("#wheel-spin"),
    dialog = $("#spin-dialog"),
    spinLabel = (text) => `${text} <span aria-hidden="true">↻</span>`,
    // Things glide to a stop. The spin builds up speed for a moment, then
    // slows down gently over several seconds.
    easeOut = "cubic-bezier(0.22, 1, 0.36, 1)",
    spinCurve = [0.2, 0.35, 0.1, 1],
    flickCurve = [0.25, 1.6, 0.5, 1];
  // Once the wheel stops, turn the names now on its lower half the right way
  // up (and those now on top back), fading them in at their new angle.
  function uprightNames() {
    const svg = disc.querySelector("svg"),
      { a, outer, inner, size } = svg.dataset;
    disc.querySelectorAll(".wheel-label").forEach((label) => {
      const i = Number(label.dataset.slice),
        flip = upsideDown(i * a + angle);
      if (label.dataset.flip === (flip ? "1" : "0")) return;
      label.dataset.flip = flip ? "1" : "0";
      label.setAttribute(
        "transform",
        `rotate(${(i * a + (flip ? 180 : 0)).toFixed(2)})`,
      );
      const texts = label.querySelectorAll("text");
      texts.forEach((text, l) =>
        text.setAttribute(
          "y",
          nameY(l, texts.length, flip, +outer, +inner, +size),
        ),
      );
      if (!reduced.matches)
        label.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 450,
          easing: easeOut,
        });
    });
  }
  // Where a cubic-bezier with handles `h1` and `h2` (its x or its y) has got to,
  // `s` of the way along it; and how far along it gets to `value`, by halving.
  const along = (h1, h2, s) =>
      3 * (1 - s) ** 2 * s * h1 + 3 * (1 - s) * s ** 2 * h2 + s ** 3,
    reach = (h1, h2, value) => {
      let low = 0,
        high = 1;
      for (let i = 0; i < 20; i++) {
        const s = (low + high) / 2;
        if (along(h1, h2, s) < value) low = s;
        else high = s;
      }
      return high;
    };
  // The pointer's part of a spin: it flicks as each slice's edge passes it. The
  // wheel's path is known from the start, so all the flicks are worked out then
  // and handed over as one animation, which the browser runs on its own too.
  // (Checking the wheel's angle as it turns kept a phone busy all the while.)
  function flickPointer(from, to, a, duration) {
    const [x1, y1, x2, y2] = spinCurve,
      [u1, v1, u2, v2] = flickCurve,
      length = 180 / duration,
      passes = [], // when each edge goes by, as a part of the spin's time
      frames = [{ offset: 0, transform: "none" }];
    for (let e = (Math.floor(from / a + 0.5) + 0.5) * a; e < to; e += a)
      passes.push(along(x1, x2, reach(y1, y2, (e - from) / (to - from))));
    passes.forEach((at, i) => {
      // While the wheel is fast the next edge cuts a flick short: only the first
      // part of its curve is played, which is a cubic-bezier of its own.
      const end = Math.min(at + length, passes[i + 1] ?? 1),
        s = reach(u1, u2, (end - at) / length),
        [w, h] = [along(u1, u2, s), along(v1, v2, s)],
        second = (h1, h2) => 2 * (1 - s) * s * h1 + s ** 2 * h2;
      frames.push(
        { offset: at, transform: "none" },
        {
          offset: at,
          transform: "rotate(-24deg)",
          easing: `cubic-bezier(${[(s * u1) / w, (s * v1) / h, second(u1, u2) / w, second(v1, v2) / h]})`,
        },
        { offset: end, transform: `rotate(${(24 * (h - 1)).toFixed(3)}deg)` },
      );
    });
    pointer.animate([...frames, { offset: 1, transform: "none" }], duration);
  }
  // While the wheel turns, the moods and the spin button wait (they stay
  // focusable, so keyboard users keep their place).
  function setSpinning(on) {
    spinning = on;
    $(".discover").classList.toggle("is-spinning", on);
    for (const b of document.querySelectorAll("#wheel-spin, [data-mood]"))
      if (on) b.setAttribute("aria-disabled", "true");
      else b.removeAttribute("aria-disabled");
  }
  // The wheel turns as an animation the browser runs on its own, so it stays
  // smooth however busy the page is.
  function spin() {
    if (spinning) return;
    const slices = wheelSlices(moodTeas(mood)),
      n = slices.length,
      a = 360 / n,
      pick = Math.floor(Math.random() * n),
      t = slices[pick],
      // Somewhere inside the chosen slice, never on its edge.
      spot = (pick - 0.35 + Math.random() * 0.7) * a,
      from = angle,
      // Spinning again is quicker: the wheel has already had its moment.
      again = chosen !== null,
      least = from + (reduced.matches ? 0 : (again ? 3 : 4) * 360),
      to = least + ((((-spot - least) % 360) + 360) % 360),
      mark = disc.querySelector(".wheel-mark");
    setSpinning(true);
    spinButton.textContent = "Spinning…";
    $("#wheel-status").textContent = "Spinning…";
    mark.classList.remove("on");
    disc.querySelector(".wheel-label.won")?.classList.remove("won");
    // Fetch the chosen tea's photo while the wheel turns, so the card that
    // pops up shows it straight away.
    const img = new Image();
    img.sizes = photoSizes.large;
    img.srcset = photoSet(t);
    img.src = photo(t);
    img.decode().catch(() => {});
    if (reduced.matches) return land(t, pick, a, mark, to);
    const duration = again
        ? 3600 + Math.random() * 400
        : 5600 + Math.random() * 700,
      turning = disc.animate(
        [
          { transform: `rotate(${from}deg)` },
          { transform: `rotate(${to}deg)` },
        ],
        { duration, easing: `cubic-bezier(${spinCurve})`, fill: "forwards" },
      );
    flickPointer(from, to, a, duration);
    turning.onfinish = () => {
      disc.style.transform = `rotate(${to % 360}deg)`;
      turning.cancel();
      land(t, pick, a, mark, to, again);
    };
  }
  function land(t, pick, a, mark, to, again = false) {
    angle = to % 360;
    disc.style.transform = `rotate(${angle}deg)`;
    uprightNames();
    mark.setAttribute("transform", `rotate(${pick * a})`);
    mark.classList.add("on");
    disc
      .querySelector(`.wheel-label[data-slice="${pick}"]`)
      .classList.add("won");
    // addItem: true once in the bag, false if the browser won't keep it, null
    // if the bag already holds the most of this tea it takes.
    // Where the card can't open (Safari before 15.4), a message says it instead.
    const added = addItem(
      t.name,
      10,
      {},
      dialog.showModal ? "" : t.name + " added",
    );
    chosen = {
      t,
      inBag: added !== null,
      kept: added !== false,
      full: added === null,
    };
    spinButton.innerHTML = spinLabel("Spin again");
    $("#wheel-status").textContent =
      `The wheel chose ${teaAlt(t)}. ` +
      (chosen.full
        ? tooMany
        : chosen.kept
          ? "10 teabags are in your bag."
          : bagNotKept);
    // Let the stop be seen, then introduce the tea. The wheel stays locked until
    // then, so an impatient second tap doesn't spin again and add another tea.
    setTimeout(
      () => {
        setSpinning(false);
        showChosen();
      },
      reduced.matches ? 0 : again ? 450 : 700,
    );
  }
  function showChosen() {
    if (!dialog.showModal) return;
    const { t } = chosen;
    dialog.innerHTML = `<button class="plain spin-close" type="button" id="spin-close" aria-label="Close">✕</button><img ${photoAttrs(t, "large")} alt="${teaAlt(t)}" width="1086" height="1448"><div class="spin-body"><span class="eyebrow">THE WHEEL CHOSE</span><h2 id="spin-name" tabindex="-1" autofocus>${t.name}</h2>${t.line ? `<p class="tea-line">${t.line}</p>` : ""}<p class="tea-blend">${blendLine(t.blend)}</p><p class="tea-notes">${t.notes}</p><p class="spin-intro">${t.description}</p><p class="spin-bag"><span id="spin-bag-text" role="status"></span><button class="plain spin-undo" type="button" id="spin-undo"></button></p><div class="spin-actions"><a class="button" href="checkout.html">Go to your bag <span>↗</span></a><button class="button secondary" type="button" id="spin-again">${spinLabel("Spin again")}</button></div><a class="link" href="${productUrl(t.id)}">More about ${t.name} ↗</a></div>`;
    showInBag();
    $("#spin-close").onclick = closeCard;
    $("#spin-undo").onclick = () => {
      if (chosen.inBag) takeOut(chosen.t.name);
      else {
        const added = addItem(chosen.t.name, 10, {}, "");
        chosen.full = added === null;
        if (chosen.full) return showInBag();
        chosen.kept = added;
      }
      chosen.inBag = !chosen.inBag;
      showInBag();
    };
    $("#spin-again").onclick = () => {
      closeCard();
      spin();
    };
    if (!dialog.open) dialog.showModal();
    if (!reduced.matches) {
      dialog.animate(
        [
          { opacity: 0, transform: "translateY(24px) scale(0.97)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 520, easing: easeOut },
      );
      try {
        dialog.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 420,
          pseudoElement: "::backdrop",
        });
      } catch {}
    }
  }
  // The card fades away rather than vanishing.
  function closeCard() {
    if (!dialog.open || closing) return;
    if (reduced.matches) return dialog.close();
    // From wherever its opening has got to.
    const { opacity, transform } = getComputedStyle(dialog);
    const card = dialog.animate(
      [
        { opacity, transform },
        { opacity: 0, transform: "translateY(12px) scale(0.98)" },
      ],
      { duration: 220, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" },
    );
    let veil = null;
    try {
      veil = dialog.animate([{ opacity }, { opacity: 0 }], {
        duration: 220,
        pseudoElement: "::backdrop",
        fill: "forwards",
      });
    } catch {}
    closing = card;
    card.onfinish = () => {
      dialog.close();
      card.cancel();
      veil?.cancel();
      closing = null;
    };
  }
  // Back to this page: the bag may have changed since the card said so.
  addEventListener("pageshow", (e) => {
    if (!e.persisted || !chosen || !dialog.open) return;
    refreshBag();
    if (chosen.kept && !chosen.full)
      chosen.inBag = bag.some((i) => i.name === chosen.t.name);
    showInBag();
  });
  function showInBag() {
    $("#spin-bag-text").textContent = chosen.full
      ? tooMany
      : !chosen.kept
        ? bagNotKept
        : chosen.inBag
          ? "✓ 10 teabags added"
          : "Taken out of your bag.";
    $("#spin-undo").textContent = chosen.inBag ? "Undo" : "Add it back";
    $("#spin-undo").hidden = !chosen.kept || chosen.full;
  }
  // Esc, and a tap on the dimmed page around the card, close it too.
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeCard();
  });
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) closeCard();
  });
  // A new mood's wheel fades in over the last one as it fades out.
  document.querySelectorAll("[data-mood]").forEach(
    (b) =>
      (b.onclick = () => {
        const next = moods.find((m) => m.id === b.dataset.mood);
        if (spinning || !next || next === mood) return;
        mood = next;
        document
          .querySelectorAll("[data-mood]")
          .forEach((m) => m.setAttribute("aria-pressed", String(m === b)));
        $("#mood-line").textContent = moodLine(mood);
        const holder = document.createElement("div");
        holder.innerHTML = wheelDisc(moodTeas(mood));
        const fresh = holder.firstElementChild,
          old = disc;
        leaving?.remove();
        disc = fresh;
        angle = 0;
        if (reduced.matches) return old.replaceWith(fresh);
        old.after(fresh);
        leaving = old;
        old.animate(
          [{ opacity: getComputedStyle(old).opacity }, { opacity: 0 }],
          {
            duration: 420,
            easing: "ease-out",
            fill: "forwards",
          },
        ).onfinish = () => {
          old.remove();
          if (leaving === old) leaving = null;
        };
        fresh.animate(
          [
            { opacity: 0, transform: "rotate(-24deg) scale(0.94)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 680, easing: easeOut },
        );
      }),
  );
  spinButton.onclick = spin;
  wheel.addEventListener("click", spin);
}
// What the customer has typed under "Your details" is kept in this browser tab
// (sessionStorage) until it closes, so going to add another tea doesn't lose it
// (the privacy notice says so).
const detailBoxes = ["name", "email", "phone", "delivery", "address", "notes"];
function keepDetails() {
  try {
    sessionStorage.setItem(
      "teasire-details",
      JSON.stringify(
        Object.fromEntries(
          detailBoxes.map((id) => [id, $("#customer-" + id).value]),
        ),
      ),
    );
  } catch {}
}
function fillDetails() {
  try {
    const kept = JSON.parse(sessionStorage.getItem("teasire-details")) || {};
    for (const id of detailBoxes) {
      const box = $("#customer-" + id);
      if (!box.value && typeof kept[id] === "string") box.value = kept[id];
    }
  } catch {}
}
if (page === "checkout") {
  // A copy of the bag page saved before the note about a sent order existed (one
  // a browser kept across an update of the site) is drawn again from this
  // script, so the page and the script match. Drawn here it has no payment
  // details, so the footer's mark goes too: they are then fetched, further down.
  if (!$("#sent-note")) {
    $("#main-content").innerHTML = checkout();
    $(".site-footer")?.removeAttribute("data-business");
  }
  fillDetails();
  // The note about a tea no longer sold shows on this visit only.
  try {
    if (sessionStorage.getItem("teasire-gone")) teaGone = true;
    sessionStorage.removeItem("teasire-gone");
  } catch {}
  if (teaGone) saveBag();
  renderCart();
  // On wide screens the bag stays in view beside the form and the steps
  // (enhancements.css). One taller than the screen moves with the page until
  // its other end shows, so its total and links can be reached.
  {
    const panel = $(".checkout-layout > aside"),
      root = document.documentElement,
      // Where its top is now, and where it is once its lower end shows.
      top = () => parseFloat(panel.style.top || 30),
      lowest = () => Math.min(30, innerHeight - panel.offsetHeight - 30),
      place = (y) => (panel.style.top = y + "px");
    let lastY = scrollY,
      height = root.scrollHeight;
    addEventListener(
      "scroll",
      () => {
        const end = lowest(),
          // Not when the page itself grew or shrank: a button just pressed in
          // the bag stays under the pointer.
          move = root.scrollHeight === height ? scrollY - lastY : 0;
        lastY = scrollY;
        height = root.scrollHeight;
        place(
          top() < end
            ? Math.min(end, top() + Math.abs(move))
            : Math.min(30, Math.max(end, top() - move)),
        );
      },
      { passive: true },
    );
    // A window made taller shows more of it straight away.
    addEventListener("resize", () => place(Math.max(lowest(), top())));
  }
  $("#customer-delivery").addEventListener("change", renderTotals);
  // Coming back to the page, the browser may fill the form in again by
  // itself, the location included: the totals must follow.
  addEventListener("pageshow", renderTotals);
  $("#checkout-totals").addEventListener("click", (e) => {
    if (!e.target.closest('a[href="#customer-delivery"]')) return;
    e.preventDefault();
    const chooser = $("#customer-delivery");
    chooser.scrollIntoView({
      behavior: reduced.matches ? "instant" : "smooth",
      block: "center",
    });
    chooser.focus({ preventScroll: true });
  });
  // The form says what a box still needs itself, in words under the box, until
  // that box is changed. The browser's own message can't be relied on: with the
  // page still moving to a box further up, Chrome never shows it.
  $("#order-form").noValidate = true;
  const sayUnder = (box, words) => {
    box.parentElement.querySelector(".box-note")?.remove();
    if (words) {
      const note = document.createElement("span");
      note.className = "box-note";
      note.textContent = words;
      box.after(note);
      box.setAttribute("aria-invalid", "true");
    } else box.removeAttribute("aria-invalid");
  };
  ["input", "change"].forEach((type) =>
    $("#order-form").addEventListener(type, (e) => {
      const place = $("#customer-delivery");
      sayUnder(e.target, "");
      // The note about a postcode elsewhere stands under the location.
      if (e.target.id === "customer-address" && place.value)
        holdStill(e.target, () => sayUnder(place, ""));
      invalidateOrder();
      keepDetails();
    }),
  );
  // The QR waits inside its closed card. Fetch it once the customer starts on
  // their details, so it is there even if the signal drops by the time they
  // pay; and if it failed to arrive, fetch it again when the connection is back.
  const qr = $("#tng-qr");
  $("#order-form").addEventListener("focusin", () => (qr.loading = "eager"), {
    once: true,
  });
  addEventListener("online", () => {
    const src = qr.getAttribute("src");
    if (src && qr.complete && !qr.naturalWidth) {
      qr.removeAttribute("src");
      qr.src = src;
    }
  });
  $("#order-form").onsubmit = (e) => {
    e.preventDefault();
    // Leave the box being typed in first, so its last "change" can't withdraw
    // the order prepared below.
    document.activeElement?.blur?.();
    $("#order-changed").textContent = "";
    if (!bag.length) return;
    const [name, email, phone, place, address] = detailBoxes.map((id) =>
      $("#customer-" + id),
    );
    // A pasted number may carry invisible marks, or dots, slashes and long
    // dashes: tidy those first.
    phone.value = phone.value
      .replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "")
      .replace(/[\u2010-\u2015\u2212./]/g, "-")
      .trim();
    const digits = phone.value.replace(/\D/g, "").length,
      // The courier needs a postcode: five digits on their own, but not those
      // of "Lot 12345". The last comes first here, as it follows the street.
      codes = address.value
        .replace(/\b(lot|no|pt)\b[ .:#-]*\d+/gi, "")
        .split(/\D+/)
        .filter((n) => n.length === 5)
        .reverse(),
      zones = codes.map(postcodeZone),
      other = zones.findIndex(Boolean);
    // What each box still needs, in the order they stand; nothing if it's right.
    const needs = [
      [name, !name.value.trim() && "Please enter your full name."],
      [
        email,
        email.validity.valueMissing
          ? "Please enter your email address."
          : email.validity.typeMismatch &&
            `Please check this email address${email.required ? "" : ", or leave the box empty"}.`,
      ],
      // A WhatsApp number: 9 to 15 digits, with spaces, dashes, brackets or a
      // leading + allowed between them.
      [
        phone,
        (!/^\+?[\d\s()-]+$/.test(phone.value) || digits < 9 || digits > 15) &&
          "Please enter a phone number we can reach on WhatsApp, such as 012-\u2060345\u00a06789.",
      ],
      // The postcode and the chosen location must agree, as each location has
      // its own delivery fee. With more than one number of five digits in the
      // address, one that fits is enough.
      [
        place,
        orderTotals().total === null
          ? "Please choose your delivery location."
          : other >= 0 &&
            !zones.includes(place.value) &&
            `Postcode ${codes[other]} is in ${zones[other]}. Please change the delivery location, or correct the postcode.`,
      ],
      [
        address,
        address.value.trim()
          ? !codes.length && "Please include your 5-digit postcode."
          : "Please enter your delivery address.",
      ],
    ];
    needs.forEach(([box, words]) => sayUnder(box, words));
    const [first] = needs.find(([, words]) => words) || [];
    if (first) {
      // At the top of the screen, clear of a phone's keyboard.
      first.parentElement.scrollIntoView({
        behavior: reduced.matches ? "instant" : "smooth",
        block: "start",
      });
      first.focus({ preventScroll: true });
      return;
    }
    keepDetails();
    showOrder(orderMessage());
    // Back from paying online, the address still names that payment. It was for
    // the order before: without it, a reload shows this one (restoreOrder).
    if (location.search.includes("billplz"))
      history.replaceState(history.state, "", location.pathname);
    // The order's number and amount come to the top of the screen, with the
    // steps under them; focus goes there too, so it is read out.
    $("#order-review").scrollIntoView({
      behavior: reduced.matches ? "instant" : "smooth",
      block: "start",
    });
    $("#order-review").focus({ preventScroll: true });
  };
  // The order is on its way to WhatsApp: note its teas (see lastOrder), and
  // offer to empty the bag once it's sent and paid.
  const noteSending = () => {
    if (!whatsappOrder) return;
    keepOrder({ ref: whatsappOrder, at: Date.now(), items: bag });
    // On phones the note about an earlier order goes from above these steps.
    holdStill($(".order-steps"), showSent);
  };
  $("#send-request").addEventListener("click", noteSending);
  // The middle mouse button opens the link too.
  $("#send-request").addEventListener("auxclick", (e) => {
    if (e.button === 1) noteSending();
  });
  $("#empty-bag").onclick = finishOrder;
  $("#take-out-order").onclick = takeOutOrder;
  $("#copy-amount").onclick = async () => {
    const amount = orderTotals().total;
    if (amount === null) return;
    try {
      await navigator.clipboard.writeText(amount.toFixed(2));
      toast("Amount copied: " + amount.toFixed(2));
    } catch {
      // No clipboard here: select the figure (without "RM") so it can be
      // copied by hand.
      const box = $("#pay-amount");
      box.textContent = "RM" + amount.toFixed(2);
      const text = box.firstChild,
        range = document.createRange();
      range.setStart(text, text.data.startsWith("RM") ? 2 : 0);
      range.setEnd(text, text.data.length);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      toast("The amount is selected, ready to copy.");
    }
  };
  $("#pay-online").onclick = payOnline;
  $("#copy-request").onclick = async () => {
    noteSending();
    try {
      await navigator.clipboard.writeText($("#request-text").value);
      $("#copy-status").textContent = businessPhone
        ? "Copied. Paste it into a WhatsApp chat with Teasire, " +
          phoneText(businessPhone) +
          "."
        : "Copied. You can now send your order to Teasire.";
    } catch {
      // No clipboard here: open the message and select it to copy by hand.
      $(".order-message").open = true;
      $("#request-text").select();
      $("#copy-status").textContent = "Select and copy the message below.";
    }
  };
}
if ("IntersectionObserver" in window && !reduced.matches) {
  // Things coming into view together arrive one after another.
  const observer = new IntersectionObserver(
    (entries) =>
      entries
        .filter((e) => e.isIntersecting)
        .forEach((e, i) => {
          const el = e.target;
          el.style.transitionDelay = Math.min(i, 3) * 60 + "ms";
          el.classList.add("visible");
          el.addEventListener(
            "transitionend",
            () => (el.style.transitionDelay = ""),
            { once: true },
          );
          observer.unobserve(el);
        }),
    // Starts just before a card scrolls into view, so it's there in time.
    { rootMargin: "0px 0px 40px 0px" },
  );
  document.querySelectorAll(".product,.split>*,.cta>*").forEach((el) => {
    // A card catching a tea photo from the last page (transitions.js) stays put.
    if (el.querySelector("[data-vt]")) return;
    if (el.getBoundingClientRect().top > innerHeight) {
      el.classList.add("will-reveal");
      observer.observe(el);
    }
  });
}
// Start fetching a tea's big photo as soon as its card is pointed at, touched or
// focused, so it's ready when the photo flies into the tea's page.
const warmed = new Set();
function warmPhoto(e) {
  const href = e.target.closest?.(".product a[href]")?.getAttribute("href");
  const t = href && teas.find((tea) => productUrl(tea.id) === href);
  if (!t || warmed.has(t.id)) return;
  warmed.add(t.id);
  const img = new Image();
  img.sizes = photoSizes.large;
  img.srcset = photoSet(t);
  img.src = photo(t);
}
["pointerover", "touchstart", "focusin"].forEach((type) =>
  document.addEventListener(type, warmPhoto, { passive: true }),
);
// The line at the top of the page that shows how far down it is. Newer browsers
// move it by themselves (site.css), but not for visitors who prefer less motion:
// for them every CSS animation is off.
const lineMovesItself = CSS.supports("animation-timeline", "scroll()");
let frameQueued = false;
function frame() {
  frameQueued = false;
  const total = document.documentElement.scrollHeight - innerHeight;
  $(".progress").style.transform = `scaleX(${total > 0 ? scrollY / total : 0})`;
}
function requestFrame() {
  if (frameQueued || (lineMovesItself && !reduced.matches)) return;
  frameQueued = true;
  requestAnimationFrame(frame);
}
addEventListener("scroll", requestFrame, { passive: true });
addEventListener("resize", requestFrame);
reduced.addEventListener("change", requestFrame);
frame();

if (location.hash) {
  requestAnimationFrame(() => {
    // A mangled link (e.g. "#%") can't be decoded: look for it as written.
    let id = location.hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {}
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "instant" });
  });
}

document.querySelectorAll(".signature-menu").forEach((menu) => {
  menu.addEventListener("toggle", () => {
    if (menu.open)
      document.querySelectorAll(".signature-menu").forEach((other) => {
        if (other !== menu) other.open = false;
      });
  });
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
});
// The header's menu floats over the page: it closes when Tab moves on from it.
// (Not the phone menu's or the footer's, where closing would move the links
// below just as one is pressed.)
$(".site-nav .signature-menu")?.addEventListener("focusout", (e) => {
  const menu = e.currentTarget;
  if (e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false;
});
document.addEventListener("click", (e) => {
  document.querySelectorAll(".signature-menu[open]").forEach((menu) => {
    if (!menu.contains(e.target)) menu.open = false;
  });
});

// The Home films start by themselves unless the visitor prefers less motion or
// has asked their phone to save data; tapping a film plays it either way.
const keepStill = () =>
  reduced.matches || navigator.connection?.saveData === true;

// Home film: plays once, silently, while in view and holds on the finished glass.
// The film has no sound track.
// Tapping the film (or Enter/Space when it has focus) plays or pauses it.
const teaFilm = document.querySelector("#tea-film");
if (teaFilm) {
  // The page asks for none of the film; visitors who prefer less motion, or are
  // saving data, see the warm poster and never download the film unless they
  // tap play.
  if (!keepStill()) teaFilm.preload = "metadata";
  else teaFilm.parentElement.classList.add("no-autoplay");
  let manuallyPaused = false,
    visible = false;
  const playFilm = () => {
    teaFilm.muted = true;
    // A browser that won't start films by itself (iPhones in Low Power Mode)
    // keeps the warm mid-pour still, not the empty glass the film opens on.
    teaFilm.play().catch((e) => {
      if (e.name !== "NotAllowedError") return;
      // The warm still is fetched first and shown once it has arrived, so the
      // film's first frame never gives way to an empty one while it downloads.
      const frame = teaFilm.parentElement,
        still = new Image();
      still.onload = () => {
        if (teaFilm.paused && !frame.classList.contains("is-playing"))
          frame.classList.add("no-autoplay");
      };
      still.src = "assets/teasire-pouring-poster.jpg";
    });
  };
  function tapFilm() {
    if (teaFilm.paused || teaFilm.ended) {
      manuallyPaused = false;
      playFilm();
    } else {
      manuallyPaused = true;
      teaFilm.pause();
    }
  }
  // Its still stays underneath and the film fades in over it once it plays
  // (enhancements.css), so the start of the pour doesn't cut in. If it was held
  // on the warm still, the film's first frame takes its place as it starts.
  teaFilm.addEventListener("playing", () => {
    teaFilm.parentElement.classList.remove("no-autoplay");
    teaFilm.parentElement.classList.add("is-playing");
  });
  teaFilm.addEventListener("click", tapFilm);
  teaFilm.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      tapFilm();
    }
  });
  const filmObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        visible = entry.isIntersecting;
        if (
          visible &&
          !document.hidden &&
          !keepStill() &&
          !manuallyPaused &&
          !teaFilm.ended
        )
          playFilm();
        else if (!visible) teaFilm.pause();
      }
    },
    { threshold: 0.35 },
  );
  filmObserver.observe(teaFilm);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) teaFilm.pause();
    else if (visible && !keepStill() && !manuallyPaused && !teaFilm.ended)
      playFilm();
  });
  reduced.addEventListener("change", () => {
    if (keepStill()) teaFilm.pause();
    else if (visible && !manuallyPaused && !teaFilm.ended) playFilm();
  });
}

// Home story film: osmanthus blossoms drift down into a glass of tea, in a
// silent loop while it is on screen. A still of the film's first frame stays
// underneath and the film fades in over it once it plays, so the change can't
// be seen. It only downloads once it plays. Visitors who prefer less motion keep
// the still unless they choose to play it.
// Tapping the film (or Enter/Space when it has focus) plays or pauses it.
const storyFilm = document.querySelector("#story-film");
if (storyFilm) {
  let manuallyPaused = false,
    visible = false;
  const playStory = () => storyFilm.play().catch(() => {});
  function updateStory() {
    if (visible && !document.hidden && !keepStill() && !manuallyPaused)
      playStory();
    else storyFilm.pause();
  }
  storyFilm.addEventListener("playing", () =>
    storyFilm.parentElement.classList.add("is-playing"),
  );
  function tapStory() {
    manuallyPaused = !storyFilm.paused;
    if (manuallyPaused) storyFilm.pause();
    else playStory();
  }
  storyFilm.addEventListener("click", tapStory);
  storyFilm.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      tapStory();
    }
  });
  new IntersectionObserver(
    (entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      updateStory();
    },
    { threshold: 0.25 },
  ).observe(storyFilm);
  document.addEventListener("visibilitychange", updateStory);
  reduced.addEventListener("change", updateStory);
}

const waToggle = document.querySelector("#whatsapp-toggle"),
  waPanel = document.querySelector("#whatsapp-panel");
function toggleWhatsApp(open) {
  waPanel.classList.toggle("hidden", !open);
  document.body.classList.toggle("chat-is-open", open);
  waToggle.setAttribute("aria-expanded", String(open));
  if (open) document.querySelector("#whatsapp-close").focus();
  else waToggle.focus();
}
waToggle.onclick = () => toggleWhatsApp(waPanel.classList.contains("hidden"));
document.querySelector("#whatsapp-close").onclick = () => toggleWhatsApp(false);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !waPanel.classList.contains("hidden"))
    toggleWhatsApp(false);
});

// A WhatsApp order's number, to quote in the chat: like an online order's
// (TS-261105-K7QM) but starting WA. It is worked out from the order itself and
// today's date, so preparing the same order again gives the same number and a
// changed order gets a new one, with no list of orders kept anywhere.
function whatsappRef(order, now = new Date()) {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let hash = 2166136261;
  for (let i = 0; i < order.length; i++)
    hash = Math.imul(hash ^ order.charCodeAt(i), 16777619);
  hash ^= hash >>> 15;
  let code = "";
  for (let i = 0; i < 4; i++) code += letters[(hash >>> (i * 5)) & 31];
  return (
    "WA-" +
    [now.getFullYear() % 100, now.getMonth() + 1, now.getDate()]
      .map((n) => String(n).padStart(2, "0"))
      .join("") +
    "-" +
    code
  );
}
// The number for the order as it now stands. Once an order has been finished
// today, the next one from this browser is a second order, even if it reads the
// same ("Order again"): its number ends in -2, the one after that in -3.
function orderNumber(order) {
  const ref = whatsappRef(order),
    last = lastOrder(),
    today = ref.slice(0, 10); // "WA-261105-"
  if (!last?.ref.startsWith(today)) return ref;
  const n = Number(last.ref.split("-")[3] || 1) + (last.done ? 1 : 0);
  return n > 1 ? ref + "-" + n : ref;
}
// The order as it is sent on WhatsApp, from the bag and the customer's details
// as they stand. showOrder puts its number on top.
function orderMessage() {
  const detail = (id) => $("#customer-" + id).value.trim(),
    { tea, location, delivery, total } = orderTotals(),
    email = detail("email"),
    notes = detail("notes");
  return (
    "Hello Teasire! I would like to order:\n\n" +
    bag
      .map((i) => {
        const t = teas.find((t) => t.name === i.name),
          [title, recipe] = nameParts(i);
        // "Blushing Rose (Green Tea · Rose) · 10 teabags · RM20.00", and a
        // Blend Studio blend as "Sunday (custom blend: Green tea 70%, …)".
        return (
          title +
          (t ? ` (${t.blend})` : recipe ? ` (custom blend: ${recipe})` : "") +
          " · " +
          i.qty +
          " teabags · " +
          rm(itemPrice(i))
        );
      })
      .join("\n") +
    "\n\nSubtotal: " +
    rm(tea) +
    "\nDelivery to " +
    location +
    ": " +
    (delivery ? rm(delivery) : "free") +
    "\nTotal: " +
    rm(total) +
    "\n\nName: " +
    detail("name") +
    (email ? "\nEmail: " + email : "") +
    "\nPhone: " +
    detail("phone") +
    "\nAddress: " +
    detail("address") +
    (notes ? "\nNotes: " + notes : "") +
    (qrReady
      ? "\n\nI’ll pay " +
        rm(total) +
        " by DuitNow QR and send the receipt here. Thank you!"
      : "\n\nPlease let me know how to pay. Thank you!")
  );
}
// Show a prepared order: its number and amount, with the steps to send it and
// pay under them. Its number is kept in this tab for restoreOrder.
function showOrder(order) {
  const { total } = orderTotals();
  // The order's number leads the message, so it shows in the chat list too.
  whatsappOrder = orderNumber(order);
  $("#request-text").value = "Teasire order " + whatsappOrder + "\n\n" + order;
  $("#order-ref").textContent = whatsappOrder;
  $("#pay-amount").textContent = rm(total);
  updatePayNote();
  if (qrReady) $(".tng-payment").open = true;
  updateOrderWhatsApp();
  updateReceipt();
  updatePayOnline(total);
  $("#copy-status").textContent = "";
  $("#order-review").classList.remove("hidden");
  $("#order-review").setAttribute(
    "aria-label",
    `Your order${onlineApi ? "" : " " + whatsappOrder} is ready. Amount to pay ${rm(total)}.`,
  );
  showSent();
  try {
    sessionStorage.setItem("teasire-prepared", whatsappOrder);
  } catch {}
}
// A phone short of memory loads this page again when the customer comes back
// from WhatsApp or their bank's app. The order they had prepared in this tab is
// shown again, ready to pay, but only while the bag and the details still make
// the very same order. Not on the way back from paying online, though: there
// showPaymentResult says how the payment went.
function restoreOrder() {
  let ref = null;
  try {
    ref = sessionStorage.getItem("teasire-prepared");
    sessionStorage.removeItem("teasire-prepared");
  } catch {}
  if (
    !ref ||
    !bag.length ||
    orderTotals().total === null ||
    new URLSearchParams(location.search).has("billplz[id]")
  )
    return;
  const order = orderMessage();
  if (orderNumber(order) === ref) showOrder(order);
}
// "Empty my bag": the bag is ready for next time, and the customer is thanked
// at the top of the page.
function finishOrder() {
  const ref = whatsappOrder,
    box = $("#payment-result");
  bag = [];
  saveBag();
  invalidateOrder();
  renderCart();
  box.innerHTML = `<span class="eyebrow">ORDER ${esc(ref)}</span><h3 id="order-thanks" aria-level="2">Thank you.</h3><p>We’ll confirm on WhatsApp once we’ve checked your payment, then send your tracking number there. Your bag is empty, ready for next time.</p>`;
  box.classList.remove("hidden");
  pausePresses();
  box.scrollIntoView({
    behavior: reduced.matches ? "instant" : "smooth",
    block: "center",
  });
  box.focus({ preventScroll: true });
}
// "Take it out": the teas of the order already sent leave the bag. Anything
// added since stays.
function takeOutOrder() {
  const last = lastOrder();
  if (last) {
    keepOrder({ ...last, done: true });
    last.items.forEach((i) => takeOut(i.name, i.qty));
  }
  bagChanged();
  pausePresses();
  toBagTitle();
  bagStatus("That order has been taken out of your bag.");
}
// "Order again": the last order's teas go back in the bag, at today's prices.
function orderAgain() {
  const last = lastOrder();
  refreshBag();
  if (last && !bag.length) {
    keepOrder({ ...last, done: true });
    bag = last.items;
    if (!saveBag()) toast(bagNotKept);
  }
  renderCart();
  // What the top of the page says of the order before, if it still shows.
  $("#payment-result").classList.add("hidden");
  pausePresses();
  toBagTitle();
  bagStatus("Your last order is back in your bag.");
}
// Under a prepared order's amount: how to pay online when that is on, or a
// plain word when the shop's WhatsApp number and QR have not loaded. Step 2
// names the amount only when there is a QR to pay it with.
function updatePayNote() {
  if (!whatsappOrder) return;
  const total = orderTotals().total;
  if (total === null) return;
  $("#step-amount").textContent = qrReady ? rm(total) : "the total";
  $("#next-step").textContent = onlineApi
    ? (onlineTesting
        ? "Online payment is being tested. Please don’t use it for a real order. "
        : "") +
      "Pay " +
      rm(total) +
      " online now, or follow the steps below to order on WhatsApp and pay by DuitNow QR."
    : !businessPhone && !qrReady
      ? "Our WhatsApp and payment details aren’t available just now. Please try again later."
      : "";
}
// The link in the last pay step opens WhatsApp with a line about the receipt,
// naming the order once one is prepared.
function updateReceipt() {
  const link = $("#tng-receipt");
  if (!link) return;
  showLink(
    link,
    businessPhone && waLink(businessPhone, receiptText(whatsappOrder)),
  );
}
function updateOrderWhatsApp() {
  const link = $("#send-request");
  if (!link) return;
  const text = $("#request-text").value;
  showLink(link, businessPhone && text && waLink(businessPhone, text));
}
// Online payment (Billplz, through the payments worker in ../worker).
function updatePayOnline(total) {
  const button = $("#pay-online");
  if (!button) return;
  button.classList.toggle("hidden", !onlineApi || !$("#request-text").value);
  // An order paid online gets its own number from the payment service, so the
  // WhatsApp order's number isn't shown beside Pay online (it still leads the
  // WhatsApp message).
  $(".pay-ref").classList.toggle("hidden", Boolean(onlineApi));
  if (total != null) button.textContent = "Pay " + rm(total) + " online ↗";
}
async function payOnline() {
  const button = $("#pay-online"),
    status = $("#pay-status");
  button.disabled = true;
  status.textContent = "Taking you to Billplz’s secure payment page…";
  // Stop waiting after 20 seconds rather than leaving the customer stuck.
  const timer = new AbortController(),
    timeout = setTimeout(() => timer.abort(), 20000);
  try {
    let r;
    try {
      r = await fetch(onlineApi + "/bills", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: timer.signal,
        body: JSON.stringify({
          items: bag.map((i) => ({ name: i.name, qty: i.qty })),
          customer: {
            name: $("#customer-name").value,
            email: $("#customer-email").value,
            phone: $("#customer-phone").value,
            address: $("#customer-address").value,
            location: $("#customer-delivery").value,
            notes: $("#customer-notes").value,
          },
        }),
      });
    } catch (e) {
      // The browser got no answer from the payment service: no connection, a
      // network or browser extension blocking it, or a copy of the site the
      // service doesn't take orders from. The browser's own wording ("Failed
      // to fetch") means nothing to customers, so it goes to the console.
      console.error("Couldn't reach the payment service:", e);
      throw new Error(
        e.name === "AbortError"
          ? "The payment service took too long to answer, so nothing has been charged. Please try again, or send your order on WhatsApp and pay by DuitNow QR."
          : "We couldn’t reach the payment service, so nothing has been charged. Please check your connection and try again, or send your order on WhatsApp and pay by DuitNow QR.",
      );
    } finally {
      clearTimeout(timeout);
    }
    const bill = await r.json().catch(() => ({}));
    if (!r.ok || !bill.url)
      throw new Error(
        bill.error ||
          "Online payment is unavailable right now. Please pay by DuitNow QR.",
      );
    // The total must match the bag; if not, the price list changed since this page loaded.
    if (Math.abs(bill.total - orderTotals().total) > 0.001)
      throw new Error(
        "Prices have changed. Please reload the page to see the latest total.",
      );
    try {
      localStorage.setItem(
        "teasire-pending-order",
        JSON.stringify({
          billId: bill.billId,
          ref: bill.ref,
          savedAt: Date.now(),
          // Without the WhatsApp order number (an online order has its own)
          // or the closing "how I'll pay" line: this order is paid online.
          text: $("#request-text")
            .value.replace(/^Teasire order WA-[^\n]*\n\n/, "")
            .replace(/\n\n[^\n]*$/, ""),
        }),
      );
    } catch {}
    location.href = bill.url;
  } catch (e) {
    status.textContent = e.message;
    button.disabled = false;
  }
}
// The copy of an order kept while its online payment is under way holds the
// customer's delivery details, so one never completed doesn't stay for good:
// it goes on the first visit after a day (the privacy notice says so).
try {
  const saved = JSON.parse(localStorage.getItem("teasire-pending-order"));
  if (saved && !(Date.now() - saved.savedAt < 24 * 60 * 60 * 1000))
    localStorage.removeItem("teasire-pending-order");
} catch {}
// Billplz sends the customer back to checkout.html?billplz[id]=…; ask the worker what happened.
let paidMessage = "";
async function showPaymentResult(billId) {
  const box = $("#payment-result");
  let pending = null;
  try {
    pending = JSON.parse(localStorage.getItem("teasire-pending-order"));
  } catch {}
  const mine = pending?.billId === billId;
  box.innerHTML = "<p>Checking your payment…</p>";
  box.classList.remove("hidden");
  try {
    const r = await fetch(onlineApi + "/bills/" + encodeURIComponent(billId)),
      order = await r.json();
    if (!r.ok) throw new Error(order.error);
    if (order.paid) {
      // The payment service says when it is only testing (Billplz's sandbox).
      paidMessage =
        (order.test ? "TEST ORDER, no money taken.\n\n" : "") +
        "Hello Teasire! I’ve paid " +
        rm(order.total) +
        " online for order " +
        order.ref +
        "." +
        (mine && pending.text ? "\n\n" + pending.text : "");
      const received = order.test
        ? "<p>This was a test: no money has been taken, and nothing will be packed or sent.</p>"
        : `<p>We’ve received ${rm(order.total)} and will pack your order soon. ${order.emailed ? "We’ve emailed your order confirmation, and Billplz has emailed your receipt." : "Billplz has emailed your receipt."} We’ll send your tracking number on WhatsApp.</p>`;
      box.innerHTML = `<span class="eyebrow">${order.test ? "TEST PAYMENT" : "PAYMENT RECEIVED"}</span><h3 aria-level="2">Thank you, your order ${esc(order.ref)} is paid.</h3>${received}<a id="paid-whatsapp" class="button hidden" target="_blank" rel="noopener noreferrer">Message us about your order ↗</a>`;
      updatePaidWhatsApp();
      if (mine) {
        if (bag.length)
          keepOrder({
            ref: order.ref,
            at: Date.now(),
            items: bag,
            done: true,
          });
        bag = [];
        saveBag();
        invalidateOrder();
        renderCart();
        try {
          localStorage.removeItem("teasire-pending-order");
          sessionStorage.removeItem("teasire-details");
        } catch {}
      }
    } else
      box.innerHTML = `<span class="eyebrow">PAYMENT NOT COMPLETED</span><h3 aria-level="2">Your order ${esc(order.ref)} hasn’t been paid.</h3><p>No money has been taken. Your bag is still here: prepare your order again to retry, or pay by DuitNow QR.</p>`;
  } catch {
    box.innerHTML =
      "<p>We couldn’t check your payment just now. If you paid, Billplz has emailed your receipt: please send it to us on WhatsApp.</p>";
  }
  box.focus();
}
function updatePaidWhatsApp() {
  const link = $("#paid-whatsapp");
  if (!link || !paidMessage) return;
  showLink(link, businessPhone && waLink(businessPhone, paidMessage));
}
if (page === "checkout" || page === "policies")
  fetch("config/payments.json")
    .then((r) => (r.ok ? r.json() : {}))
    .then((config) => {
      let api;
      try {
        api = new URL(config.apiUrl);
      } catch {
        return;
      }
      // While testing with the Billplz sandbox, online payment shows only to
      // whoever opens checkout.html?testpay=1 (until ?testpay=0 or the tab closes).
      let testing = false;
      try {
        const flag = new URLSearchParams(location.search).get("testpay");
        if (flag === "1") sessionStorage.setItem("teasire-testpay", "1");
        if (flag === "0") sessionStorage.removeItem("teasire-testpay");
        testing = sessionStorage.getItem("teasire-testpay") === "1";
      } catch {}
      if (
        !(config.enabled || testing) ||
        config.provider !== "billplz" ||
        api.protocol !== "https:"
      )
        return;
      onlineApi = api.href.replace(/\/$/, "");
      onlineTesting = !config.enabled;
      // Billplz sends its receipt by email, so paying online needs one.
      const emailBox = $("#customer-email");
      if (emailBox) {
        emailBox.required = true;
        $("#email-mark").textContent = "*";
      }
      // ".email-only" parts are about our own order emails, which the worker
      // sends only while "orderEmails" is true in config/payments.json.
      document
        .querySelectorAll(
          config.orderEmails === true
            ? ".online-only, .email-only"
            : ".online-only",
        )
        .forEach((el) => el.classList.remove("hidden"));
      if (page !== "checkout") return;
      $("#online-status").textContent = config.enabled
        ? "AVAILABLE"
        : "TEST MODE";
      $("#online-description").textContent =
        "Prepare your order, then choose Pay online. You’ll pay on Billplz’s secure page and come back here once it’s done.";
      // An order prepared before this was known is shown again, now with Pay
      // online.
      if (whatsappOrder) showOrder(orderMessage());
      const billId = new URLSearchParams(location.search).get("billplz[id]");
      if (billId && /^[A-Za-z0-9_-]{1,40}$/.test(billId))
        showPaymentResult(billId);
    })
    .catch(() => {});
// Refresh the business details from the fetched config/business.json, with
// the same markup the pages were saved with.
function renderBusinessDetails(config) {
  const info = businessInfo(config);
  $("#business-details").innerHTML = footerBusiness(info);
  $("#social-links").innerHTML = socialLinks(config);
  const contact = $("#policy-contact-details");
  if (contact) contact.innerHTML = contactDetails(info);
}
// A change to the bag or the details withdraws the order prepared from them.
function invalidateOrder() {
  if (!$("#order-review")) return;
  // Say so, and close the QR: it must not be paid for an order not yet sent.
  if (whatsappOrder) {
    try {
      sessionStorage.removeItem("teasire-prepared");
    } catch {}
    $(".tng-payment").open = false;
    if (bag.length)
      $("#order-changed").textContent =
        "Your order has changed. Please prepare it again to send it.";
  }
  if (!bag.length) $("#order-changed").textContent = "";
  $("#order-review").classList.add("hidden");
  $("#order-done").classList.add("hidden");
  whatsappOrder = "";
  updateReceipt();
  $("#step-amount").textContent = "the total";
  $("#request-text").value = "";
  $("#send-request").removeAttribute("href");
  $("#send-request").classList.add("hidden");
  $("#pay-online").classList.add("hidden");
  $("#pay-status").textContent = "";
  $("#copy-status").textContent = "";
}
// After a button in the bag: the order prepared from it is withdrawn and the
// bag drawn again. On wide screens the bag sits beside the payment steps, which
// get shorter, so its title is held still: the button stays under the pointer
// for a second press.
function bagChanged() {
  holdStill($("#bag-title"), () => {
    invalidateOrder();
    renderCart();
  });
}
// Taking teas out of the bag, or putting an order back, moves the page: another
// button or link may now be under the finger. For half a second, as long as a
// double click may take, nothing takes a press, so that pressing twice does no
// more than pressing once.
function pausePresses() {
  document.body.style.pointerEvents = "none";
  setTimeout(() => (document.body.style.pointerEvents = ""), 500);
}
// The keyboard goes to the bag's heading, which a tall bag on a wide screen may
// have above the screen: the bag comes back down to show it.
function toBagTitle() {
  $(".checkout-layout > aside").style.top = "";
  $("#bag-title").focus();
}
// Make a change to the page and scroll by as much as `el` moved, so that it
// stays where it was on the screen. (Not every browser does this by itself.)
function holdStill(el, change) {
  const top = () => el.getBoundingClientRect().top,
    was = top();
  change();
  scrollBy({ top: top() - was, behavior: "instant" });
}
function savedBlends() {
  try {
    const list = JSON.parse(localStorage.getItem("teasire_saved") || "[]");
    return Array.isArray(list)
      ? list.filter(
          (i) =>
            i &&
            typeof i.name === "string" &&
            Number.isInteger(i.qty) &&
            i.qty >= 10 &&
            i.recipe &&
            Object.entries(i.recipe).every(
              ([id, v]) =>
                ingredients.some((x) => x.id === id) &&
                typeof v === "number" &&
                v >= 0 &&
                v <= 100,
            ) &&
            Object.values(i.recipe).reduce((a, b) => a + b, 0) === 100,
        )
      : [];
  } catch {
    return [];
  }
}
function renderSavedBlends() {
  const holder = $("#saved-blends");
  if (!holder) return;
  const list = savedBlends();
  holder.innerHTML = list.length
    ? list
        .map(
          (item, index) =>
            `<article class="saved-recipe"><h4>${esc(item.name)}</h4><p>${Object.entries(
              item.recipe,
            )
              .filter(([, v]) => v > 0)
              .map(
                ([id, v]) =>
                  esc(ingredients.find((x) => x.id === id).name) +
                  " " +
                  v +
                  "%",
              )
              .join(
                " · ",
              )}</p><p>${item.qty} teabags · ${rm((customBlendPrice * item.qty) / 10)}</p><div class="saved-actions"><button type="button" class="button secondary" data-use-recipe="${index}">Add saved blend to bag</button><button type="button" class="plain" data-delete-recipe="${index}" aria-label="Remove saved blend ${esc(item.name)}">Remove</button></div></article>`,
        )
        .join("")
    : '<p class="fine">Your saved blends will appear here. Create a blend and choose “Save this blend” to keep it for next time.</p>';
  holder.querySelectorAll("[data-use-recipe]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = list[Number(b.dataset.useRecipe)];
        const description = Object.entries(i.recipe)
          .filter(([, v]) => v > 0)
          .map(
            ([id, v]) =>
              ingredients.find((x) => x.id === id).name + " " + v + "%",
          )
          .join(", ");
        addItem(i.name + " — " + description, i.qty, { recipe: i.recipe });
      }),
  );
  holder.querySelectorAll("[data-delete-recipe]").forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(b.dataset.deleteRecipe);
        list.splice(i, 1);
        try {
          localStorage.setItem("teasire_saved", JSON.stringify(list));
          renderSavedBlends();
          // Keep the keyboard in the list: on the next blend's Remove, else
          // the one before, else the Save button.
          const removes = holder.querySelectorAll("[data-delete-recipe]");
          (
            removes[Math.min(i, removes.length - 1)] || $("#blend-save")
          ).focus();
          toast("Saved blend removed.");
        } catch {
          toast("This browser couldn’t update your saved blends.");
        }
      }),
  );
}

// Put what payInfo() worked out on a page written without these details (an
// older copy still in a browser, or a page this script drew), then note it for
// the order steps. Such a page starts with none of them, so this only ever
// shows them.
function showPay(pay) {
  $("#whatsapp-message").textContent = pay.chatLine;
  showLink($("#whatsapp-link"), pay.chatLink);
  $("#whatsapp-link").dataset.phone = pay.phone;
  if ($("#tng-status")) {
    $("#tng-status").textContent = pay.status;
    $("#tng-description").textContent = pay.note;
    $("#tng-merchant").textContent = pay.recipient;
    const qr = $("#tng-qr");
    if (pay.qr && qr.getAttribute("src") !== pay.qr) qr.src = pay.qr;
    qr.alt = pay.qrAlt;
    qr.classList.toggle("hidden", !pay.qr);
    showLink($("#tng-download"), pay.qr);
    showLink($("#tng-open"), pay.link);
    $("#tng-ready").classList.toggle("hidden", !pay.ready);
  }
  notePay();
}
// A link shows only while it has somewhere to lead.
function showLink(link, href) {
  if (href) link.href = href;
  else link.removeAttribute("href");
  link.classList.toggle("hidden", !href);
}
// The order steps go by what the page shows: the WhatsApp number its panel
// links to and, on the bag page, whether the DuitNow QR is there.
function notePay() {
  businessPhone = $("#whatsapp-link").dataset.phone || "";
  qrReady = Boolean(
    $("#tng-ready") && !$("#tng-ready").classList.contains("hidden"),
  );
  updatePayNote();
  updateOrderWhatsApp();
  updatePaidWhatsApp();
  updateReceipt();
}
notePay();
if (page === "checkout") restoreOrder();
// A page written by scripts/prepare-site.mjs (its footer is marked
// data-business) already shows what config/business.json says, from the first
// moment, and is trusted as it is: a copy of the file that a browser still
// holds from before a change can't undo it. Only a page written without these
// details fetches the file and fills them in.
if (!$(".site-footer")?.hasAttribute("data-business"))
  fetch("config/business.json")
    .then((r) => {
      if (!r.ok) throw new Error("Config unavailable");
      return r.json();
    })
    .then((config) => {
      renderBusinessDetails(config);
      showPay(payInfo(config));
    })
    .catch(() => {});

// Phones and tablets: the round WhatsApp and bag buttons slip away while the page is
// scrolled down and come back when it is scrolled up, at the foot of the page,
// or when the keyboard reaches them (enhancements.css). At the top of a page
// they follow roundButtonsWait, above.
{
  const small = matchMedia("(max-width: 1100px)"),
    phone = matchMedia("(max-width: 750px)"),
    root = document.documentElement;
  let lastY = scrollY;
  const away = (on) => root.classList.toggle("floats-away", on);
  const settle = () => {
    const y = scrollY,
      atTop = y < Math.max(120, $(".site-header").offsetHeight),
      atFoot = y + innerHeight >= root.scrollHeight - 40,
      panelOpen =
        document.querySelector("#whatsapp-panel:not(.hidden)") !== null;
    root.classList.toggle("is-at-top", atTop);
    if (!small.matches || atFoot || panelOpen) away(false);
    else if (atTop) away(roundButtonsWait || !phone.matches);
    else if (y > lastY + 6) away(true);
    else if (y < lastY - 6) away(false);
    // Not moved far enough yet: keep counting, so a slow scroll works too.
    else return;
    lastY = y;
  };
  settle();
  addEventListener("scroll", settle, { passive: true });
  addEventListener("focusin", (e) => {
    if (e.target.closest?.(".whatsapp-float, .bag-float")) away(false);
  });
  small.addEventListener("change", settle);
  phone.addEventListener("change", settle);
}
// Keep an open tab from replacing newer selections made in another tab.
function refreshBag() {
  if (!bagUnsaved) bag = readBag() || bag;
}
// Redraw what shows the bag if it changed since this page last looked.
function syncBag() {
  const before = JSON.stringify(bag);
  refreshBag();
  if (JSON.stringify(bag) === before) return;
  updateBag();
  if (page === "checkout") {
    invalidateOrder();
    renderCart();
  }
}
addEventListener("storage", (e) => {
  if (e.key === "teasire-bag") syncBag();
  if (e.key === "teasire_saved" && page === "builder") renderSavedBlends();
});
// Going back can show a page exactly as it was left: with the bag as it was
// then, and with the menu that led away still open. Close menus at once, before
// the page transition shows the page.
addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  syncBag();
  // Back from the payment page without paying: Pay online works again.
  if (page === "checkout") {
    $("#pay-online").disabled = false;
    $("#pay-status").textContent = "";
  }
  clearTimeout(toastTimer);
  $("#toast").classList.remove("show");
  $("#toast").textContent = "";
  document
    .querySelectorAll(".signature-menu[open]")
    .forEach((m) => (m.open = false));
  if (menuPanel.classList.contains("open")) {
    menuPanel.style.transition = "none";
    toggleMenu(false, false);
    void menuPanel.offsetWidth;
    menuPanel.style.transition = "";
  }
});
