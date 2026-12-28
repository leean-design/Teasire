# Teasire website

A multi-page static website built with HTML, CSS and browser JavaScript, hosted on GitHub Pages at https://leean-design.github.io/Teasire/.

## Main files

- `dist/site.js`: page content, tea catalogue, blend builder, cart and interactions.
- `dist/site.css`: base design and styles.
- `dist/enhancements.css`: accessibility, mobile and shopping improvements, and the page transitions. The shared heading sizes come from three variables near its end: `--type-title` (page titles), `--type-section` (section headings) and `--type-panel` (panel titles), each with a phone size. Headings that keep sizes of their own include Home's film title (`.film-hero h1`); a tea's name on its own page (`.product-details h1`), on its card (`.product h3`), in the bag (`.cart-item h3`) and on the Discovery card (`.spin-body h2`); the Policies page's section headings (`.policy h2`, 30px); and the card titles on Subscriptions and Pricing, which are plain `h3`s (20px).
- `dist/transitions.js`: the page transitions. Click a tea card and its photo and name fly into the tea's page; going back flies them into the card again. Moving along the menu, the line under it glides to the new item and the page sweeps in from that side; leaving the phone menu, the page rises in. Each new page's opening lines arrive one after another. It runs in Chrome, Edge and Safari; other browsers change page normally.
- `dist/*.html`: generated page documents, including individual tea pages. Each page's title and description (shown in search results and when its link is shared) are the `<title>` and `<meta name="description">` in its own file: edit them there, and the preparation script keeps them. The tea pages (`tea-*.html`) are the exception: theirs are rebuilt from the tea's `name`, `blend`, `price` and `description` in `dist/site.js`. `404.html` is the page shown for an address that doesn't exist.
- `dist/assets/`: all photos, the magpie logo and its icons (`teasire-tab-icon.png` for browser tabs and `teasire-touch-icon.png` for phone home screens: the magpie on white, so it shows on dark backgrounds too), the two tea films (the pouring film at the top of the home page, and the osmanthus film and its still further down; both are silent), and DuitNow QR. Each tea photo in `assets/clean/` has smaller `-480` and `-800` copies, which browsers download instead of the full-size original wherever a smaller one is enough. The full-size originals are saved as WebP at quality 82 (method 6).
- `dist/assets/fonts/`: the site's two typefaces, Lora (with its italic) and Montserrat, as files of its own (both are free to use and share under the SIL Open Font License). `site.css` names them at its top. `lora.woff2`, `lora-italic.woff2` and `montserrat.woff2` hold the letters the site's own words use; the `-latin-ext` and `-vietnamese` files are fetched only when a visitor types a name with such letters (Łucja, Nguyễn). Other alphabets show in the device's own typeface. Until the fonts arrive, the words show in Arial and Times New Roman sized to take the same space (`Montserrat fallback` and `Lora fallback` in `site.css`), so lines don't move when the site's fonts take over. Nothing on the site is loaded from another company's servers.
- `dist/assets/share/`: the wide picture shown when a page's link is shared on WhatsApp or social media: one per tea, and `teasire.jpg` (three teas side by side) for every other page.
- `dist/assets/ingredients/`: 400px close-ups of each Blend Studio ingredient, cut from the tea photos (each ingredient's `photo` in `dist/site.js`). "Meet the ingredients" on Our Story shows them too, with each one's name and `taste` ("Fresh · Light") from the same list.
- `dist/config/payments.json`: turns online payment (Billplz) on or off and holds the payments worker's address. See "Online payments (Billplz)" below.
- `dist/config/prices.json`: generated from `site.js` by the preparation script. The payments worker charges from it.
- `worker/`: the small Cloudflare Worker that creates Billplz bills and records paid orders.
- `dist/config/business.json`: WhatsApp number, business details shown in the footer and on the Policies page, holiday closing dates, and manual DuitNow payment settings.
- `scripts/prepare-site.mjs`: refreshes initial HTML, sharing metadata and sitemap after content edits.
- `scripts/make-photo-sizes.py`: creates the smaller copies of any new tea photo, and the pictures shown when pages are shared.
- `scripts/prepare-story-film.py`: puts a new osmanthus film (and its still) on the home page.

## Preview locally

From this folder run:

```sh
python -m http.server 8000 --directory dist
```

Open http://localhost:8000 in a browser. Python is required for this preview command; no dependency installation is needed. (The not-found page, `404.html`, is written for the live address and reads its files from `/Teasire/`, so in this preview it appears without its styles.)

## Edit content

Edit `dist/site.js` and the CSS files. After content edits, run:

```sh
node scripts/prepare-site.mjs
```

Pages show the HTML this script saves, and the browser doesn't redraw them, so always run it after changing `site.js` (the deploy runs it automatically). The script also links each stylesheet and script with a `?v=` code made from its contents, so after a deploy no browser pairs a new page with an old file it kept; run it after changing a CSS file too. If it finds a mistake (a slip in `site.js`, `transitions.js` or a settings file, say), it stops and says what to fix, and a deploy leaves the live site as it was. The preparation script requires Node.js 22 or later. When changing domains, update the `origin` value in the script before regenerating pages.

Keep the code formatted so pull request diffs stay readable:

```sh
npx prettier@3 --write dist/site.js dist/transitions.js dist/site.css dist/enhancements.css scripts/prepare-site.mjs
```

The generated `dist/*.html`, `sitemap.xml` and `robots.txt` files are collapsed in pull request diffs (see `.gitattributes` at the repository root).

### Change prices

Prices are in RM per pack of 10 teabags, in `dist/site.js`:

- `price` on each tea in the `teas` list.
- `customBlendPrice` for blends made in the Blend Studio.
- `maxQty` (500): the most teabags of one tea or blend the bag takes; past it, visitors are asked to message on WhatsApp. Prices in the bag show commas between thousands (RM1,250.00); in sentences, whole ringgit go without cents (RM20, RM8).
- `freeDeliveryFrom` (RM150) and `freeDeliveryLocations` (Peninsular Malaysia): orders of that amount and above, delivered there, get free delivery. The bag, the WhatsApp order and every page that mentions free delivery follow these two values. With delivery to one of those places chosen, the bag says how much more tea brings free delivery ("RM30.00 more for free delivery.").
- `deliveryFees`: the delivery fee for each location. The bag adds it to the total and the Policies page lists it. The tea pages, the Pricing page, the FAQ and the bag also state the fees in words, built from this same list (`deliveryFeesText`), so a change here reaches every mention. The current fees (RM8 Peninsular Malaysia, RM15 Sabah, Sarawak and Labuan) are provisional until the courier's rates are confirmed.

The payments worker charges from `config/prices.json`, which the preparation script writes from these values. After changing any of them, publish the site, then deploy the payments worker again (Actions → "Deploy payments worker"), so online payments charge the same total as the bag.

### Business details and shop policies

- Business details live in `dist/config/business.json` under `business`: `registeredName`, `registrationNumber` (SSM), `email`, `address`, and full `https://` links for `instagram`, `facebook` and `tiktok`. Empty values are hidden. The footer of every page shows "Teasire is operated by" the registered name with its SSM number, then the WhatsApp number (`whatsappNumber`); the Contact section of the Policies page shows the WhatsApp number, email and address. The WhatsApp button's panel on every page and the bag page's Touch ’n Go / DuitNow QR card (from `touchNGo`: `enabled`, `merchantName`, `qrImage` and `paymentLink`) are also set from this file. The preparation script writes all of these into each page's HTML, so visitors see them from the first moment, and a page written this way doesn't fetch the file again (only an older copy of a page does, to fill them in): run the script after changing the file (the deploy runs it too). The card shows the QR only with `enabled` and `merchantName` set, and a `qrImage` under `assets/` (named with letters, digits, `-`, `_` and `.` only, no spaces) or a `paymentLink` starting `https://payment.tngdigital.com.my/` or `https://pay.tngdigital.com.my/`; otherwise it says "Not active yet". The script stops if the `qrImage` file is missing, and warns if its name can't be used.
- Write `whatsappNumber` with the country code first and no 0 in front: 012-345 6789 is `60123456789`. The script stops if the number, or `email`, can't be used; leave either empty to hide it.
- The chat in the WhatsApp button's panel starts "I would like to ask about your teas"; opened from a tea's own page, it names that tea.
- For a holiday, fill in `closed`: `from` and `to` are the first and the last closed day, written as year-month-day (`2027-02-05`), and `reason` is the holiday's name (it can stay empty). A note then says "We’re closed 5–10 February for Chinese New Year. Orders made then are packed from 11 February." on the bag page, on each tea's page and under Delivery in Policies. It appears by itself two weeks before the first closed day and goes after the last, by Malaysia's date, so nothing needs changing back. The script stops if the dates can't be right, and says so if they have passed. Leave both dates empty for no note.
- The privacy text describes what the site really does, so change the two together: parts marked `online-only` show only while online payment is on (or in test mode), and `email-only` only while order emails are on. If you add a service that receives customers' details (analytics, another payment or email provider), add it to the privacy text in the same change.
- Search engines get each tea's name, photo, price and availability, and the shop's details on the home page, from hidden notes the preparation script writes into the pages (`teaData` and `shopData` in `scripts/prepare-site.mjs`). They follow `site.js` and `business.json` automatically. Every tea is listed as in stock.
- The delivery, returns, cancellation, terms and privacy text is in the `policies()` function in `dist/site.js`, with delivery fees in `deliveryFees` near the prices. The owner confirmed the packing and delivery times and the returns and refunds rules on 28 December 2026. The cancellation and terms text is still as first drafted: check it matches how the shop runs. The packing and courier times are worded once, in `packingText` and `courierText` near the prices: the Policies page and the bag page's "What happens next" line both use them. The links at the top of the Policies page are written out in `policies()`: when you add a section, add its link there too (pointing at the section's `id`).

### Online payments (Billplz)

Once it is switched on, customers can pay by FPX online banking, card or eWallet through [Billplz](https://www.billplz.com). DuitNow QR and WhatsApp keep working alongside it. Online payment stays hidden until `enabled` is `true` in `dist/config/payments.json`.

How it works: the checkout page sends the bag and delivery details to the worker in `worker/`. The worker prices the order from `config/prices.json` (never from the browser), creates a Billplz bill with an order reference such as `TS-261105-K7QM`, and sends the customer to Billplz to pay. Billplz then tells the worker the bill is paid (the message is checked with the X Signature key) and brings the customer back to the checkout page, which shows the result, empties the bag and offers a WhatsApp message with the full order. Paid orders are kept in Cloudflare KV for about 13 months, and orders never paid for 90 days. The worker takes at most 10 orders a minute from one internet address (`BILL_LIMIT` in `worker/wrangler.toml`), and only teas in the price list and blends from the Blend Studio.

Easiest setup, no terminal: add the repository secrets listed at the top of `.github/workflows/deploy-payments.yml`, then go to Actions → "Deploy payments worker" → Run workflow. It only deploys what is on `main`, so merge changes to `worker/` first; a run from another branch is skipped. It creates the order store, deploys the worker, sets its secrets and shows the worker address in the run summary. Put that address in `apiUrl` in `dist/config/payments.json`, then do steps 6 and 7 below. A new Cloudflare account must first pick its `workers.dev` subdomain: open Workers & Pages in the Cloudflare dashboard once.

Or set it up from your own computer (Node.js 22 or later, run from `worker/`):

1. Open a Billplz account. Test first with a [Billplz sandbox](https://www.billplz-sandbox.com) account.
2. In Billplz, create a collection and copy its ID into `BILLPLZ_COLLECTION_ID` in `worker/wrangler.toml`. Under Settings → Keys & Integration, turn on X Signature.
3. Log in to Cloudflare and create the order store, then uncomment the `[[kv_namespaces]]` lines in `wrangler.toml` and paste the `id` it prints:
   ```sh
   npx wrangler@4 login
   npx wrangler@4 kv namespace create teasire-orders
   ```
4. Add the secrets (each command asks for the value):
   ```sh
   npx wrangler@4 secret put BILLPLZ_API_KEY
   npx wrangler@4 secret put BILLPLZ_X_SIGNATURE
   npx wrangler@4 secret put ADMIN_TOKEN
   ```
5. Deploy with `npm run deploy`. Put the `https://….workers.dev` address it prints in `apiUrl` in `dist/config/payments.json`. Leave `enabled` as `false` for now.
6. Pay a test order with the sandbox. While `enabled` is `false`, online payment shows only to you: open `checkout.html?testpay=1` (it stays on until the tab is closed or you open `?testpay=0`). Sandbox orders take no money: their references start with `TEST-` instead of `TS-`, and they are marked `"test": true` in `/orders`.
7. When it works, go live, in this order: change `BILLPLZ_API` in `wrangler.toml` to `https://www.billplz.com`, replace the collection ID and the secrets with the live ones, and deploy the worker again. Only then set `enabled` to `true` in `dist/config/payments.json` and publish the site. The preparation script stops if `enabled` is `true` while `wrangler.toml` still names the sandbox.

To see recent orders with names, addresses and payment status:

```sh
curl -H "Authorization: Bearer YOUR_ADMIN_TOKEN" https://YOUR-WORKER.workers.dev/orders
```

Paid bills also appear in the Billplz dashboard, with the order reference and delivery address on each one. If you move the site to another domain, update `SITE_URL` in `wrangler.toml` too. While online payment is off, the bag page doesn't show its "Online banking, card & eWallet" row, and the email box is optional; once it is on, the row appears by itself and an email is required (Billplz sends its receipt there). Once online payment is on, also update the FAQ's answer to "Can I pay by card?" in `about()` in `site.js` ("Not at the moment. Send your order on WhatsApp from your bag, then pay the total by DuitNow QR and send us the receipt."), and if you like, the tea pages' "Order on WhatsApp and pay by DuitNow QR." under "Delivery & payment" in `product()`.

#### Order emails

When an order is paid online, the worker can email the customer a confirmation (items, total, delivery address) and the shop a notice with the full order. This is separate from Billplz's own payment receipt. It is off until all three of these are done:

1. Open a [Resend](https://resend.com) account and verify the domain the emails will come from (Resend → Domains shows the DNS records to add). `ORDER_EMAIL_FROM` in `worker/wrangler.toml` must be an address on that domain.
2. Create a Resend API key and add it as the repository secret `RESEND_API_KEY` (or `npx wrangler@4 secret put RESEND_API_KEY`), then deploy the worker again.
3. Set `"orderEmails": true` in `dist/config/payments.json`. The worker reads this switch from the published site, and the same switch shows the privacy notice's line about Resend, so emails are never sent without the notice saying so.

The shop's notice goes to `business.email` in `dist/config/business.json`; replying to it writes to the customer. Each email is sent once per order, and which ones went out is recorded on the order (`emails`) in `/orders`. If an email can't be sent, the payment is still recorded. The email is tried again when Billplz repeats its message (the worker's answer asks it to), and when the customer comes back to the bag page from paying, for a day after the order.

Run the worker's tests with `npm test` in `worker/`.

Testing tips: test payments only work from the published site (`https://leean-design.github.io/Teasire/checkout.html?testpay=1`), because the worker only takes orders from there, and from a network that can reach `*.workers.dev`. From a local preview, or with the worker's address blocked, the checkout says it couldn't reach the payment service and nothing is charged. In the Billplz sandbox, choose Simulator → Billplz → Proceed to pay, then "Successful payment" or "Failed payment".

### Add a new tea

1. Save its photo as `dist/assets/clean/11_Tea_Name.webp`, 1086 × 1448 pixels.
2. Create the smaller copies and the picture for sharing (needs Python with Pillow: `pip install Pillow`):

   ```sh
   python scripts/make-photo-sizes.py
   ```

3. Add the tea to the `teas` list in `dist/site.js`, and its `id` to any `moods` it suits (see "The tea wheel" below). Its `line` is one short sentence in the tea's own voice ("Head in the clouds, cup in hand."): it shows under the name on the tea's page, on the wheel's card, and in the message that shares the tea; leave it out and nothing shows. Then run `node scripts/prepare-site.mjs` to create its page.

Each tea page says how to brew the tea and whether it has caffeine, worked out from the tea leaf in its `ingredients` ("Green tea", "Oolong tea" or "Black tea") with the figures in `brewGuides` in `dist/site.js`. Any ingredient with the word "tea" in it counts as tea leaves, so that tea is always said to contain caffeine. A blend of flowers or fruit with no tea leaves needs `caffeine: false` in its entry (only once whoever blends it confirms there are none, as the owner did for Dreamy Osmanthus and Sweet Talk Pandan on 28 December 2026): it is then called naturally caffeine-free and brewed by the `"no tea leaves"` row (95°C for 4–5 minutes). A new kind of tea leaf (white tea, say) needs its own row in `brewGuides` for its page to show a brewing guide; until then the page leaves the guide out. The Blend Studio's summary uses the same figures for a custom blend, by the tea base chosen. A single tea can differ from its row with its own `brew`, for example `brew: { temp: 85, time: "2" }`. Under the guide, one line says how to have the tea iced (`icedText`, the same for every tea). The figures are the usual ones for each kind of tea: check them against how you brew.

The preparation script stops with an error if a photo's copies are missing, so a deploy never publishes broken images.

The picture for sharing is a wide band cut from the photo, around the cup. If it cuts a new photo badly, set where its middle should sit in `SHARE_MIDDLE` in `scripts/make-photo-sizes.py`, delete the picture from `dist/assets/share/` and run the script again.

### Remove a tea

1. Delete its entry from the `teas` list in `dist/site.js`, its `id` from any `moods`, and any line for it in `formerNames`.
2. Delete its page, `dist/tea-<id>.html`. The preparation script stops until you do, so an old page never stays online.
3. Run `node scripts/prepare-site.mjs`. Old links to the tea then show the "Page not found" page, and a bag that still holds it leaves it out and says so.

### Rename a tea

Change its `name` in `dist/site.js` and keep its `id`, so its page keeps its address. Then add the old name to `formerNames` in the same file, with the tea's `id` (`"Old Name": "oolong-rose"`): bags saved before the change follow the new name. Without that line, the tea drops out of those bags.

### The tea wheel (Discovery page)

On the Discovery page (`discover.html`), visitors choose a mood and spin a wheel of the teas that suit it. Wherever the wheel stops, 10 teabags of that tea go straight into the bag, and a card pops up with the tea's photo, its line and description (on short screens the line alone, so the card fits), Undo, and a link to the bag. "Surprise me" spins all the teas. Names on the lower half of the wheel are turned the right way up, and once the wheel stops they turn again to read upright where they now sit.

The moods are the `moods` list in `dist/site.js`: each has a `chip` (its button), a `name`, the `teas` on its wheel (by `id`) and the `line` shown under the buttons ("Rosy & expressive · 4 blends with rose"). A mood without `teas` holds every tea. The "Caffeine-free" mood is the exception to listing by `id`: it holds every tea marked `caffeine: false` with no tea leaves (`caffeineFree` in `dist/site.js`), and is left out while there are fewer than two (a wheel needs a choice). Each slice shows the tea's photo, with its name on a white ring round the edge. A wheel with fewer than six teas shows each tea more than once, so it still looks full. The first spin takes about 7 seconds to the card; spinning again takes about 4.

### Hidden pages

Three pages are hidden until they are ready: Aroma Bags (`aroma.html`), Subscriptions (`subscriptions.html`) and Gifts (`gifts.html`). They are left out of the menus, the sitemap and search results, but their addresses still open them, for previewing.

To bring one back, take its file off the `noindex` list in `scripts/prepare-site.mjs` and run the script. For Aroma Bags or Subscriptions, also add it to `navItems` in `dist/site.js` (`["aroma.html", "Aroma Bags"]` or `["subscriptions.html", "Subscription"]`, in the place it should take in the menu), and its key (`"aroma"` or `"subscriptions"`) to `ORDER` in `dist/transitions.js` at the same place, so changing page sweeps the right way. Gifts had no place in the menu: link to it from wherever it should be found. When Subscriptions returns, put its question ("Are subscriptions available?") back in the FAQ in `about()` too, with an answer for customers.

### The pouring film

At the top of the home page, tea pours over ice in a silent 10-second film (`dist/assets/teasire-pouring-film.mp4`). Three stills go with it:

- `teasire-pouring-first.webp`: the film's first frame. It shows until the film plays, and the film fades in over it, so the change can't be seen. The home page asks for it before anything else.
- `teasire-pouring-poster.jpg`: the warm mid-pour photo, shown instead to visitors who prefer less motion, have Data Saver on, or whose browser won't start films by itself (an iPhone in Low Power Mode).
- `teasire-pouring-glow.jpg`: a tiny copy of the poster, blurred into the glow behind the film on computers.

If you replace the film, save it small (silent, about 1.1 MB), then remake the first still from it, and the glow from the poster (needs ffmpeg, and Python with Pillow). Put the new film at `new-film.mp4` first:

```sh
ffmpeg -i new-film.mp4 -c:v libx264 -preset veryslow -tune film -crf 24 -x264-params aq-mode=3 -pix_fmt yuv420p -movflags +faststart -an dist/assets/teasire-pouring-film.mp4
ffmpeg -i dist/assets/teasire-pouring-film.mp4 -frames:v 1 first.png
python -c "from PIL import Image; Image.open('first.png').convert('RGB').save('dist/assets/teasire-pouring-first.webp', 'WEBP', quality=80, method=6)"
python -c "from PIL import Image; Image.open('dist/assets/teasire-pouring-poster.jpg').resize((72, 128)).save('dist/assets/teasire-pouring-glow.jpg', quality=72)"
```

Then delete `first.png` and `new-film.mp4`. Visitors who prefer less motion or have Data Saver on see the poster and don't download the film unless they tap it. For a new poster, save a frame from the middle of the film as `teasire-pouring-poster.jpg` (720 × 1280) before the last command.

### The osmanthus film

On the home page, beside "Nothing to rush", osmanthus blossoms drift down into a glass of tea in a silent 9-second loop (`dist/assets/teasire-osmanthus-film.mp4`, about 0.7 MB, made with Runway from the osmanthus oolong photo). It plays while it is on screen and only downloads then; tapping it plays or pauses it. Until it plays, and for visitors who prefer less motion or have Data Saver on, a still of its first frame shows instead (`dist/assets/teasire-osmanthus-still.webp`, with a `-480` copy for phones), so the change from still to film can't be seen.

To use a new film, for example another one from Runway (portrait, with a still camera), run this with the path of the video (needs Python with Pillow: `pip install Pillow`, and ffmpeg):

```sh
python scripts/prepare-story-film.py path/to/video.mp4
```

It replaces the film and the still together. It makes the film loop smoothly by fading its last second into its first, crops it to 3:4, and compresses it for the web.

## Publish changes

Every change merged into `main` goes live automatically. The `Deploy website` workflow in `.github/workflows/deploy-pages.yml` runs the preparation script and publishes `dist/` to GitHub Pages, usually within a couple of minutes. The published CSS files go out without their comments, so pages show sooner; the ones here keep them.

To make a change:

1. Create a branch, edit the files, and preview locally.
2. Commit, push the branch, and open a pull request into `main`.
3. Wait for the pull request's "check" to go green (`.github/workflows/check.yml`). It looks for slips in the scripts, runs the preparation script, makes sure the pages it writes are in the pull request, and runs the payments worker's tests. If the pages are out of date, run `node scripts/prepare-site.mjs` and commit what changes.
4. Once the pull request is reviewed and merged, the site updates. Progress shows in the repository's **Actions** tab.

One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. To stop a pull request being merged while its check is red, protect `main` under **Settings → Branches** and require the status check named `check`.

## Older phones

The site is tested back to the browser engines of Safari 15.4 (from 2022) and Chrome 83 (from 2020). Three things keep it working there:

- `site.js` starts with `"use strict"`, which must stay the first line of code. Without it, Safari before 17.4 can't find some of the script's own variables, and the tea wheel never spins on those iPhones.
- The two `@supports not` blocks near the end of `enhancements.css` give older phones the sizes and positions they can't work out for themselves. Newer ones ignore them.
- The script does without what those browsers lack: `replaceAll`, `.at()`, `replaceChildren`, and `animate()` with a first or last step left out. The styles use `:has()` only where nothing is lost without it.

## Payments and data

Visitors send their order, with prices and a total, to Teasire on WhatsApp. Each prepared order starts with "Teasire order" and an order number such as `WA-261114-K7QM`, which the receipt message repeats; Blend Studio blends are marked as custom blends in it. The order number is worked out from the order and the date in the visitor's browser, so preparing the same order twice gives the same number. Once an order is finished, the next one from that browser on the same day ends in `-2`, then `-3`, even if it reads the same ("Order again"). We keep no list of orders. Customers pay by DuitNow QR when they order; we check each payment by hand before confirming the order. Card checkout and automatic billing are not connected. The cart and saved blends are held in the visitor's browser, not a server database. What the customer types under "Your details" is kept in that browser tab (`sessionStorage`, as `teasire-details`) until the tab closes, so adding another tea doesn't lose it. The number of a prepared order is kept in the tab too (`teasire-prepared`): a phone often loads the page again after WhatsApp or a banking app, and the order is then shown again, ready to pay, as long as the bag and the details still make the same order. The phone number must have 9 to 15 digits and the address a 5-digit postcode; the email is optional while online payment is off. Because each delivery location has its own fee, the postcode must also belong to the location chosen (`postcodeZone` in `site.js`: 87 is Labuan, 88 to 91 Sabah, 93 to 98 Sarawak, and lower numbers Peninsular Malaysia); if it doesn't, the form says which region it is in and asks the customer to put one of them right. The number in "Lot 12345" is not taken for a postcode. The form writes what a box still needs under that box, in its own words (`needs` in `site.js`), because browsers don't always show their own message.

The site can't tell when a WhatsApp order has been sent and paid, so the bag page asks. When the customer presses "Send my order on WhatsApp" (or "Copy order"), the order's teas, number and date are kept in their browser (`localStorage`, as `teasire-last-order`; nothing about the customer), and "Empty my bag" appears under the payment steps. An empty bag then shows "Your last order" with "Order again". If the bag is changed instead, or still has any of those teas on a later visit, a note under the total says so ("Your order of 16 December is still in your bag…") and offers to take them out, so they aren't ordered twice. The Privacy section on the Policies page says what is kept: change the two together.

"Share on WhatsApp", on each tea's page and in the Blend Studio, opens WhatsApp with a message and a link for the visitor to send to whoever they choose; nothing goes to Teasire. A shared blend's link holds only its choices, `blend-studio.html?blend=green-jasmine-rose` (or `?blend=oolong-osmanthus` with no extra note), and opens the Blend Studio with the same recipe; anything else after `?blend=` is ignored. The blend's name goes in the message only, so a link can never put words of its own on the site.

On phones and tablets, the round WhatsApp and bag buttons slip away below the screen while the page is scrolled down, and come back when it is scrolled up, at the foot of the page, or when the keyboard reaches them. At the top of a page the round bag button waits, as the header's bag is there. The WhatsApp button waits there too on pages where it would cover a price, a tea's name or the blend (`roundButtonsWait` in `site.js`), and on every page on tablets. In the Blend Studio on phones and upright tablets, a slim bar at the top keeps the blend in view while the live preview is scrolled away. On computers the bag stays in view beside the order form and the payment steps; a bag taller than the window moves with the page until its total shows. Every page asks for the two main font files (`lora.woff2` and `montserrat.woff2`) straight away, so the text rarely changes typeface after it appears. The year in the footer follows the calendar by itself.

## Audit improvements

Improved mobile navigation and keyboard focus; larger readable text and tap targets; direct WhatsApp order drafts; saved blend reuse; cross-tab cart synchronization; same-phone QR download; initial page HTML and product metadata. Existing photographs and video are preserved.
