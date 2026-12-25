import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import crypto from "node:crypto";
const root = path.resolve(import.meta.dirname, ".."),
  dist = path.join(root, "dist");
// A settings file from dist/config/; a typing slip in it is reported by name.
const readConfig = (name) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(dist, "config", name), "utf8"));
  } catch (e) {
    throw new Error(`dist/config/${name} can't be read: ${e.message}`);
  }
};
// Everything below up to the first file written only checks: a mistake stops
// the script with nothing changed, and the published site stays as it was.
// First, a slip in either script would leave the bag and every button dead.
for (const file of ["site.js", "transitions.js"])
  new vm.Script(fs.readFileSync(path.join(dist, file), "utf8"), {
    filename: "dist/" + file,
  });
// Never open online payment to customers while the payments worker still uses
// the Billplz sandbox: their orders would look paid with no money taken.
if (
  readConfig("payments.json").enabled &&
  /^\s*BILLPLZ_API\s*=\s*["'][^"']*sandbox/m.test(
    fs.readFileSync(path.join(root, "worker", "wrangler.toml"), "utf8"),
  )
)
  throw new Error(
    'Online payment is switched on ("enabled": true in dist/config/payments.json), but BILLPLZ_API in worker/wrangler.toml still names the Billplz sandbox, which takes no real money. ' +
      'To publish now, set "enabled" back to false. To go live, follow step 7 under "Online payments (Billplz)" in the README first.',
  );
// Each stylesheet and script is linked with a version made from its content, so
// a page from a new deploy never pairs with an old copy still in a browser's
// cache (GitHub Pages lets browsers keep each file for 10 minutes).
const versioned = (file) =>
  file +
  "?v=" +
  crypto
    .createHash("sha256")
    .update(fs.readFileSync(path.join(dist, file)))
    .digest("hex")
    .slice(0, 10);
const origin = "https://leean-design.github.io/Teasire";
// Page transitions (enhancements.css, transitions.js) need these in every head:
// - transitions.js, before the stylesheets so it never waits on them, to name
//   what moves on its own (a tea's flying photo, the opening lines) before the
//   first frame;
// - the page shows once its content is parsed, so those are there to name;
// - the switch that turns transitions on (from the stylesheet it would sometimes
//   load too late, and the browser would skip the transition);
// - Chrome fetches a page as soon as a link to it is pointed at or touched.
// (The not-found page leaves out the second: its <base> would point
// "#main-content" at Home, and a browser only waits for a place on the page it
// is showing. That page is small enough to arrive whole.)
const waitForContent =
  '<link rel="expect" href="#main-content" blocking="render">';
const transitionHead =
  `<script src="${versioned("transitions.js")}"></script>` +
  waitForContent +
  "<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>" +
  '<script type="speculationrules">{"prefetch":[{"where":{"href_matches":"*.html"},"eagerness":"moderate"}]}</script>';
// Home opens on the pouring film's still, which the stylesheet names; asking
// for it straight away shows the top of the page sooner. Visitors who prefer
// less motion see the other still (enhancements.css), so they are sent that
// one instead.
const heroHead =
  '<link rel="preload" href="assets/teasire-pouring-first.webp" as="image" type="image/webp" fetchpriority="high" media="(prefers-reduced-motion: no-preference)">' +
  '<link rel="preload" href="assets/teasire-pouring-poster.jpg" as="image" fetchpriority="high" media="(prefers-reduced-motion: reduce)">';
// Titles and descriptions read back from existing pages are already escaped; decode them so each run escapes them exactly once.
const unesc = (t) => {
  let prev;
  do {
    prev = t;
    t = t
      .replaceAll("&lt;", "<")
      .replaceAll("&quot;", '"')
      .replaceAll("&amp;", "&");
  } while (t !== prev);
  return t;
};
const source = fs.readFileSync(path.join(dist, "site.js"), "utf8");
// Everything above this marker in site.js defines the page content; run only that part here.
const marker = "/* prepare-site: page content ends here */";
const renderEnd = source.indexOf(marker);
if (renderEnd < 0)
  throw new Error("Could not find the marker `" + marker + "` in site.js");
const renderSource = source.slice(0, renderEnd);
// The business details (who runs the shop, its SSM number and how to reach it)
// go into each page's HTML too, so the footer and Contact show them without
// waiting for the browser to fetch the file.
const siteConfig = readConfig("business.json");
// Search engines read these hidden notes to show a tea's price, photo and
// availability in results, and the shop's name and details for the site.
const structured = (data) =>
  '<script type="application/ld+json">' +
  JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll(
    "<",
    "\\u003c",
  ) +
  "</script>";
const shop = siteConfig.business || {};
const shopData = () =>
  structured({ "@type": "WebSite", name: "Teasire", url: origin + "/" }) +
  structured({
    "@type": "Organization",
    name: "Teasire",
    url: origin + "/",
    logo: origin + "/assets/teasire-icon-192.png",
    ...(shop.registeredName ? { legalName: shop.registeredName } : {}),
    ...(shop.email ? { email: shop.email } : {}),
    ...(shop.address
      ? {
          address: {
            "@type": "PostalAddress",
            addressLocality: shop.address,
            addressCountry: "MY",
          },
        }
      : {}),
    ...(shopPhone
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            telephone: "+" + shopPhone,
          },
        }
      : {}),
  });
const teaData = (tea, url, image) =>
  structured({
    "@type": "Product",
    name: tea.name,
    description:
      tea.description + " Sold in packs of 10 individually packed teabags.",
    image,
    sku: tea.id,
    category: "Tea",
    brand: { "@type": "Brand", name: "Teasire" },
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "MYR",
      price: tea.price.toFixed(2),
      availability: "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  }) +
  structured({
    "@type": "BreadcrumbList",
    itemListElement: [
      ["Teasire", origin + "/"],
      [
        tea.series === "flower" ? "Flower Tea" : "Fruit Tea",
        origin + "/" + tea.series + "-tea.html",
      ],
      [tea.name, url],
    ].map(([name, item], i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      item,
    })),
  });
const makeContext = (page, file, product) =>
  vm.createContext({
    document: { body: { dataset: { page, product } }, title: "" },
    location: { pathname: "/" + file, search: "" },
    localStorage: { getItem: () => null },
    matchMedia: () => ({ matches: true }),
    URLSearchParams,
    // Checks the Touch ’n Go payment link the same way the browser does.
    URL,
    siteConfig,
    // The links that share a tea on WhatsApp need its full address.
    siteOrigin: origin,
  });
const inventory = makeContext("home", "index.html");
vm.runInContext(renderSource, inventory);
const teas = vm.runInContext("teas", inventory);
// The shop's WhatsApp number from config/business.json, checked as site.js
// checks it; empty when there is none.
const shopPhone = vm.runInContext("pagePay.phone", inventory);
// A number or email that can't be used would drop out of every page without a
// word, and WhatsApp is how customers order: stop instead. Empty is fine.
if (String(siteConfig.whatsappNumber || "").trim() && !shopPhone)
  throw new Error(
    `whatsappNumber "${siteConfig.whatsappNumber}" in dist/config/business.json can't be used. Write it with the country code first (60 for Malaysia) and no 0 in front: 012-345 6789 is 60123456789.`,
  );
if (
  String(shop.email || "").trim() &&
  !vm.runInContext("pageBusiness.email", inventory)
)
  throw new Error(
    `email "${shop.email}" in dist/config/business.json is not a full email address, such as name@example.com.`,
  );
// A holiday closing: its note shows from two weeks before the first closed day
// to the end of the last (closedText in site.js, transitions.js). A slip in the
// dates would show the wrong days, or never take the note down.
const { from: closedFrom, to: closedTo } = siteConfig.closed || {},
  realDay = (text) => {
    const day = /^\d{4}-\d\d-\d\d$/.test(text) ? Date.parse(text) : NaN;
    return day && new Date(day).toISOString().startsWith(text) ? day : NaN;
  },
  closedDays = (realDay(closedTo) - realDay(closedFrom)) / 864e5;
if ((closedFrom || closedTo) && !(closedDays >= 0 && closedDays <= 60))
  throw new Error(
    `The closing dates "${closedFrom}" to "${closedTo}" in dist/config/business.json can't be used. Write the first and the last closed day as year-month-day, such as 2027-02-05 and 2027-02-10, at most 60 days apart, or leave both empty.`,
  );
if (closedTo && closedTo < new Date().toISOString().slice(0, 10))
  console.warn(
    `The closing dates in dist/config/business.json have passed (${closedTo}), so their note no longer shows.`,
  );
const closing = closedFrom
  ? ` data-closing="${new Date(realDay(closedFrom) - 14 * 864e5).toISOString().slice(0, 10)} ${closedTo}"`
  : "";
// The DuitNow QR picture the bag page shows (pagePay.qr): stop before
// publishing a payment card whose QR is missing, and say when the one named in
// config/business.json can't be used.
const shopQr = vm.runInContext("pagePay.qr", inventory),
  tng = siteConfig.touchNGo || {};
if (shopQr && !fs.existsSync(path.join(dist, shopQr)))
  throw new Error(
    `The DuitNow QR picture dist/${shopQr} (touchNGo.qrImage in config/business.json) is missing.`,
  );
if (tng.enabled && tng.merchantName && tng.qrImage && !shopQr)
  console.warn(
    `touchNGo.qrImage "${tng.qrImage}" is not shown: it must be a file under assets/ named with letters, digits, - _ . and / only.`,
  );
// Phones are served smaller copies of each photo, and a shared link shows a
// wide picture of the tea (or of three teas, for the other pages); stop before
// publishing broken images.
const missing = [
  ...teas.flatMap((t) => [
    ...["-480", "-800", ""].map(
      (size) => `assets/clean/${t.image}${size}.webp`,
    ),
    `assets/share/${t.image}.jpg`,
  ]),
  "assets/share/teasire.jpg",
].filter((file) => !fs.existsSync(path.join(dist, file)));
if (missing.length)
  throw new Error(
    "Missing photo files:\n  " +
      missing.join("\n  ") +
      "\nRun `python scripts/make-photo-sizes.py` to create them.",
  );
// A removed tea's old page would stay online with nothing to sell.
const pageFiles = () =>
    fs
      .readdirSync(dist)
      .filter((f) => f.endsWith(".html") && !f.startsWith("__")),
  productOf = (html) => html.match(/data-product="([^"]+)"/)?.[1];
const leftOver = pageFiles().filter((file) => {
  const id = productOf(fs.readFileSync(path.join(dist, file), "utf8"));
  return id && !teas.some((t) => t.id === id);
});
if (leftOver.length)
  throw new Error(
    "These pages are for teas no longer in site.js:\n  " +
      leftOver.map((file) => "dist/" + file).join("\n  ") +
      '\nDelete them, then run this again (see "Remove a tea" in the README).',
  );
// All checked: files are written from here on.
// The payments worker prices orders from this file, so a changed bag can't change what is charged.
fs.writeFileSync(
  path.join(dist, "config", "prices.json"),
  JSON.stringify(
    {
      teas: teas.map((t) => ({ name: t.name, price: t.price })),
      customBlendPrice: vm.runInContext("customBlendPrice", inventory),
      freeDeliveryFrom: vm.runInContext("freeDeliveryFrom", inventory),
      freeDeliveryLocations: vm.runInContext(
        "freeDeliveryLocations",
        inventory,
      ),
      deliveryFees: vm.runInContext("deliveryFees", inventory),
    },
    null,
    2,
  ) + "\n",
);
const productTemplate = fs.readFileSync(
  path.join(dist, "product.html"),
  "utf8",
);
for (const t of teas) {
  const f = "tea-" + t.id + ".html";
  if (!fs.existsSync(path.join(dist, f)))
    fs.writeFileSync(
      path.join(dist, f),
      productTemplate.replace(
        'data-page="product"',
        'data-page="product" data-product="' + t.id + '"',
      ),
    );
}
// The not-found page is made the same way if it is ever missing, so a deploy
// never goes out without it.
if (!fs.existsSync(path.join(dist, "404.html")))
  fs.writeFileSync(
    path.join(dist, "404.html"),
    productTemplate
      .replace('data-page="product"', 'data-page="notfound"')
      .replace(
        /<title>.*?<\/title>/s,
        "<title>Page not found — Teasire</title>",
      )
      .replace(
        /<meta name="description" content="[^"]*"/,
        '<meta name="description" content="This page could not be found. Explore Teasire flower teas, fruit teas and custom botanical blends."',
      ),
  );
const rmWhole = vm.runInContext("rmWhole", inventory);
const urls = [];
let pageCount = 0;
for (const file of pageFiles()) {
  const p = path.join(dist, file);
  let html = fs.readFileSync(p, "utf8");
  const page = html.match(/data-page="([^"]+)"/)?.[1] || "home";
  const product = productOf(html);
  const ctx = makeContext(page, file, product);
  vm.runInContext(renderSource, ctx);
  const markup = vm.runInContext("pageMarkup()", ctx);
  const tea = teas.find((t) => t.id === product);
  const title = tea
    ? tea.name + " (" + tea.blend + ") — Teasire"
    : unesc(html.match(/<title>(.*?)<\/title>/s)[1]);
  // The price comes first, so a shared link or search result never cuts it off.
  const desc = tea
    ? `${rmWhole(tea.price)} for 10 teabags. ${tea.description} Delivered across Malaysia.`
    : unesc(
        html.match(/<meta name="description" content="([^"]*)"/)?.[1] || "",
      ) ||
      "Discover Teasire botanical teas and create a personal daily ritual.";
  const esc = (t) =>
    t
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;");
  // The picture a shared link shows: wide, and a JPEG, which every app that
  // previews links can read (scripts/make-photo-sizes.py makes them).
  const image = origin + "/assets/share/" + (tea?.image || "teasire") + ".jpg";
  const imageAlt = tea
    ? tea.name + " (" + tea.blend.replaceAll(" · ", ", ") + ")"
    : "Three Teasire teas in glassware, with their flowers, fruit and tea leaves";
  // Left out of search results and the sitemap: the bag, the template for each
  // tea's page, the page for a missing address, and pages hidden until they
  // are ready (Aroma Bags, Subscriptions and Gifts; the first two are also
  // left out of the menus in site.js). See "Hidden pages" in the README.
  const noindex = [
    "checkout.html",
    "product.html",
    "404.html",
    "aroma.html",
    "subscriptions.html",
    "gifts.html",
  ].includes(file);
  // GitHub Pages shows 404.html for any missing address, however deep, so its
  // links, files and pictures are all read from the site's own folder.
  const base =
    file === "404.html"
      ? `<base href="${new URL(origin + "/").pathname}">`
      : "";
  let body = markup.replace(
    '<main id="main-content" tabindex="-1">',
    `<noscript><div class="no-script">Explore our <a href="flower-tea.html">flower teas</a> and <a href="fruit-tea.html">fruit teas</a>. Enable JavaScript for blending and your bag${shopPhone ? `, or <a href="https://wa.me/${shopPhone}">contact Teasire on WhatsApp</a>` : ""}.</div></noscript><main id="main-content" tabindex="-1">`,
  );
  const images = [...body.matchAll(/<img[^>]*src="([^"]+)"[^>]*>/g)];
  for (const [tag, src] of images) {
    if (/width=/.test(tag)) continue;
    const attrs = src.includes("clean/")
      ? ' width="1086" height="1448" decoding="async"'
      : "";
    body = body.replace(tag, tag.replace(">", attrs + ">"));
  }
  // Where the round WhatsApp and bag buttons start on phones (roundButtonsWait
  // in site.js).
  const startClass = vm.runInContext("roundButtonsWait", ctx)
    ? "is-at-top floats-away"
    : "is-at-top";
  // The wheel's ten photos would otherwise arrive before the script that spins it.
  const scriptFirst = page === "discover" ? ' fetchpriority="high"' : "";
  // The home page is listed at the site's own address, without "index.html".
  const pageUrl = origin + "/" + (file === "index.html" ? "" : file);
  // Meaningful initial HTML is served before the interactive script starts.
  html = `<!doctype html>\n<html lang="en" class="${startClass}"${closing}><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">${base}<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#ffffff">${base ? "" : `<link rel="canonical" href="${pageUrl}">`}${noindex ? '<meta name="robots" content="noindex,follow">' : ""}<meta property="og:type" content="website"><meta property="og:site_name" content="Teasire"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${pageUrl}"><meta property="og:image" content="${image}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(imageAlt)}"><meta name="twitter:card" content="summary_large_image">${tea ? teaData(tea, origin + "/" + file, origin + "/assets/clean/" + tea.image + ".webp") : file === "index.html" ? shopData() : ""}<link rel="icon" type="image/png" sizes="192x192" href="assets/teasire-tab-icon.png"><link rel="apple-touch-icon" href="assets/teasire-touch-icon.png">${base ? transitionHead.replace(waitForContent, "") : transitionHead}${file === "index.html" ? heroHead : ""}<link rel="preload" href="assets/fonts/lora.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="assets/fonts/montserrat.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${versioned("site.css")}"><link rel="stylesheet" href="${versioned("enhancements.css")}"><script src="${versioned("site.js")}" defer${scriptFirst}></script></head><body data-page="${page}"${product ? ' data-product="' + product + '"' : ""}${tea ? ' data-series="' + tea.series + '"' : ""}>${body}</body></html>\n`;
  fs.writeFileSync(p, html);
  pageCount++;
  if (!noindex) urls.push(pageUrl);
}
fs.writeFileSync(
  path.join(dist, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((u) => "<url><loc>" + u + "</loc></url>").join("") +
    "</urlset>\n",
);
fs.writeFileSync(
  path.join(dist, "robots.txt"),
  "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n",
);
console.log(
  `Prepared ${pageCount} pages with initial content, metadata and a sitemap.`,
);
