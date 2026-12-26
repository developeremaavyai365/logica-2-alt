# Logica Infoway website: change record

Every change to the live website, its server, its domain settings or its
product data goes in here: **what it was before, what we changed, why, who
asked for it, and what the result was**. Newest changes are at the top.

Code changes also have an exact, timestamped entry in the project's Git
history (the "Commit" column), which nobody can quietly edit afterwards.

How to read each entry:

- **Before:** how things stood before the change.
- **Change:** exactly what was changed.
- **Result:** what was checked afterwards, and what it showed.
- **Undo:** how to put it back if needed.

All times are India time (IST).

---

## Snapshot: domain settings (DNS) before any change at DomainOnAir

Taken on **16 Dec 2026, about 2:30 PM**, from Google's public DNS (8.8.8.8),
*before* anyone made changes in the Eastern Logica Infoway cPanel. This is how
the domain was found.

| Record | Name | Value | What it is for |
|---|---|---|---|
| Nameservers | logicainfoway.com | ns789.domainonair.com, ns790.domainonair.com | DNS is managed at DomainOnAir (cPanel) |
| A | logicainfoway.com | 216.198.79.1 | Website (Vercel) |
| CNAME | www | 33150e9f9d0bb134.vercel-dns-017.com | Website (Vercel) |
| CNAME | api | d57evfq0.up.railway.app | Shop server (Railway) |
| MX | logicainfoway.com | SMTP.GOOGLE.com (priority 1) | Company email (Google) |
| CNAME | mail | ghs.googlehosted.com | Google mail page |
| TXT | logicainfoway.com | v=spf1 include:_spf.google.com ~all | Email sender check (SPF) |
| TXT | logicainfoway.com | 0F4D3AB99DCE95C54189712F41E541E1 | Already there; purpose unknown, left as it is |
| TXT | _dmarc | v=DMARC1; p=none; | Email reporting (DMARC) |
| TXT | _vercel | vc-domain-verify=www.logicainfoway.com,03ef9a09dd4a6238a97b | Vercel ownership check for www |
| TXT | _vercel | vc-domain-verify=logicainfoway.com,55598e2863a852aa46b5 | Vercel ownership check for the main domain |
| A | cpanel | 66.116.199.138 | DomainOnAir server (cPanel) |
| A | webmail | 66.116.199.138 | DomainOnAir server (webmail) |
| — | shop | *(does not exist yet)* | — |

Also found as it was: **no Google email signing record (DKIM)** at
`google._domainkey`. We have not changed this.

---

## 26 Dec 2026

### 10:35 AM: board meeting outcome of 24 December added
- **Asked by:** Armaan ("upload the outcome under announcement and board meeting both"). **Commit:** bbf351c.
- **Before:** the newest entry under Board Meeting was the outcome of
  14 November 2026, and under Corporate Announcement the director resignation
  of 20 December 2026.
- **Change:** the signed 6-page PDF "Outcome of the Board Meeting held on
  Thursday, December 24, 2026" was uploaded once and listed at the top of both
  sections. Nothing else changed.
- **Result:** checked on www.logicainfoway.com at 10:37 AM: it is first in both
  lists, and the PDF that opens is identical to the file supplied. The website
  and the shop pages respond.
- **Undo:** revert the commit.

## 16 Dec 2026

### ~3:30 PM: switch-over, the shop moves to shop.logicainfoway.com
- **Asked by:** Armaan ("Switch it over"). **Commit:** cf3c378. **Server change:** Railway, service logica-2-alt.
- **Before:**
  - www.logicainfoway.com was one combined site, with the shop, cart and login in its menu.
  - shop.logicainfoway.com worked but was hidden from search engines.
  - Order and account emails linked to https://logicainfoway.com.
- **Change:**
  - The company site's menu and footer have a **Shop online** button. The cart, wishlist and login are no longer on it.
  - On www.logicainfoway.com, every shop page (/shop, /shop/…, /product/…, /cart, /wishlist, /checkout, /orders, /profile, /addresses, /security, /login, /signup, /forgot-password, /reset-password, /verify-email, /admin) **permanently redirects** to the same page on shop.logicainfoway.com. /shop goes to the shop home, and filters such as ?brand= are kept.
  - The shop address may now be listed by search engines (the noindex header was removed).
  - Railway `FRONTEND_URL`: https://logicainfoway.com → **https://shop.logicainfoway.com**. Links in order and account emails (verify email, reset password, order pages) now open the shop. The server redeployed at 3:25 PM, status SUCCESS.
- **Result (checked ~3:35 PM):**
  - The company home, About and Investor Relations load normally, with the new menu and the "Shop online" button.
  - Old links checked: /shop, /shop?brand=Apple, /shop/mobile-phones, a product page, /cart, /login, /reset-password?token=…, /admin/products and an old retired product page. Each lands on the right page of the shop.
  - Clicking a Shop button on the company home page opens the shop.
  - On the shop address, /about and /investor/… go to www.logicainfoway.com.
  - The shop server's catalogue answers normally.
- **Known side effect:** carts are saved per address, so items left in a cart on the old address don't appear on the shop. Logins carry over.
- **Undo:** set `SPLIT_LIVE = false` in src/site.ts, remove the www-host shop redirects at the top of vercel.json, and set `FRONTEND_URL` back to https://logicainfoway.com.

### ~3:20 PM: shop address added at DomainOnAir (cPanel)
- **Asked by:** Armaan, for the shop and company website split.
- **Done by:** Armaan, in the cPanel of account `logicainfoway` (server 66.116.199.138) → Zone Editor → logicainfoway.com. Login details from Goutam.
  (The Eastern Logica Infoway cPanel, account `easternlogica` for easternlogica.com, was opened first and left unchanged.)
- **Before:** see the snapshot above. There was no `shop` record.
- **Change, two records added and nothing edited or deleted:**
  - CNAME `shop` → `b53e94a6e11e815b.vercel-dns-017.com` (TTL 14400)
  - TXT `_vercel` → `vc-domain-verify=shop.logicainfoway.com,9f6d60ce4bb88afa64ee` (TTL 14400), added next to the two existing `_vercel` records
- **Result (checked ~3:25 PM):**
  - Both records answer from DomainOnAir, Google (8.8.8.8) and Cloudflare (1.1.1.1).
  - The two older `_vercel` records are still there.
  - Every other record matches the snapshot above: website, www, api, Google email (MX), SPF, DMARC and the unknown TXT.
  - https://shop.logicainfoway.com answers with the shop, with a valid secure padlock. The shop home and product pages load with correct prices, and About and Investor Relations go to www.logicainfoway.com. Search engines are told not to list it yet (`X-Robots-Tag: noindex`).
  - The company address www.logicainfoway.com is unchanged.
- **Undo:** delete just those two records.

### ~12:42 PM: shop address added in Vercel
- **Asked by / done by:** Armaan, in Vercel → project logica-2-alt → Settings → Domains.
- **Before:** the project had logicainfoway.com, www.logicainfoway.com and logica-2-alt-ten.vercel.app.
- **Change:** added `shop.logicainfoway.com` (Production).
- **Result:** Vercel shows "Verification Required". It reports that the domain
  is *linked to another Vercel account* (this was the case before we started)
  and asks for the two records added at 3:20 PM (entry above).
- **Undo:** remove the domain from that list.

### ~12:30 PM: shop server allows the shop address
- **Asked by:** Armaan (shop split). **Done by:** Claude, on Railway, service logica-2-alt.
- **Before:** `CORS_ORIGINS` = https://logicainfoway.com, https://www.logicainfoway.com, http://localhost:5173
- **Change:** added https://shop.logicainfoway.com to that list. Nothing else changed.
- **Result:** the server answers the shop address. Checked: `access-control-allow-origin: https://shop.logicainfoway.com`. The live site was unaffected.
- **Undo:** remove that one address from the list.

### 12:28 PM and 12:36 PM: website can serve the shop on its own address
- **Asked by:** Armaan. **Commits:** 0f2553b, 1ef15f4.
- **Before:** one combined site at www.logicainfoway.com.
- **Change:** the website now recognises shop.logicainfoway.com and shows the
  shop there, with its own top bar and footer. The company address is **deliberately
  unchanged** until the shop address works (switch `SPLIT_LIVE` in `src/site.ts`).
- **Result:** tested on this computer on desktop and phone sizes. Checked the
  live company site afterwards: same menu, same pages, and the shop pages still load.
- **Undo:** revert the two commits.

### 10:59 AM: product highlights in one row
- **Asked by:** Armaan. **Commit:** 1deaec0.
- **Before:** highlights in rows of three (3 + 2).
- **Change:** all five side by side on computers; a sideways-swipe row on phones.
- **Result:** checked on the live Reno16c page and at laptop and phone sizes.
- **Undo:** revert the commit.

### 10:50 AM to 10:54 AM: the shop shows only live products
- **Asked by:** Armaan ("show only the live products"). **Commits:** b52d42d, 9fd07b8.
- **Before:** 232 products could be shown (73 checked phones and tablets, plus 159 older laptops, printers, accessories and others).
- **Change:** the 159 others were hidden (status INACTIVE, **not deleted**). Their
  pages redirect to /shop. The site lists only categories that have products on
  sale. Search hints name only products on sale.
- **Backup taken first:** `live-before-hiding-old-products-2026-12-16.sql.gz`
  (a full copy of the live database, 351,057 bytes).
- **Result:** the live database has 73 ACTIVE products. The site shows only Mobile
  Phones and Tablets. Old laptop pages go to /shop.
- **Undo:** set those 159 products back to ACTIVE in the admin panel, or restore the backup.

### Morning: product data corrections uploaded to the live shop
- **Asked by:** Armaan, with corrections from the e-commerce team (file
  `Logica - 21 products held back (15 Dec) (1).xlsx`).
- **Change:** 6 MRPs corrected. Barcodes corrected for the OPPO Reno16c Starry
  White (6942675414857) and the realme P4 Power Trans Orange (6941764486652).
  Wording fixes. The upload's spec reading fixed (commits c259392, 7f89c1d).
- **Result:** 73 live products. Prices, MRPs, barcodes and photos were checked on the
  live site against the file. Each change is listed in
  `Logica - still to fix (16 Dec).xlsx`, tab "Changes I made".
- **Still open with the team:** the items on the "Still to fix" tab of that file.

## 15 Dec 2026

### 5:54 PM to 5:58 PM: old built-in phone and tablet pages retired
- **Asked by:** Armaan (approved "Hide them all"). **Commits:** a76b99a, d44ff10.
- **Before:** 54 older phone and tablet pages from the original site were still
  reachable (e.g. the old Galaxy S25 Ultra page, with few photos).
- **Change:** they are hidden. The old S25 Ultra page goes to its new listing,
  and the others go to the Mobile Phones list.
- **Undo:** remove those redirects from `vercel.json` and set the products back to ACTIVE.
