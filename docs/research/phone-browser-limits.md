# What phone browsers allow during a workout

Research for issue #362, read 2027-01-02. It covers Workout Logging WT-8, WT-9 and WT-11, and scenarios WT-V12, V16 and V19. Facts and options, not decisions.

Current versions: iOS Safari 27.3 and Chrome for Android 159 ([BCD 8.1.14][bcd]). Support versions below come from that data unless another source is linked. Nothing here was run on a phone.

## What matters most

1. **Elapsed time is safe; live cues are not.** Stored start, pause and resume times rebuild the state on return. Page code is slowed, then stopped, once the phone locks or the user leaves the app.
2. **No browser can schedule a local alert.** Chrome's Notification Triggers [never launched][triggers]. A locked-phone cue needs the server to send a push at the right moment, or the page to keep sound playing.
3. **On iPhone a tab cannot send notifications, and nothing can vibrate.** Push needs the app on the home screen. WebKit closed the vibration request as [won't fix][wk-vib] in November 2026.
4. **On iPhone, a cue heard on silent also interrupts the user's music.** Sound that mixes with music obeys the silent switch. See [Sound](#sound).
5. **Reloading without signal fails today.** The web app has no service worker, so a reload or a discarded page cannot load at all.
6. **Unsent work lives only on that phone.** Browsers can keep it through a reload, but may evict it. iOS sends nothing once the app is closed.
7. **Only the server can enforce one running workout across devices.** An offline phone cannot know about another.

## Requirements: reliable, best effort or impossible

- **Reliable (R)**: specified and supported; works unless the phone fails or the user clears their data.
- **Best effort (B)**: usually works, but the browser, phone or user can stop it.
- **Impossible (X)**: no supported way.

"Installed" means opened from the home screen. The ratings are judgements from the sources below. R assumes we build it: none of this exists yet.

### WT-8 Timing

| Requirement | iOS tab | iOS installed | Android tab | Android installed | Why |
|---|---|---|---|---|---|
| 8a Start recovery on confirm; extend, shorten, end, overrun | R | R | R | R | The user is on the page |
| 8a/8b Visual cue and automatic progression, app on screen | R | R | R | R | Redraw from stored times |
| 8a/8b Sound cue, app on screen | B | B | B | B | Needs an earlier tap; volume, silent switch, iOS audio bugs |
| 8b Vibration, app on screen | X | X | B | B | iOS has no API; Android silent modes can block it |
| 8a/8b Cue while locked or in another app, made by the page | X without sound playing, else B | same | B | B | Page code is suspended or frozen |
| Same cue, sent by server push | X | B | B | B | Needs permission, signal and a server timer |
| 8b Count up and down | R | R | R | R | Recompute; never count ticks |
| 8b Automatic progression while locked | X live, R on return | same | B live, R on return | same | Compute the boundaries passed |
| 8c Elapsed, paused and workout duration, through lock or navigation | R | R | R | R | Differences between stored times; see clock changes |
| 8c Explicit pause | R | R | R | R | A scheduled push also needs cancelling, which needs signal |
| 8d Rebuild after lock, background, reload, with signal | R | R | R | R | If times were saved to the server |
| 8d Rebuild after reload or discard, no signal | X today, B if built | same | same | same | Needs a service worker and local storage |
| 8d Cope with device clock changes | B | B | B | B | Detectable, not always correctable |
| 8d Keep the screen awake | B | B (18.4+) | B | B | The system may refuse or release it |

### WT-9 Saving

| Requirement | iOS tab | iOS installed | Android tab | Android installed | Why |
|---|---|---|---|---|---|
| Save at each checkpoint, with signal | R | R | R | R | Ordinary requests; the server then holds the workout |
| Keep unsent changes through a reload | B | B, safer | B | B, safer | IndexedDB; eviction is possible |
| Keep the last moments before a sudden kill | B | B | B | B | Anything not yet written is lost |
| Show saved, saving, unsent and failed | R | R | R | R | From our queue and server replies, not `onLine` |
| Retry while the app is open | R | R | R | R | Our own code |
| Retry after the app is closed | X | X | B | B | Background Sync is Chromium only |
| Never store a confirmation or event twice | R | R | R | R | Id made once and kept with the change; server deduplicates |
| Coordinate tabs in one browser | R | R | R | R | Web Locks, BroadcastChannel |
| Coordinate the tab with the installed app | X locally | X locally | R | R | iOS isolates their storage; Android [shares it][webapk] |
| One running workout; competing changes found | R at the server, X offline | same | same | same | `expectedVersion` works once online; two offline phones can both start one |
| Clear local data at sign-out, app open | R | R | R | R | Delete our stores, or `Clear-Site-Data` |
| Clear local data on a phone signed out elsewhere | X until next opened | same | same | same | No code runs there |

Browser facts never show that the user did the activity. After a gap the app knows only which boundaries the clock passed.

## What installing changes

| | iOS | Android |
|---|---|---|
| Notifications | Only when installed, after a tap asking permission ([WebKit][wk-push]) | Work in a tab too |
| Seven-day deletion | Exempt ([WebKit][wk-itp]) | No such rule |
| Persistent storage request | Home screen use [helps it be granted][wk-storage] | Being installed [helps too][persist] |
| Storage | [Separate from Safari][wk-itp]: unsent work in one is invisible in the other | [Shared with Chrome][webapk] |
| Sound without a tap | No documented change | [Allowed][autoplay] |
| Prompt to install | No API; the user uses the Share menu | `beforeinstallprompt`, Chrome 61+ |

Since [Safari 26][saf26] any site can be added as a web app. BCD still says iOS notifications need a manifest with a non-default `display`. We have no manifest.

## Support table

Numbers are the first supporting version, in a tab and installed unless stated.

| Feature | iOS Safari 27.3 | Chrome Android 159 |
|---|---|---|
| Screen Wake Lock | Tab 16.4; installed 18.4 | 84 |
| `navigator.vibrate` | No | 32; needs a prior tap since 60 |
| Service worker, Cache | 11.3 | 40 |
| Notifications, Push | 16.4, installed only | 42, through a service worker |
| Declarative Web Push | [18.4][saf184] | Not checked |
| Notification Triggers | No | No ([trial ended][triggers]) |
| Background Sync | No | 49 |
| `navigator.audioSession` | 16.4 | No |
| IndexedDB | 8 | 25 |
| `storage.persist()` | 15.2 | 55 |
| Web Locks | 15.4 | 69 |
| BroadcastChannel | 15.4 | 54 |
| `document.wasDiscarded` | No | 68 in BCD; [Chrome's guide][lifecycle] says desktop only |
| `Clear-Site-Data: "storage"` | 17 | 61 |

## Timing

**When the page is hidden**

- **iOS**: a WebKit engineer said the page's process is [normally suspended][wk-suspend] in the background and kept alive while playing audio (2017). We found no published grace period.
- **Android**: Chrome 159 freezes a hidden, silent page after [1 minute][freeze-src]. It was 5 minutes at Chrome 139. Chrome's [notice][freeze-psa] gives a matching Android 15 limit that fails background network requests after 1 minute. Before the freeze, timers run [about once a second][throttle].
- Audible sound postpones the freeze. A [silent track does not count][throttle].
- Either browser may discard the page with [no event][lifecycle]. Becoming `hidden` is the [last moment a page can rely on][visibility], so save by then.
- Workers do not help. Chrome's change covers them, and it stops an idle service worker after [30 seconds][sw-life].

**Which clock survives**

| Clock | Sleep | Reload or discard | Clock changed |
|---|---|---|---|
| `Date.now()` | Keeps going | Yes, if stored | Jumps |
| `performance.now()` | Stops on iOS ([open bug][wk-perf]) and Android ([MDN][mdn-perf], [Android][android-clock]) | Restarts | Unaffected |
| `setTimeout`, `setInterval` | Late or stopped | Lost | Not a clock |
| Server time | Keeps going | Yes | Unaffected; needs signal |

- No web clock survives both sleep and a clock change. The spec says `performance.now()` should tick in sleep; [phones don't][mdn-perf].
- If `Date.now()` advanced less than `performance.now()`, the clock was set back. If it advanced more, that may be sleep or a clock set forward: the page can't tell.
- **Options**: store wall times; also store the offset from server time with each event; flag a gap that is negative or disagrees with the server. Offline, a forward change stays undetected until the next reply.
- Existing recordings reject times [over 5 minutes ahead](../../packages/client/src/capabilities.gen.ts). A fast phone clock could hit a similar rule.

## Cues

### Sound

Sound needs a tap first, in each page load, except in an [installed Android app][autoplay]. After a reload mid-workout there may be none yet.

On iOS the page picks a session type. WebKit [maps][wk-dom-audio] these to Apple's categories:

| Type | Silent switch on | User's music | Screen locked |
|---|---|---|---|
| Default for Web Audio, `ambient`, `transient` | [Muted][av-ambient] | Mixes | Silenced |
| `playback` | [Heard][av-playback] | Interrupted | Can continue |

- The [spec][audio-session] suggests `transient` may lower other audio. WebKit maps it to plain ambient, and we found no lowering option in its code.
- An `<audio>` element behaves as `playback` by default; Web Audio [as `ambient`][wk-ringer].
- Returning from the background is fragile. Open reports in December 2026: audio [not resuming][wk-resume], and a context that says ["running" but is silent][wk-silent].

On Android, an `<audio>` clip of 5 seconds or less asks other apps to [lower their volume briefly][focus-src]; a longer one takes over. Web Audio [does not ask][media-session], so it should play over the music.

Keeping sound playing to stay alive in the background is costly. On iOS it needs `playback`, so it stops the user's music. On Android it must be audible.

### Vibration

Android only, [page visible, after a tap][vib-src]. It may fail in [silent or Do Not Disturb][mdn-vib].

### Notifications and push

- A push cue needs: a service worker (or Declarative Web Push on iOS), permission, a server job per timer, and signal on the phone when it fires.
- Each pause, extension or early finish must cancel or move that job. If the phone is offline, a stale cue arrives.
- iOS requires every push to [show a notification][wk-dwp]. Failing to do so can revoke the subscription, so a stale cue can't be dropped quietly.
- Push gives no delivery time. Only devices can show the delay.
- Tapping an iOS notification may not reach the service worker; still [reported on 27.2.1][wk-click].

## Screen wake lock

- It works only while the page is visible, and is [released when hidden][wakelock]. Ask again on return.
- WebKit needs a recent tap for the [first request in a page][wk-wake-src]; later ones in that page don't.
- The system may refuse or release it on low battery or in [power saving][mdn-wake]. The spec lets a browser [hide that failure][wakelock], so the app can't promise the screen stays on.

## Local storage

- IndexedDB and `localStorage` survive reload, discard and restart. `sessionStorage` is less safe: an [open iPadOS report][wk-session] describes losing it after backgrounding.
- **Eviction**: under storage pressure a browser deletes [all of a site's data at once][mdn-quota], least recently used first. It skips persistent storage, which each browser grants or refuses without asking the user.
- **Seven days**: a Safari tab loses script-written storage, including the service worker, after [seven days of Safari use][wk-itp] without a tap on the site. A workout left unsent for a week is at risk.
- **Private browsing**: storage goes when the session ends. Safari gives [each private tab][wk-itp] its own session, so tabs there can't coordinate.
- **Write safety**: IndexedDB has a [`strict` durability hint][idb-dur]. Safari 27 fixed [stuck transactions][saf27], so handle a write that never ends.
- **Sign-out**: local data must be tied to the user id, checked before showing. Signing out with unsent changes needs a choice: send, keep or discard. An expired sign-in offline also leaves data on the phone.

## Connection loss

- `navigator.onLine` false is a useful hint. [True can be wrong][mdn-online], such as gym Wi-Fi without internet. A reply from the server is the only proof.
- **Reload without signal** needs a service worker that caches the page, scripts and styles, plus local workout data.
- **Background Sync** (Android) makes [3 attempts][sync-src], the first retry after about 5 minutes. The app must still retry when it opens, returns or reconnects.

## Several tabs or devices

- **Web Locks** let one tab own the timer and the send queue. **BroadcastChannel** tells other open tabs to refresh. A lock goes when its tab closes. Whether a frozen tab holds on to one needs a device test.
- Neither reaches another device or browser, or Safari from the installed iOS app. There, the server decides.

## What the app does today

- No service worker, manifest, IndexedDB or wake lock. `localStorage` holds only the development user ([`api.ts`](../../apps/web/src/api.ts)). Unsent work dies with the page.
- TanStack Query uses its defaults ([`app.tsx`](../../apps/web/src/app.tsx)). By default a mutation [waits in memory when offline][tq-network] and [is not retried on error][tq-mutations]. It can be persisted, but needs a default mutation function to resume after reload.
- Each call times out at 15 seconds and returns `unavailable` ([client](../../packages/core/src/client/capability-client.ts)). That does not say whether the server stored it.
- Creates are idempotent by id and edits check `expectedVersion`. [`use-storing.ts`](../../modules/training/src/web/use-storing.ts) already handles a lost reply, but its memory is lost on reload.
- ADR 0005 makes every capability a POST. The Cache API [stores only GET][cache-put], so offline reads need IndexedDB, not cached responses.
- There is no production sign-in yet, so sign-out can't be checked.
- Phone testing needs HTTPS. Over `http://` on a local network address, [service workers, wake lock, locks, push and persistent storage are off][secure].

## Options for the requirements

| Topic | Options |
|---|---|
| Locked-phone cues | State that cues need the app on screen; or add push for installed users; or keep sound playing |
| iPhone sound | Mix with music and obey the silent switch; or always heard and stop music; or let the user choose |
| No signal | Keep the open page working only; or also survive a reload (service worker and IndexedDB) |
| Installing | Optional; or encouraged on iPhone for push and safer storage |
| Clock changes | Trust the phone; or compare with server time and flag odd gaps |

## Needs a real device

Use one iPhone on 27.3 and one Android 15+ phone with Chrome 159, each in a tab and installed.

1. Start a 90-second countdown, then lock at once. Does a cue play? Repeat in another app, and with music playing.
2. Lock for 30 seconds, 2 minutes and 30 minutes. Is the page kept, or reloaded? Compare `Date.now()` and `performance.now()` gaps.
3. Play each sound type with music on, silent switch on and off, and headphones. Does music dip, stop or resume?
4. Background the app five times, then play a cue. Is it silent?
5. Hold a wake lock for 20 minutes, normally and in Low Power Mode or Battery Saver. Does the screen stay on?
6. Send 20 timed pushes to a locked phone, on Wi-Fi and mobile data. Measure the delay. Repeat in Focus or Do Not Disturb, and after an hour idle.
7. On iOS 27, do notifications work with no manifest `display`?
8. With a service worker prototype, turn on airplane mode, force-quit and reopen. Does the workout return? Does unsent work send later?
9. On Android, queue a sync offline, close Chrome and reconnect. When does it send?
10. Open two tabs, with one holding a Web Lock in the background. Can the other take over?
11. Set the clock forward and back 10 minutes mid-workout.
12. Connect to Wi-Fi without internet. What does `onLine` say?

[bcd]: https://github.com/mdn/browser-compat-data/releases/tag/v8.1.14
[triggers]: https://developer.chrome.com/docs/web-platform/notification-triggers
[wk-vib]: https://webkit.org/b/288846
[wk-push]: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
[wk-itp]: https://webkit.org/tracking-prevention/
[wk-storage]: https://webkit.org/blog/14403/updates-to-storage-policy/
[persist]: https://web.dev/articles/persistent-storage
[autoplay]: https://developer.chrome.com/blog/autoplay
[saf184]: https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes
[saf26]: https://developer.apple.com/documentation/safari-release-notes/safari-26-release-notes
[saf27]: https://developer.apple.com/documentation/safari-release-notes/safari-27-release-notes
[sync-src]: https://chromium.googlesource.com/chromium/src/+/159.0.8154.112/content/public/browser/background_sync_parameters.cc
[lifecycle]: https://developer.chrome.com/docs/web-platform/page-lifecycle-api
[wk-suspend]: https://webkit.org/b/173332
[freeze-src]: https://chromium.googlesource.com/chromium/src/+/159.0.8154.112/third_party/blink/renderer/platform/scheduler/main_thread/page_scheduler_impl.cc
[freeze-psa]: https://groups.google.com/a/chromium.org/g/blink-dev/c/NXZ_aTNzR2w
[throttle]: https://developer.chrome.com/blog/timer-throttling-in-chrome-88
[visibility]: https://developer.mozilla.org/docs/Web/API/Document/visibilitychange_event
[sw-life]: https://developer.mozilla.org/docs/Web/Progressive_web_apps/Guides/Offline_and_background_operation
[wk-perf]: https://webkit.org/b/225610
[mdn-perf]: https://developer.mozilla.org/docs/Web/API/Performance/now#ticking_during_sleep
[android-clock]: https://developer.android.com/reference/android/os/SystemClock
[wk-dom-audio]: https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/audiosession/DOMAudioSession.cpp
[av-ambient]: https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/ambient
[av-playback]: https://developer.apple.com/documentation/avfaudio/avaudiosession/category-swift.struct/playback
[audio-session]: https://www.w3.org/TR/audio-session/
[wk-ringer]: https://webkit.org/b/237322
[wk-resume]: https://webkit.org/b/263627
[wk-silent]: https://webkit.org/b/335814
[focus-src]: https://chromium.googlesource.com/chromium/src/+/159.0.8154.112/media/base/media_content_type.cc
[media-session]: https://developer.chrome.com/blog/media-session
[vib-src]: https://chromium.googlesource.com/chromium/src/+/159.0.8154.112/third_party/blink/renderer/modules/vibration/vibration_controller.cc
[mdn-vib]: https://developer.mozilla.org/docs/Web/API/Navigator/vibrate
[wk-dwp]: https://webkit.org/blog/16535/meet-declarative-web-push/
[wk-click]: https://webkit.org/b/268797
[wakelock]: https://www.w3.org/TR/screen-wake-lock/
[wk-wake-src]: https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/screen-wake-lock/WakeLock.cpp
[mdn-wake]: https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API
[wk-session]: https://webkit.org/b/335991
[mdn-quota]: https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
[idb-dur]: https://developer.mozilla.org/docs/Web/API/IDBTransaction/durability
[mdn-online]: https://developer.mozilla.org/docs/Web/API/Navigator/onLine
[tq-network]: https://tanstack.com/query/latest/docs/framework/react/guides/network-mode
[tq-mutations]: https://tanstack.com/query/latest/docs/framework/react/guides/mutations
[cache-put]: https://developer.mozilla.org/docs/Web/API/Cache/put
[secure]: https://developer.mozilla.org/docs/Web/Security/Defenses/Secure_Contexts/Features_restricted_to_secure_contexts
[webapk]: https://web.dev/articles/webapks
