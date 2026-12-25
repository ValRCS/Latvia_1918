# Saving to Google Drive

**Status, 25 December 2026, 21:52: working.** Built in version 0.4.0, switched on in 0.4.1. Anybody with a Google account can use it.

| | State |
| --- | --- |
| Client ID | In `docs/data/drive.json`, accepted by Google for `https://valrcs.github.io` |
| Publishing status at Google | **In production**, user type External. No verification was needed |
| Google Drive API | Enabled, as the first save shows |
| Signing in and allowing access | Confirmed by Valdis in Chrome with the real Google |
| Empty list before the first save | Confirmed |
| Saving, and the campaign appearing in the list | Confirmed at 21:50 with a finished chapter 2 campaign |
| Opening a campaign from Drive, on a second computer | Tested with the stand-in only |
| Saving again after an hour | Tested with the stand-in only |
| Renaming or moving the folder | Tested with the stand-in only |
| Firefox, Safari, phones with a real account | Not tested |

The console shows “0 users / 100 user cap”. The cap counts only sensitive and restricted permissions, and the game asks for neither. Google’s window may name the app “valrcs.github.io”, because the name is shown only after a verification of the brand, which is optional.

Without a client ID the Drive buttons are hidden and the game saves to files only.

## 1. What it does

| Question | Decision | Why |
| --- | --- | --- |
| What does the player do? | Presses **Save** and chooses Google Drive once. From then on the button says **Save to Drive** and saves with one click. **Open from Google Drive** is on the first screen and in the menu | The aim is to change computers without carrying a file |
| What may the game see? | Only files it made itself (permission `drive.file`) | It is all the game needs. [Google classes it as non-sensitive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), so no security review is required |
| Where are the files? | In a visible folder, “Latvia 1918–1940”, in the same readable form as downloaded files | They can be read, shared, copied and deleted like any other file. A hidden app folder would prevent that |
| Can the player choose the folder? | Not inside the game. The folder is made in “My Drive” and may then be renamed or moved anywhere in Drive; the game finds it by a hidden mark | A chooser needs the [Google Picker](https://developers.google.com/workspace/drive/picker/guides/web-picker): a second Google service to enable and an API key |
| How many files? | One for each turn that is saved. Saving again in the same turn replaces that file | Earlier turns can be opened again |
| Can a save destroy another? | No. A file is replaced only if the present campaign goes on from exactly the decisions in it. A different decision in the same turn gets a file of its own | Testers go back and try something else |
| Can opening destroy the campaign in the browser? | Not without a question. The game asks if the campaign in the browser has decisions that are neither in the one being opened nor in Drive. This now applies to files as well | It is easy to forget which computer is ahead |
| Is there a server? | No. The browser speaks to Google directly | The game remains a set of plain files |

It does not save to Drive by itself. The browser still keeps the campaign after every decision, but it goes to Drive only when Save is pressed. Google’s access lasts about an hour, and renewing it needs a click, so automatic saving would fail silently in long sessions.

## 2. Switching it on

This has been done. The steps are kept for a copy of the game, or a new project. Only the owner of the project can do them, once. They need a Google account and no payment. The account that owns the project need not be the one used for playing: Valdis keeps the project in a separate account for coding.

1. Open the [Google Cloud console](https://console.cloud.google.com) and create a project, for example “Latvia game”.
2. **APIs & Services → Library**: find **Google Drive API** and press **Enable**.
3. **Google Auth Platform → Branding**: app name “Latvia 1918–1940” and your e-mail address. Under Audience choose **External**. Google wanted the rest of this page filled in before it would publish the app: home page `https://valrcs.github.io/Latvia_1918/`, privacy policy `https://valrcs.github.io/Latvia_1918/privacy.html`, authorized domain `valrcs.github.io`, and an address for developer contact. Leave the terms of service and the logo empty. A logo requires verification.
4. **Google Auth Platform → Audience**: press **Publish app**, and check that the status is **In production**. In the “Testing” state only listed people can use it, and [their permission ends after seven days](https://support.google.com/cloud/answer/15549945).
5. **Google Auth Platform → Clients → Create client**: type **Web application**. Under **Authorized JavaScript origins** add exactly `https://valrcs.github.io`, with no path and no slash at the end. For work on your own computer also add `http://localhost` and `http://localhost:8080`. Redirect addresses are not needed.
6. Copy the **client ID**, which ends in `.apps.googleusercontent.com`, into [`docs/data/drive.json`](../docs/data/drive.json) as `clientId`, and commit.

The client ID is public by design: every visitor’s browser has to send it to Google, and it works only from the addresses in step 5. The client **secret** is not used. Never put it into the repository.

## 3. First check with the real Google

The tests use a stand-in for Google, so do this once after step 6. For this game, steps 1 and 2 are done, except for opening the file in Drive to read it, and steps 3 to 5 remain:

1. Start a campaign, press **Save → Google Drive**, choose the account and allow access. The button should say “Saved”.
2. Look in Google Drive: folder “Latvia 1918–1940”, one file. Open it there and read it.
3. On a second computer, in Chrome with the same account: **Open from Google Drive**, and choose the campaign. The date and all figures should be the same.
4. Make a decision, save, go back to the first computer and open the newest one. There should be no question about replacing anything.
5. Wait more than an hour and save again. A Google window should open and close by itself.

| If you see | Then |
| --- | --- |
| Google’s window says `origin_mismatch` | The address in step 5 is not exactly `https://valrcs.github.io`. Changes there can take some minutes to work |
| “The game’s owner still has to switch on the Google Drive API” | Step 2 is missing, or was done a moment ago |
| “Access blocked … has not completed the Google verification process”, error 403 `access_denied` | The app is still in the “Testing” state: step 4 is missing. This happened here. Publishing was enough; no verification was needed |
| “The browser blocked Google’s window” | Allow pop-ups for the page |
| The organisation behind the account does not allow it | A work or school account whose administrator blocks other apps. Use a private account |

## 4. How it is built

| File | Does |
| --- | --- |
| `docs/data/drive.json` | The client ID and the name of the folder |
| `docs/js/ui/drive.js` | Signing in, and list, write and read in Drive. Knows nothing about the game |
| `docs/js/ui/saving.js` | The Save buttons, the list of campaigns, the question before replacing, the messages when something fails |
| `docs/js/ui/save.js` | The text of a file; `campaignId` and `trail`, which tell whether one campaign goes on from another |
| `docs/privacy.html` | What the game keeps, and where. Google expects such a page |
| `tools/fake-google.mjs`, `tests/drive.test.mjs` | The stand-in for Google, and the tests |

- **Signing in** uses [Google Identity Services](https://developers.google.com/identity/oauth2/web/guides/use-token-model). The access token is kept in memory only and is gone when the page closes. The browser remembers the e-mail address of the account, so that Google does not ask which one is meant.
- **Google’s script** is loaded only when the player chooses Drive, and on later visits in a browser where Drive is in use.
- **The trail** of a campaign is the number of its decisions and a fingerprint of them. It is stored with each file as a property, together with the player, date and turn, so the list can be shown without opening the files.
- **If something fails**, the player is told what happened and can try again or save to a file. The campaign stays in the browser.

## 5. Limits

- Drive files made by somebody else, or copied by hand into the folder, do not appear in the list. Download them and use **Load a file**.
- A new client ID cannot see files made with the old one. They stay in Drive and can be downloaded.
- The results of finished chapters travel inside the finished campaign: open it and go on from its last page.
- Testers without a Google account go on using files.
