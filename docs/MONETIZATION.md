# Display advertising and publisher checklist

All 23 tools are free whether a visitor allows ads or not. The site offers **one optional display placement** after the main content on the English home page, guides and topics, including their indexes. Those are 63 browsing pages, not 63 ads per visit. There is no advertising on file-selection, conversion or download screens, translated landing pages, policy pages or error pages.

## What a visitor sees

1. **Ad preferences** starts with ads off. Ignoring it or choosing **No thanks** makes no advertising request.
2. **Allow display ads** stores `allow` in `freepdf:display-ads:v1` in this browser. A refusal stores `deny`. If storage is unavailable the page keeps ads off.
3. The site loads the existing Adsterra 728 x 90 banner when it fits, or the native display unit on narrower screens, as the placement comes into view. It labels the slot **Advertisement** and isolates the provider in a sandboxed frame. A failed or empty slot is removed. There is no automatic refresh or second provider.
4. **Turn off ads** in [Ad preferences](https://freepdfconverter-all-in-one.pages.dev/#ad-choices) removes the placement and updates other open tabs. It does not delete data already held by an advertising partner. See the [privacy policy](https://freepdfconverter-all-in-one.pages.dev/privacy#advertising).

The [build step](../scripts/inject-effective-cpm.mjs) selects eligible pages. The [loader](../assets/js/ads.js) checks the production origin, top-level page and visitor choice before contacting a provider. The [configuration](../assets/js/monetization-config.js) contains public placement identifiers, not publisher credentials. Do not add pop-unders, social bars, direct links, redirects or ads disguised as controls.

## Publisher checks before counting revenue

- In the publisher dashboard, verify ownership and approval for the exact production hostname and both display units. Check allowed categories, traffic rules, account verification, payment method, minimum payout, taxes and payment schedule. Never put passwords, tokens or payment information in this repository.
- Confirm that the provider permits the placement and sandbox configuration. Use its preview or test facility to check creative compatibility. If there is no fill, check provider reporting or support rather than bypassing the sandbox or loading a more intrusive format.
- Review applicable consent, cookie, age and privacy requirements for the regions served, including the provider's current partner disclosures and any required consent platform. The preference control does not itself certify compliance. Keep serving disabled where the required permissions are unavailable.
- Check any authorized-seller records requested by the publisher account against the live [ads.txt](https://freepdfconverter-all-in-one.pages.dev/ads.txt). Only add exact records supplied for this site. Never invent a seller ID.
- The Google account meta tag, Search Console verification file and existing Google seller record are retained. They are not evidence of approval or ad delivery. There is no automatic Google AdSense serving or fallback. A future provider change requires its own approval, consent review and privacy update.

## Validate without creating billable activity

Run `npm run verify`. The production checks validate placement, exclusions, seller consistency and the absence of legacy formats. The scheduled live check reads HTML, not commercial creatives. Test opt-in, refusal, withdrawal, narrow screens and provider errors with intercepted provider responses. Never click your own ads, automate paid views, buy bot traffic or incentivize clicks.

## Track genuine traffic and earnings

1. Submit the [production sitemap](https://freepdfconverter-all-in-one.pages.dev/sitemap.xml) to Search Console. Check indexing and inspect the pages that already receive impressions.
2. Use [Search Console exports](SEARCH-CONSOLE-WORKFLOW.md) locally to compare equivalent periods. Prioritize useful guides for real queries, accurate examples, clear titles and direct links to the working tool. Do not multiply pages with nearly identical copy.
3. Compare legitimate visits to eligible pages with the provider's filled impressions, effective CPM and finalized revenue. A tool-only visit, an opt-out or an unfilled placement produces no display impression. Do not track filenames, document contents or tool searches.
4. For an estimate, multiply **filled impressions / 1,000** by the reported **eCPM** for the same period and currency. Use the provider's finalized balance for actual payout. Neither traffic, approval, ad demand nor income is guaranteed.
