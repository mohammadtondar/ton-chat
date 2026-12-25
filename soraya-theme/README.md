# Soraya

![Soraya logo](logo.png)

Soraya is a chat theme for [SillyTavern](https://github.com/SillyTavern/SillyTavern) **1.19**. It replaces the default layout with a sidebar, an Explore page for your characters, and card-style messages. Soraya Store is included in the same installation. It does not modify SillyTavern's core files.

The interface follows the language selected in SillyTavern. Persian uses a right-to-left layout and Persian labels. Every other language, including English, uses a left-to-right layout and English labels.

## What's new

- **First message actions** — the character's first message has two buttons: **Edit** to edit it, and **Create scenario** to have the AI write a new opening scene from your suggestion. The scenario is saved as a swipe, so the original greeting stays.
- **Explore shelves** — the page now has three rows: **Soraya's picks** from the Soraya Store catalog, **recent characters**, and **worlds & lorebooks**. Store cards import with one click; local worlds open their World Info entry.
- **World covers** — every world/lorebook card can carry an image. Use the camera button on the card to upload a cover; it is stored under the user's files and remembered in the theme settings.
- **Explore** — redesigned with two-column cards that show each character's tags and the time of its last chat, and a sort switch between last chat and name.
- **Chats (mobile)** — "Chats" and "Characters" tabs with a search field.
- **Chat header (mobile)** — the character's name and picture, the current persona, a back button and a character panel button.
- **Message box** — a quick persona picker, a shortcut to the AI Response PRO extension, and a toggle that shows or hides quick replies.
- **Messages (mobile)** — new message styling, a blurred background, and updated regenerate, continue and message tool buttons.
- **Profile (mobile)** — shortcuts to settings, the current chat, personas, World Info and the Soraya Store; the store shortcut shows only while the store is enabled.
- **Sidebar** — a create-character button; last-chat times now show minutes and hours, in Persian numerals when the interface is Persian.

## Screenshots

Persian interface, right-to-left. Mobile shots are 390 × 844, desktop shots are 1440 × 900.

### Mobile

| Explore | Explore sorted by name |
| --- | --- |
| ![Explore](screenshots/01-explore-mobile.png) | ![Explore sorted by name](screenshots/02-explore-sort-name-mobile.png) |
| **Chats — conversations tab** | **Chats — characters tab** |
| ![Chats tab](screenshots/03-chats-tab-chats-mobile.png) | ![Characters tab](screenshots/04-chats-tab-chars-mobile.png) |
| **Chats — search** | **Chat header** |
| ![Chats search](screenshots/05-chats-search-mobile.png) | ![Chat header](screenshots/06-chat-header-mobile.png) |
| **Messages** | **Persona picker** |
| ![Messages](screenshots/07-chat-messages-mobile.png) | ![Persona picker](screenshots/09-persona-sheet-mobile.png) |
| **Profile** | **Message box tools** |
| ![Profile](screenshots/11-profile-mobile.png) | ![Message box tools](screenshots/detail-inputtools-mobile.png) |
| **Message tools** | **Bottom bar with the create button** |
| ![Message tools](screenshots/detail-actions-mobile.png) | ![Bottom bar](screenshots/detail-bottombar-mobile.png) |
| **Chat header, close-up** | **Quick replies hidden** |
| ![Chat header close-up](screenshots/detail-chat-header-mobile.png) | ![Quick replies hidden](screenshots/detail-quickreplies-hidden-mobile.png) |

### Desktop

| Explore | Sidebar |
| --- | --- |
| ![Explore](screenshots/01-explore-desktop.png) | ![Sidebar](screenshots/02-sidebar-desktop.png) |
| **Explore sorted by name** | **Recent chats** |
| ![Explore sorted by name](screenshots/03-explore-sort-name-desktop.png) | ![Recent chats](screenshots/04-recent-desktop.png) |
| **Chat** | **Profile** |
| ![Chat](screenshots/05-chat-desktop.png) | ![Profile](screenshots/06-profile-desktop.png) |

## Install

In SillyTavern, open **Extensions** and install this address:

```
https://github.com/mohammadtondar/soraya-theme
```

Or clone the folder into the user extensions directory:

```
data/<user>/extensions/soraya-theme
```

Restart the server and reload the page. To restore the original interface, disable the extension in the Extensions panel or delete its folder.

Soraya Store is built in; no separate installation is needed. If the older standalone `soraya-store` extension is enabled, Soraya uses it to avoid running two copies. Disable that extension and reload to use the bundled store instead; your store settings are retained. If you used a private `cloud.local.json`, move it to `soraya-theme/store/cloud.local.json` when switching. Never publish that file or put secrets in it: files in an extension can be served to browsers.

## Compatibility

The layout is built against the SillyTavern 1.19 page structure. A newer SillyTavern release can break the layout.

The Persian font is [Vazirmatn](https://github.com/rastikerdar/vazirmatn), bundled under its own license in `fonts/OFL.txt`. The rest of this project is licensed under the GNU AGPL-3.0. See `LICENSE`.
