# Khush admin panel

One React app (Vite + Tailwind) that holds all seven staff panels:

| Panel | Address | Folder |
|---|---|---|
| Admin | `/admin` | `src/portals/admin` |
| Sub-admin | `/subadmin` | `src/portals/subadmin` (sign-in only; it reuses the admin screens) |
| Designer | `/designer` | `src/portals/designer` |
| Driver | `/driver` | `src/portals/driver` |
| Influencer | `/influencer` | `src/portals/influencer` |
| Order agent | `/order-agent` | `src/portals/order-agent` |
| Support agent | `/support-agent` | `src/portals/support-agent` |

## Commands

```
npm install
npm run dev       # work on it locally
npm run build     # make the files that get deployed
npm run lint      # check the code
```

Check where `VITE_API_BASE_URL` points before you test anything. Never test against the live servers.

## Where things live

```
src/
  main.jsx, index.css      start of the app, and the styles
  app/                     App.jsx and the page addresses (routes)
  shared/                  used by more than one panel
    api/                   the caller that adds the login token, and error texts
    auth/                  login state, roles, module access, code-entry screen
    catalog/               category, item and size-chart helpers
    components/  context/  small shared parts
    lib/                   dates, money, class names, logging
    panel/                 the frame every panel sits in: menu, page name, tabs, error and loading boxes
    ui/                    building blocks for every screen
    store/                 Redux
    support/               customer-support chat, used by admin and support agents
  portals/
    admin/
      layout/              sidebar, header, menu list (adminMenu.js)
      features/<name>/     one folder per area: orders, coupons, wallet, ...
    <other panel>/         auth/, layout/, and one folder per area
```

Inside a feature folder:

- `ThingsPage.jsx` is the list, `ThingForm.jsx` is add/edit.
- `thingsApi.js` holds its server calls.
- `thingsShared.jsx` holds bits only that feature needs.

## Before you write a new one, use these

| Need | Use |
|---|---|
| List top bar with search and Filters | `shared/ui/ListBar`, `FilterMenu` |
| Prev / Next | `shared/ui/PagerButtons` |
| Form page | `shared/ui/RecordForm`, `formParts` |
| Record shown beside a list | `shared/ui/RecordPanel` |
| Buttons and inputs | `shared/ui/styles` |
| Links that work for admin and sub-admin | `shared/ui/useAdminPath` |
| Date and time text | `shared/lib/formatDate` |
| Error text from a failed call | `shared/api/errorText` |
| Menu, page name and tabs for a panel | `shared/panel/PanelFrame` with a menu list such as `designerMenu.js` |
| Choose table columns | `shared/ui/ColumnPicker` + `useColumnChoice` |
| Look at photos and videos full size | `shared/ui/MediaViewer` |
| Sign-in and code screens | `shared/auth/PhoneScreen`, `shared/auth/otp/OtpScreen` |

## Rules

1. A panel must not import from another panel, except the sub-admin panel (it reuses admin) and the designer inventory form (admin shows the same form). Anything else two panels need goes in `shared/`.
   `shared/context/AuthSessionContext` is the one shared file that knows every panel, because it loads the signed-in person's profile.
2. If two features need it, move it to `shared/ui` (looks) or `shared/` (logic).
3. Import from the file that defines the thing. No files that only pass things along.
4. Messages use `react-hot-toast`.
5. A new page or panel is added with `lazy(() => import(...))` in `src/app`, so it is downloaded only when opened.
6. All panels look the same. The driver panel keeps its menu at the bottom because drivers use it on a phone.

More notes are in `docs/`.
