# AGENTS.md — Guide for AI assistants working in this folder

This file is for any AI coding assistant (Claude, Codex, Gemini, Cursor, Copilot, etc.).
Read it before changing anything here.

## About the user

- The user speaks **Persian (فارسی)**. Reply in Persian unless they ask otherwise. Code, file names and commands stay in English.
- OS: **Windows 11**. The shell is PowerShell. Paths contain a space (`ton chat`), so always quote them.
- Hardware: Intel i5-13500HX, **16 GB RAM**, **NVIDIA RTX 4060 Laptop (8 GB VRAM)**. Local models should be 7–9B at Q4_K_M/Q5_K_M. 12B and larger do not fit in VRAM.
- Goal: Persian role-play chat that keeps working when only Iran's domestic internet ("اینترنت ملی") is available. Prefer offline or Iranian services. Do not add features that depend on international services (Google Translate, DeepL, OpenAI, etc.) unless the user asks.

## Folder layout

```
ton chat/
├── AGENTS.md              ← this file
├── README.md              ← Persian guide and rules for the user (keep it in sync with this file)
├── CLAUDE.md, GEMINI.md   ← pointers to this file
├── nora_elahe_card.json   ← source text of the "Nora Elahe" character card
├── SillyTavern/           ← instance 1: port 8000, backend = LM Studio (local, offline)
├── SillyTavern-8001/      ← instance 2: port 8001, backend = ArvanCloud AI, custom "Emochi-style" UI
└── publisher/             ← Ton Publisher: port 8020, multi-platform poster (TikTok/IG/YouTube) + AI captions
```

Both folders are independent copies of **SillyTavern 1.19.0** (`release` branch). Each has its own `config.yaml` and `data/` (chats, characters, settings, secrets). A change in one does not affect the other.

## Running

Start each instance **from inside its own folder**, otherwise SillyTavern creates a stray `config.yaml` and `data/` in the current directory:

```powershell
cd "C:\Users\TONDAR\Documents\ton chat\SillyTavern";      node server.js   # http://localhost:8000
cd "C:\Users\TONDAR\Documents\ton chat\SillyTavern-8001"; node server.js   # http://localhost:8001
```

- The port is set in each folder's `config.yaml` (`port:`).
- "Address already in use" means another instance is already on that port. Find it with `netstat -ano | findstr :8000`.
- Node v25, npm 11. Dependencies are already installed (`npm install --omit=dev`).

## Instance 1 — `SillyTavern/` (port 8000, LM Studio)

- LM Studio's server runs at `http://127.0.0.1:1234/v1` (OpenAI-compatible) and must be started in LM Studio first.
- API: Chat Completion → Custom (OpenAI-compatible).
- Model: `qwen3.5-9b-the-defiant-fable-uncensored-heretic-neo-imatrix-max-mtp`. Other installed models: `qwen/qwen3.5-9b`, `qwen3.5-4b-uncensored-hauhaucs-aggressive`, `persianmind-v1.0`.

## Instance 2 — `SillyTavern-8001/` (port 8001, ArvanCloud)

- API base: `https://api.arvancloudai.ir/v1` (OpenAI-compatible, `Authorization: Bearer <key>`). Docs: https://docs.arvancloud.ir/fa/aiaas/gateway/
- The API key is stored in `SillyTavern-8001/data/default-user/secrets.json` as `api_key_custom` (label "ArvanCloud"). **Never print, log, commit or copy the key anywhere else.** To change it, use SillyTavern's `/api/secrets/write` endpoint or the key button in the API Connections panel.
- Default model: `Qwen3.5-35B-A3B`. `Qwen3-30B-A3B` and `Xerxes-1` also work. `Qwen-3.8-Max` is listed but returns "model not found".
- Additional Parameters (include body): `chat_template_kwargs: { enable_thinking: false }`. Without it the models put their reasoning text inside the reply.
- Server plugin `plugins/open-localhost/` opens `http://localhost:8001` in the default browser after the server starts. `browserLaunch.enabled` stays `false` so SillyTavern does not open a second window (its auto hostname is `127.0.0.1` while IPv6 is off). Restart `node server.js` to load the plugin.
- Phone access: the PC is on Wi-Fi `192.168.1.100`. `config.yaml` `whitelist` allows `192.168.1.0/24` and the previous LAN `192.168.100.0/24`. The Windows firewall rule `Soraya ST LAN 8001` must allow the same subnets. From the phone, on that Wi-Fi, open `http://192.168.1.100:8001`. `localhost` on the phone is the phone itself. Whitelist is read only at server start.

## Settings that must stay this way (both instances)

These live in `data/default-user/settings.json` → `oai_settings` / `power_user`:

| Setting | Value | Why |
|---|---|---|
| `custom_prompt_post_processing` | `semi_tools` (Semi-strict) | Qwen chat templates allow only **one system message at the start**. With "None", LM Studio returns HTTP 500 and SillyTavern shows an **empty reply**. |
| Thinking off | 8000: `custom_include_body: "reasoning_effort: none"`; 8001: `chat_template_kwargs.enable_thinking: false` | Qwen 3.5 models are "thinking" models. They spend the whole token budget on reasoning and the visible reply comes back empty. |
| `openai_max_tokens` | `1024` | 300 was too small. |
| Anti-repetition sampling (**8001 only**) | `temp_openai` 0.7, `top_p_openai` 0.8, `top_k_openai` 20, `pres_pen_openai` 1 | Qwen3.5-35B-A3B (non-thinking) loops when sampling is left at the defaults: on 2026-11-24 two replies in the Nora Elahe chat contained verbatim repeated paragraphs. These are Qwen's recommended non-thinking values. `pres_pen_openai` 1.5 is the vendor value if loops return; 0.8 is the safest value if the prose starts feeling forced. |
| `media_inlining` (**8001 only**) | `false` | The custom model is text-only, but SillyTavern returns `true` from `isImageInliningSupported()` for the `custom` source, so images generated in a chat (`extra.media` / `inline_image`) were attached to every prompt. ArvanCloud then answered HTTP 400 "At most 0 image(s) may be provided in one prompt. (parameter=image)" and no reply arrived. Turn it back on only with a vision-capable model. |
| `power_user.auto_connect` | `true` | Connects to the API on page load. |
| Persian font + text direction | Vazirmatn `@font-face` + `unicode-bidi: plaintext` | Persian font and correct RTL/LTR per line. Font file: `data/default-user/user/files/vazirmatn.ttf` (served at `/user/files/vazirmatn.ttf`). **8001:** lives in the `ton-explore` extension's `style.css`. **8000:** belongs in `power_user.custom_css`, but on 2026-11-16 it was found empty (wiped by a stale tab), so it needs restoring there. |

### Editing settings safely

- SillyTavern's **browser page saves its whole in-memory settings back to the server**. If you edit `settings.json` on disk while a page is open, that page can overwrite your edit.
- Prefer changing settings **through the UI** (or via JS on the live page). If you edit the file, reload every open tab afterwards and tell the user to press F5.
- A tab whose server has been stopped shows "Settings could not be saved". Restart the server and reload the tab.

## Custom UI extension (8001 only)

`SillyTavern-8001/data/default-user/extensions/ton-explore/` (`manifest.json`, `index.js`, `style.css`) is a third-party SillyTavern extension that replaces the layout:

- **Right sidebar** (RTL, Persian labels): Explore, current chat, character management, persona management, World Info, a recent-chats list, a collapsible Settings submenu (API, AI response, formatting, UI, extensions) and a profile card at the bottom. Each item clicks the matching hidden SillyTavern drawer toggle (`#rightNavHolder`, `#persona-management-button`, `#WI-SP-button`, `#sys-settings-button`, …).
- **Explore home page** (`#ton-explore`): hero banner, filter chips (all/recent/favorites/tags), search, and a grid of character cards. Clicking a card calls `selectCharacterById`.
- **Chat view**: character panel on the left (`#ton-charpanel`, with a favorite heart that clicks SillyTavern's `#favorite_button`, and a show/hide toggle `#ton-cp-toggle` remembered in `localStorage.ton_cp_hidden`), per-paragraph copy buttons (`.ton-ptools`, added by a MutationObserver on `#chat`; they are DOM-only and never saved into chat data), a blurred character-image backdrop (`#ton-chatbg`), card-style messages with avatars and names hidden, bold white `<q>` dialogue, regenerate/continue pills (`#ton-actions` → `#option_regenerate` / `#option_continue`), and a pill-shaped input.
- The top bar is hidden via CSS (`--topBarBlockSize: 0`). The SillyTavern core files are **not modified**. To revert, disable the extension in the Extensions panel or delete the folder.
- Uses `SillyTavern.getContext()` and imports `/scripts/personas.js` (for `user_avatar`). Re-test after any SillyTavern update.
- The original Emochi name, logo and artwork are **not** used. The brand shown is "Ton Chat". Keep it that way.

## Characters

- **Nora Elahe**: Persian character built from the user's profile `D:\Downloads\nora_character_base.txt`. Its card is in `data/default-user/characters/Nora Elahe.png` of each instance, and the source text is in `nora_elahe_card.json`. It has no avatar image yet.
- To create characters programmatically: `GET /csrf-token` (keep the cookie), then `POST /api/characters/create` as multipart form data with the `X-CSRF-Token` header.

## Ton Publisher (`publisher/`, port 8020)

Independent Node/Express app (ESM, no build step) that posts one piece of media to TikTok, Instagram and YouTube with AI-written captions.

- Run: `cd publisher; npm start` → http://localhost:8020 (binds `127.0.0.1` only).
- `lib/ai.js` generates captions via LM Studio (`127.0.0.1:1234`) and falls back to ArvanCloud. The Arvan key is read at runtime from `SillyTavern-8001/data/toondar/secrets.json` → `api_key_custom`, which is a **list** of `{id,value,label,active}`; the `active` entry may be expired, so it tries every key until one returns 200. Never copy or print the key.
- `lib/youtube.js` does OAuth2 (loopback on port 8123) + resumable upload via YouTube Data API v3. Needs `clientId`/`clientSecret` in `config.json` and a proxy, because Google APIs are unreachable from Iranian IPs.
- `lib/browser.js` uses Playwright with a persistent profile per platform (`data/browser-profiles/<platform>`): TikTok Studio and Instagram web upload. Default behaviour fills the file + caption and leaves the final publish click to the user (`browser.autoPublish` in `config.json`).
- Playwright is pinned to **1.57.0** because the official browser CDN is blocked from Iran. A portable **ungoogled-chromium 158** lives in `publisher/data/chrome/chrome.exe` and `lib/browser.js` auto-detects it (`browser.executablePath` in `config.json` overrides). Do not delete `data/chrome/`; re-download from the `ungoogled-software/ungoogled-chromium-windows` GitHub release if needed. `npm run setup-browser` (npmmirror) is only a slow fallback.
- `start.ps1` starts the server hidden if port 8020 is free and opens the page.
- `config.json`, `data/` and `media/` are gitignored. Uploaded media lives in `publisher/media/`; history in `publisher/data/history.json`.

## KoboldCpp

- `start-kobold-fast.ps1` launches the installed desktop KoboldCpp with the existing Qwen3.5-9B Q4_K_S model on port 5001, CUDA GPU autofit, 16384 context, Q8 KV cache and quiet mode. It refuses to start if the port is already listening.
- On 2026-12-17, an isolated 128-token test measured about 15.4 tokens/s before and 19.8 tokens/s after this configuration; actual speeds depend on context and GPU load.

## Testing

- Test API calls from **Node** (`fetch`), not from Git Bash `curl` with inline Persian text. Bash on this machine garbles non-ASCII text into `????`.
- Verify UI changes in a real browser (both servers serve the UI at `/`). Check the browser console for errors.
- Do not press "Regenerate", "Continue" or send messages in the user's existing chats just to test. That changes their chats and spends ArvanCloud credit. Use a new chat or ask first.

## Do not

- Do not print or commit API keys or anything from `secrets.json`.
- Do not run `npm audit fix`, update SillyTavern or `git pull` without asking. The custom extension may break.
- Do not delete user data in `data/default-user/` (chats, characters, personas).
- Do not change the 8000 instance when the user asks for 8001 changes, or the other way round.
