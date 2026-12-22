import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import worker, {
  orderEmails,
  priceOrder,
  signature,
  signatureSource,
} from "../src/index.js";

const config = (name) =>
  JSON.parse(
    fs.readFileSync(
      new URL("../../dist/config/" + name + ".json", import.meta.url),
    ),
  );
const prices = config("prices"),
  business = config("business");
const site = "https://leean-design.github.io/Teasire";
// These tests check every pull request, so an ordinary edit to the site must not
// break them: they follow whatever site.js charges, with a free delivery rule of
// their own, and fill in any business detail that is left empty.
prices.freeDeliveryFrom = prices.teas[0].price * 7.5;
prices.freeDeliveryLocations = ["Peninsular Malaysia"];
business.business.email ||= "shop@example.com";
business.business.registeredName ||= "Example Tea Shop";
const tea = prices.teas[0].name,
  per10 = prices.teas[0].price,
  fee = prices.deliveryFees["Peninsular Malaysia"],
  oneBag = per10 + fee,
  cents = (rm) => String(Math.round(rm * 100));
const customer = {
  name: "Aina",
  email: "aina@example.com",
  phone: "012-345 6789",
  address: "1 Jalan Teh, Kuala Lumpur",
  location: "Peninsular Malaysia",
};

// `emails` turns order emails on: the worker's key and sender, and the site's switch.
function setup({
  emails = false,
  siteSwitch = emails,
  resendStatus = 200,
} = {}) {
  const store = new Map(),
    saved = new Map(), // the options each order was saved with
    calls = [];
  const env = {
    SITE_URL: site,
    BILLPLZ_API: "https://www.billplz-sandbox.com",
    BILLPLZ_COLLECTION_ID: "col123",
    BILLPLZ_API_KEY: "key",
    BILLPLZ_X_SIGNATURE: "sigkey",
    ADMIN_TOKEN: "admin",
    ...(emails
      ? {
          RESEND_API_KEY: "resend-key",
          ORDER_EMAIL_FROM: "Teasire <orders@example.com>",
        }
      : {}),
    // Like Cloudflare's store: listed in name order, a page at a time.
    ORDERS: {
      get: async (k) => store.get(k) ?? null,
      put: async (k, v, options) => {
        store.set(k, v);
        saved.set(k, options);
      },
      list: async ({ limit = 1000, cursor = 0 }) => {
        const names = [...store.keys()].sort(),
          end = Number(cursor) + limit;
        return {
          keys: names
            .slice(Number(cursor), end)
            .map((name) => ({ name, metadata: saved.get(name)?.metadata })),
          list_complete: end >= names.length,
          cursor: String(end),
        };
      },
    },
  };
  let bill = { paid: false },
    billAnswer = 200;
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    if (String(url).endsWith("/config/prices.json"))
      return Response.json(prices);
    if (String(url).endsWith("/config/payments.json"))
      return Response.json({ ...config("payments"), orderEmails: siteSwitch });
    if (String(url).endsWith("/config/business.json"))
      return Response.json(business);
    if (String(url) === "https://api.resend.com/emails")
      return Response.json({ id: "email1" }, { status: resendStatus });
    if (String(url).endsWith("/api/v3/bills") && init.method === "POST")
      return Response.json({
        id: "abc123",
        url: "https://billplz/bills/abc123",
      });
    if (String(url).endsWith("/api/v3/bills/abc123"))
      return Response.json(bill, { status: billAnswer });
    return new Response("?", { status: 404 });
  };
  return {
    env,
    store,
    saved,
    calls,
    setBill: (b, status = 200) => {
      bill = b;
      billAnswer = status;
    },
    setResend: (status) => (resendStatus = status),
  };
}
const post = (path, body, origin = "https://leean-design.github.io") =>
  new Request("https://pay.example.workers.dev" + path, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("prices come from the price list, not the browser", () => {
  const o = priceOrder(
    { items: [{ name: tea, qty: 20, price: 1 }], customer },
    prices,
  );
  assert.equal(o.tea, per10 * 2);
  assert.equal(o.delivery, fee);
  assert.equal(o.total, per10 * 2 + fee);
  assert.equal(o.customer.phone, "60123456789");
});
test("free delivery from the threshold, to the listed locations only", () => {
  // Packs of 10 bringing the tea total to the threshold or just above it.
  const packs = Math.ceil(prices.freeDeliveryFrom / per10),
    order = (location, list = prices) =>
      priceOrder(
        {
          items: [{ name: tea, qty: packs * 10 }],
          customer: { ...customer, location },
        },
        list,
      );
  assert.equal(order("Peninsular Malaysia").delivery, 0);
  assert.equal(order("Sabah").delivery, prices.deliveryFees.Sabah);
  assert.equal(order("Sarawak").delivery, prices.deliveryFees.Sarawak);
  assert.equal(order("Labuan").delivery, prices.deliveryFees.Labuan);
  // Exactly the threshold counts ("RM150 and above").
  const exact = { ...prices, freeDeliveryFrom: packs * per10 };
  assert.equal(order("Peninsular Malaysia", exact).delivery, 0);
  // Just under the threshold pays the fee.
  const under = { ...prices, freeDeliveryFrom: packs * per10 + 0.01 };
  assert.equal(order("Peninsular Malaysia", under).delivery, fee);
});
test("rejects bad quantities and missing details", () => {
  assert.ok(
    priceOrder({ items: [{ name: tea, qty: 15 }], customer }, prices).error,
  );
  assert.ok(priceOrder({ items: [], customer }, prices).error);
  assert.ok(
    priceOrder(
      {
        items: [{ name: tea, qty: 10 }],
        customer: { ...customer, address: "" },
      },
      prices,
    ).error,
  );
  assert.ok(
    priceOrder(
      {
        items: [{ name: tea, qty: 10 }],
        customer: { ...customer, location: "Mars" },
      },
      prices,
    ).error,
  );
});
test("takes every blend the Blend Studio can send, and nothing made up", () => {
  const order = (name) =>
    priceOrder({ items: [{ name, qty: 10 }], customer }, prices);
  // The site's own ingredients, name rule and bag wording, read from site.js.
  const site = fs.readFileSync(
      new URL("../../dist/site.js", import.meta.url),
      "utf8",
    ),
    all = Function(
      site.match(/const ingredients = \[.*?\n\];/s)[0] + "return ingredients;",
    )(),
    named = all.map((i) => i.name),
    notes = all.filter((i) => !i.base).map((i) => i.name),
    recipes = [];
  assert.ok(
    site.includes('" — " + description'),
    "site.js now names blends in the bag another way: change isBlend to match",
  );
  for (const base of all.filter((i) => i.base).map((i) => i.name))
    for (const main of notes)
      for (const side of [...notes, "none"]) {
        const p = { [base]: 70, [main]: 20 };
        if (side === "none") p[base] += 10;
        else p[side] = (p[side] || 0) + 10;
        recipes.push(p);
      }
  // A blend saved with every ingredient in it, as an early Blend Studio allowed.
  recipes.push(
    Object.fromEntries(
      named.map((n, i) => [n, i ? 10 : 110 - named.length * 10]),
    ),
  );
  const wording = (p) =>
    Object.entries(p)
      .map(([n, v]) => n + " " + v + "%")
      .join(", ");
  for (const p of recipes)
    assert.equal(
      order("My Tea Blend — " + wording(p)).tea,
      prices.customBlendPrice,
      wording(p),
    );
  // Customers name blends as they like.
  for (const name of [
    "Sunday Garden",
    "桂花 🌸 morning",
    "Mum — 60% love, 40% tea",
    "100%",
    "—",
    '<b>Tea</b> & "honey", it\'s',
    tea,
    "W".repeat(50),
    "", // an early Blend Studio kept a name of only spaces
  ]) {
    const full = (name + " — " + wording(recipes.at(-1))).trim(),
      o = order(full);
    assert.equal(o.error, undefined, name);
    assert.equal(o.items[0].name, full);
  }
  for (const name of [
    "Free iPhone",
    "toString",
    "Blushing Rose 2",
    "Sunday — ",
    "Sunday — Green tea",
    "Sunday — Green tea 70%, Rose 20%",
    "Sunday — Green tea 100%, free iPhone",
    "Green tea 70%, Rose 30%",
  ])
    assert.match(order(name).error, /isn’t available any more/, name);
});

test("creates a bill, takes the callback and reports paid", async () => {
  const { env, store, calls, setBill } = setup();
  const r = await worker.fetch(
    post("/bills", {
      items: [{ name: tea, qty: 10 }],
      customer,
    }),
    env,
  );
  assert.equal(r.status, 200);
  const bill = await r.json();
  assert.equal(bill.url, "https://billplz/bills/abc123");
  assert.equal(bill.total, oneBag);
  assert.match(bill.ref, /^TEST-\d{6}-[A-Z2-9]{4}$/);
  const sent = new URLSearchParams(
    calls.find((c) => c.init.method === "POST").init.body,
  );
  assert.equal(sent.get("amount"), cents(oneBag));
  assert.equal(sent.get("redirect_url"), site + "/checkout.html");
  assert.equal(
    sent.get("callback_url"),
    "https://pay.example.workers.dev/billplz/callback",
  );

  // Unsigned callback is refused.
  const forged = {
    id: "abc123",
    paid: "true",
    paid_amount: cents(oneBag),
    x_signature: "nope",
  };
  let cb = await worker.fetch(
    new Request("https://pay.example.workers.dev/billplz/callback", {
      method: "POST",
      body: new URLSearchParams(forged),
    }),
    env,
  );
  assert.equal(cb.status, 401);
  assert.equal(JSON.parse(store.get("bill:abc123")).status, "pending");

  const fields = {
    id: "abc123",
    paid: "true",
    paid_amount: cents(oneBag),
    amount: cents(oneBag),
    paid_at: "2026-11-05 10:00:00 +0800",
  };
  fields.x_signature = await signature(fields, "sigkey");
  cb = await worker.fetch(
    new Request("https://pay.example.workers.dev/billplz/callback", {
      method: "POST",
      body: new URLSearchParams(fields),
    }),
    env,
  );
  assert.equal(cb.status, 200);
  assert.equal(JSON.parse(store.get("bill:abc123")).status, "paid");

  const s = await worker.fetch(
    new Request("https://pay.example.workers.dev/bills/abc123"),
    env,
  );
  assert.deepEqual(await s.json(), {
    ref: bill.ref,
    paid: true,
    total: oneBag,
    test: true,
    emailed: false,
  });
  // Order emails are off unless set up: nothing was sent anywhere.
  assert.ok(!calls.some((c) => c.url.includes("resend.com")));

  const unauth = await worker.fetch(
    new Request("https://pay.example.workers.dev/orders"),
    env,
  );
  assert.equal(unauth.status, 401);
  const list = await worker.fetch(
    new Request("https://pay.example.workers.dev/orders", {
      headers: { authorization: "Bearer admin" },
    }),
    env,
  );
  assert.equal((await list.json())[0].customer.address, customer.address);
  setBill({});
});

test("status checks Billplz when the callback hasn't arrived", async () => {
  const { env, store, setBill } = setup();
  const bill = await (
    await worker.fetch(
      post("/bills", {
        items: [{ name: tea, qty: 10 }],
        customer,
      }),
      env,
    )
  ).json();
  let s = await (
    await worker.fetch(new Request("https://x/bills/abc123"), env)
  ).json();
  assert.equal(s.paid, false);
  setBill({ paid: true, amount: Number(cents(oneBag)), paid_at: "now" });
  s = await (
    await worker.fetch(new Request("https://x/bills/abc123"), env)
  ).json();
  assert.equal(s.paid, true);
  assert.equal(JSON.parse(store.get("bill:abc123")).status, "paid");
  assert.equal(s.ref, bill.ref);
});

test("says it couldn't check, not 'not paid', without a clear answer", async () => {
  const { env, store, setBill } = setup();
  await paidOrder(env);
  const check = async () => {
    const r = await worker.fetch(
      new Request("https://x/bills/abc123", {
        headers: { origin: "https://leean-design.github.io" },
      }),
      env,
    );
    return [
      r.status,
      r.headers.has("access-control-allow-origin"),
      await r.json(),
    ];
  };
  for (const [answer, status] of [
    [{}, 500],
    [{}, 429],
    [{ paid: false }, 404],
    [{}, 200],
    [{ paid: true, amount: 100 }, 200], // paid, but not this order's total
  ]) {
    setBill(answer, status);
    const [code, readable, body] = await check();
    assert.equal(code, 502, JSON.stringify([answer, status]));
    assert.ok(readable); // the page may read the answer
    assert.equal(body.paid, undefined);
    assert.equal(JSON.parse(store.get("bill:abc123")).status, "pending");
  }
  setBill({ paid: false });
  assert.equal((await check())[2].paid, false);
});

test("sandbox orders are marked as tests; real ones are not", async () => {
  for (const [api, test, start] of [
    ["https://www.billplz-sandbox.com", true, /^TEST-\d{6}-[A-Z2-9]{4}$/],
    ["https://www.billplz.com", false, /^TS-\d{6}-[A-Z2-9]{4}$/],
  ]) {
    const { env, store, calls } = setup({ emails: true });
    env.BILLPLZ_API = api;
    const { bill, callback } = await paidOrder(env);
    assert.equal(bill.test, test);
    assert.match(bill.ref, start);
    assert.equal(JSON.parse(store.get("bill:abc123")).test, test);
    assert.equal((await callback()).status, 200);
    const status = await (
      await worker.fetch(new Request("https://x/bills/abc123"), env)
    ).json();
    assert.equal(status.paid, true);
    assert.equal(status.test, test);
    assert.equal(status.ref, bill.ref);
    for (const mail of emailsSent(calls))
      assert.equal(mail.text.includes("This is a test order"), test);
  }
});

test("too many orders from one address are asked to wait", async () => {
  const { env, calls } = setup(),
    asked = [];
  let left = 2;
  env.BILL_LIMIT = {
    limit: async ({ key }) => {
      asked.push(key);
      return { success: left-- > 0 };
    },
  };
  const order = () => {
    const r = post("/bills", { items: [{ name: tea, qty: 10 }], customer });
    r.headers.set("cf-connecting-ip", "203.0.113.7");
    return worker.fetch(r, env);
  };
  assert.equal((await order()).status, 200);
  assert.equal((await order()).status, 200);
  const made = calls.length,
    r = await order();
  assert.equal(r.status, 429);
  assert.ok(r.headers.has("access-control-allow-origin"));
  assert.match((await r.json()).error, /wait a minute/);
  assert.equal(calls.length, made); // no bill was asked for
  assert.deepEqual(new Set(asked), new Set(["203.0.113.7"]));
});

test("unpaid orders are kept 90 days, paid ones 400", async () => {
  const { env, saved } = setup(),
    kept = () => saved.get("bill:abc123").expirationTtl / 86400;
  const { callback } = await paidOrder(env);
  assert.equal(kept(), 90);
  await callback();
  assert.equal(kept(), 400);
  assert.ok(saved.get("bill:abc123").metadata.createdAt);
});

test("/orders shows the newest 100, however many there are", async () => {
  const { env, store } = setup(),
    put = (n, metadata) => {
      // Billplz's IDs are random, so their order says nothing about the date.
      const billId = ((n * 7919) % 100003) + "x",
        createdAt = new Date(Date.UTC(2026, 0, 1) + n * 60000).toISOString();
      return env.ORDERS.put(
        "bill:" + billId,
        JSON.stringify({ n, billId, createdAt }),
        metadata ? { metadata: { createdAt } } : {},
      );
    };
  const list = async () =>
    (
      await (
        await worker.fetch(
          new Request("https://x/orders", {
            headers: { authorization: "Bearer admin" },
          }),
          env,
        )
      ).json()
    ).map((o) => o.n);
  // More than one page of the store, some saved before dates were kept beside them.
  for (let n = 0; n < 1150; n++) await put(n, n >= 50);
  assert.deepEqual(
    await list(),
    Array.from({ length: 100 }, (_, i) => 1149 - i),
  );
  // With few orders, those without a date beside them still sort by date.
  store.clear();
  for (let n = 0; n < 5; n++) await put(n, n % 2);
  assert.deepEqual(await list(), [4, 3, 2, 1, 0]);
});

// Places an order and has Billplz report it paid, as in the test above.
async function paidOrder(env, extra = {}) {
  const bill = await (
    await worker.fetch(
      post("/bills", {
        items: [{ name: tea, qty: 10 }],
        customer: { ...customer, ...extra },
      }),
      env,
    )
  ).json();
  const fields = {
    id: "abc123",
    paid: "true",
    paid_amount: cents(oneBag),
    paid_at: "2026-11-05 10:00:00 +0800",
  };
  fields.x_signature = await signature(fields, "sigkey");
  const callback = () =>
    worker.fetch(
      new Request("https://pay.example.workers.dev/billplz/callback", {
        method: "POST",
        body: new URLSearchParams(fields),
      }),
      env,
    );
  return { bill, callback };
}
const emailsSent = (calls) =>
  calls
    .filter((c) => c.url === "https://api.resend.com/emails")
    .map((c) => ({ ...JSON.parse(c.init.body), headers: c.init.headers }));

test("a paid order emails the customer and the shop, once each", async () => {
  const { env, store, calls } = setup({ emails: true });
  const { bill, callback } = await paidOrder(env, {
    notes: "Leave with <the guard> & call",
  });
  assert.equal(emailsSent(calls).length, 0); // nothing before payment
  assert.equal((await callback()).status, 200);
  const [toCustomer, toShop] = emailsSent(calls).sort((a) =>
    a.to[0] === customer.email ? -1 : 1,
  );
  assert.equal(emailsSent(calls).length, 2);
  assert.deepEqual(toCustomer.to, [customer.email]);
  assert.equal(toCustomer.from, "Teasire <orders@example.com>");
  assert.equal(toCustomer.reply_to, business.business.email);
  assert.match(toCustomer.subject, new RegExp(bill.ref));
  assert.ok(toCustomer.text.includes("10 × " + tea));
  assert.ok(toCustomer.text.includes("Total paid: RM" + oneBag.toFixed(2)));
  assert.ok(toCustomer.text.includes(customer.address));
  assert.ok(toCustomer.text.includes(business.business.registeredName));
  // What the customer typed can't add markup to the email.
  assert.ok(
    toCustomer.html.includes("Leave with &lt;the guard&gt; &amp; call"),
  );
  assert.ok(!toCustomer.html.includes("<the guard>"));
  assert.equal(toCustomer.headers.authorization, "Bearer resend-key");
  assert.equal(
    toCustomer.headers["idempotency-key"],
    "teasire-" + bill.ref + "-customer",
  );
  assert.deepEqual(toShop.to, [business.business.email]);
  assert.equal(toShop.reply_to, customer.email);
  assert.ok(toShop.text.includes("60123456789"));
  const saved = JSON.parse(store.get("bill:abc123"));
  assert.ok(saved.emails.customer && saved.emails.shop);

  // Billplz repeating its message, or the customer coming back, sends nothing more.
  await callback();
  const status = await (
    await worker.fetch(new Request("https://x/bills/abc123"), env)
  ).json();
  assert.equal(status.emailed, true);
  assert.equal(emailsSent(calls).length, 2);
});

test("no emails while the site's switch is off", async () => {
  const { env, store, calls } = setup({ emails: true, siteSwitch: false });
  const { callback } = await paidOrder(env);
  assert.equal((await callback()).status, 200);
  assert.equal(emailsSent(calls).length, 0);
  assert.equal(JSON.parse(store.get("bill:abc123")).status, "paid");
});

test("an email failure doesn't lose the payment, and is retried", async () => {
  const failing = setup({ emails: true, resendStatus: 500 });
  const { callback } = await paidOrder(failing.env);
  // Not a 200, so Billplz sends its message again.
  assert.equal((await callback()).status, 503);
  const order = () => JSON.parse(failing.store.get("bill:abc123"));
  assert.equal(order().status, "paid");
  assert.equal(order().emails, undefined);
  // When it does, the emails are tried again.
  assert.equal((await callback()).status, 503);
  assert.equal(emailsSent(failing.calls).length, 4);
  // They are also tried when the customer comes back to the site.
  failing.setResend(200);
  const status = async () =>
    (
      await worker.fetch(new Request("https://x/bills/abc123"), failing.env)
    ).json();
  assert.deepEqual([(await status()).emailed, order().status], [true, "paid"]);
  assert.ok(order().emails.customer && order().emails.shop);
  assert.equal(emailsSent(failing.calls).length, 6);
  // Once sent, never again.
  assert.equal((await callback()).status, 200);
  await status();
  assert.equal(emailsSent(failing.calls).length, 6);
});

test("an old order's emails are not sent when its page is opened again", async () => {
  const { env, store, calls } = setup({ emails: true, resendStatus: 500 });
  await (await paidOrder(env)).callback();
  const order = JSON.parse(store.get("bill:abc123"));
  order.createdAt = new Date(Date.now() - 25 * 3600 * 1000).toISOString();
  store.set("bill:abc123", JSON.stringify(order));
  const tried = emailsSent(calls).length;
  await worker.fetch(new Request("https://x/bills/abc123"), env);
  assert.equal(emailsSent(calls).length, tried);
});

test("a store that refuses a second quick save doesn't fail the payment", async () => {
  const { env, store, calls } = setup({ emails: true });
  const { callback } = await paidOrder(env);
  const put = env.ORDERS.put;
  let saves = 0;
  env.ORDERS.put = async (...args) => {
    if (++saves > 1) throw new Error("KV PUT failed: 429 Too Many Requests");
    return put(...args);
  };
  assert.equal((await callback()).status, 200);
  assert.equal(saves, 2);
  assert.equal(emailsSent(calls).length, 2);
  assert.equal(JSON.parse(store.get("bill:abc123")).status, "paid");
});

test("order emails read well as plain text", () => {
  const { customer: mail } = orderEmails(
    {
      ref: "TS-261105-K7QM",
      billId: "abc123",
      paidAt: "2026-11-05 10:00:00 +0800",
      items: [{ name: tea, qty: 80, price: per10 * 8 }],
      customer: { ...customer, phone: "60123456789", notes: "" },
      tea: per10 * 8,
      delivery: 0,
      total: per10 * 8,
    },
    business,
  );
  assert.ok(mail.text.includes("Delivery (Peninsular Malaysia): Free"));
  assert.ok(!mail.text.includes("Your note"));
  assert.ok(!/undefined|null|\[object/.test(mail.text + mail.html));
});

test("only the website may create bills", async () => {
  const { env } = setup();
  const r = await worker.fetch(
    post(
      "/bills",
      { items: [{ name: tea, qty: 10 }], customer },
      "https://evil.example",
    ),
    env,
  );
  assert.equal(r.status, 403);
});

test("X Signature source string matches Billplz's documented example", () => {
  assert.equal(
    signatureSource({
      amount: "200",
      collection_id: "inbmmepb",
      due_at: "2020-12-31",
      email: "api@billplz.com",
      id: "W_79pJDk",
      mobile: "",
      name: "MICHAEL API V3",
      paid_amount: "0",
      paid_at: "",
      paid: "false",
      state: "due",
      url: "http://www.billplz.com/bills/W_79pJDk",
      x_signature: "ignored",
    }),
    "amount200|collection_idinbmmepb|due_at2020-12-31|emailapi@billplz.com|idW_79pJDk|mobile|nameMICHAEL API V3|paid_amount0|paid_at|paidfalse|statedue|urlhttp://www.billplz.com/bills/W_79pJDk",
  );
});
