# AirNova ISP — RADIUS + IPTV Reseller Portal (Demo & Starter Architecture)

A complete, offline-ready ISP RADIUS Reseller & Super Admin Portal demo modeled on enterprise multi-tier ISP portals, with built-in **IPTV Auto-Sync** architecture and a production **FreeRADIUS 3.x + IPTV MySQL Schema**.

## Folder Structure (Place in `E:\Training Softwar\airnova\Reduis demo`)

```text
Reduis demo/
├── index.html                           # Open directly in Chrome / Edge (no server needed!)
├── css/
│   └── styles.css                       # Colors & layout variables (edit :root at top)
├── js/
│   ├── config.js                        # CUSTOMIZE HERE: Brand name, packages, NAS, IPTV API URL
│   ├── data.js                          # Sample customers, sub-dealers, staff & logs
│   └── app.js                           # Full portal logic (Dashboard, Customers, Profile, IPTV Hub)
├── database/
│   └── freeradius_iptv_schema.sql       # Production MySQL/MariaDB schema (FreeRADIUS + Billing + IPTV)
└── README.md
```

## How to Run on Your PC

1. Extract the ZIP into `E:\Training Softwar\airnova\Reduis demo`.
2. Double-click **`index.html`** to open it in Chrome or Edge (works 100% offline).
3. To customize live in the browser, click **`⚙ Customize`** in the top bar (changes save automatically in `localStorage`).
4. To customize permanently in code (VS Code / Notepad++):
   - Open **`js/config.js`** to change brand name, packages, rates, NAS routers, and your IPTV API endpoint.
   - Open **`css/styles.css`** (`:root` section) to adjust header, sidebar, or accent colors.

## Included Modules

- **Dashboard:** 8 live Customer Statistics KPI cards (`TOTAL`, `ACTIVE`, `ONLINE`, `OFFLINE`, `EXPIRED`, `EXPIRING SOON`, `PENDING`, `DISABLED`), IPTV live bridge strip, on-demand `Load Charts` & `Load Data` reports.
- **All Customers:** `Report Type` / `Package` / `Sub-Dealer` / `Activation Date` filters, `Download CSV`, `Bulk Customer Creation`, `Select All` + `Activate`/`Inactivate`, per-column inline search, `RS.` recharge modal, quick RADIUS/IPTV tools, and expandable details row.
- **Customer Profile:** Profile card (`Change Password`, `Edit Customer`, `Deactivate`), `SERVICE DETAILS`, plus 5 collapsible accordions (`IPTV SUBSCRIPTION & AUTO-SYNC`, `LEDGER`, `CONNECTION LOGS`, `ACTIVITY LOGS`, `USER DOCUMENTS (CNIC)`).
- **Sub-Dealer & HRM:** Sub-dealer wallet balance transfers, recovery staff & daily collections.
- **Bulk Operations & Accounting:** Bulk renew expired accounts with IPTV sync, dealer wallet deposits & ledger.
- **IPTV Sync Hub:** Configure your IPTV server API URL, automation rules (auto-create on recharge, auto-suspend on expiry), package-to-bouquet mapping, and live webhook event logs.
- **Super Admin Mode:** Switch top-right toggle to `Super Admin` to manage **NAS / MikroTik / Huawei BNG** routers and **Packages & IPTV Bundles**.
