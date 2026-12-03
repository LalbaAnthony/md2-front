# ADR 0003: Legal notice and privacy content departs from appendix D

Status: accepted
Date: 2026-12-03

## Context

Appendix D of the specification lists the content of the legal notice and privacy views, with placeholders replaced before release (sections 7.16 and 17). Four of its points cannot be followed to the letter with true content:

- Appendix D places the legal notice under LCEN article 6. Since loi n° 2024-449 of 21 May 2024 (SREN, article 48), the publisher identification and the anonymity of non-professional publishers are in article 1-1 of the LCEN; article 6, III now covers access providers.
- The publisher is a private individual publishing on a non-professional basis, who does not publish a home address. Article 1-1, I, 1° asks a named natural person for name, first names, home address and phone number. Article 1-1, II lets a non-professional publisher keep only the host's name and address public, provided the host holds the publisher's identification. Nothing forbids publishing the name and an email in addition.
- The Host section asks for `[HOST PHONE]`. `md2.dev-it.app` and `md2-api.dev-it.app` run on a Hostinger VPS. For a customer resident in the EU, the contracting entity named by section 2 of Hostinger's Universal Terms of Service is Hostinger International Ltd, 61 Lordou Vironos Street, 6023 Larnaca, Cyprus. Hostinger publishes no phone number for that entity: section 24 gives `compliance@hostinger.com` as its contact. The only phone Hostinger publishes, `+370 645 03378`, belongs to Hostinger operations UAB, its domain registrar in Vilnius.
- The privacy facts cover only the per-conversion log of `md2-api` (API specification section 12.3). The Apache virtual hosts of both domains (`apache.conf` of `md2-front` and of `md2-api`) write a `combined` access log, which records the client IP address, the time, the request line, the status, the response size, the referrer and the user agent of every request, page loads included. Appendix D does not mention it, and a privacy notice names what is collected (GDPR article 13).

`[RETENTION PERIOD]` is also open: nothing in the repositories sets a retention for either log.

The decisions below are the project owner's.

## Decision

- `src/views/LegalView.vue` cites article 1-1 of the LCEN in its opening sentence.
- The Publisher section reads "Anthony Lalba", "Private individual, publishing on a non-professional basis. As allowed by article 1-1, II of the LCEN, the home address and phone number of the publisher are not published; they have been given to the host.", "Contact: anthony.lalba@proton.me". The Publication director section reads "Anthony Lalba".
- The Your rights section of `src/views/PrivacyView.vue` names Anthony Lalba as controller and `anthony.lalba@proton.me` as contact for data rights.
- The Host section of `src/views/LegalView.vue` reads "Hostinger International Ltd", "61 Lordou Vironos Street, 6023 Larnaca, Cyprus", "Contact: compliance@hostinger.com". The contact email takes the place of the phone of appendix D.
- `src/views/PrivacyView.vue` has a section "What the web server records", between "What your browser stores" and "What happens when you convert", reading: "Every request to md2.dev-it.app or md2-api.dev-it.app, loading this page included, is recorded in the access log of the web server: your IP address, the date and time, the requested address, the response status and size, the address of the referring page, and the user agent of your browser. These logs are kept for 14 days."
- `[RETENTION PERIOD]` is 14 days, for the Apache access logs and for the per-conversion log of `md2-api`.

## Consequences

- The anonymity of article 1-1, II holds only while the publication stays non-professional and the Hostinger account holds the publisher's real name, home address and phone number. A professional publication, paid or on behalf of an employer, loses it and has to publish the full identification of article 1-1, I.
- The legal notice gives no phone number for the host, which LCEN article 6 asks for. It gives the only contact the contracting entity publishes.
- The 14 day period is a commitment of the page that no repository enforces. On the VPS, Apache logs are rotated by `/etc/logrotate.d/apache2`, whose Debian and Ubuntu default (`daily`, `rotate 14`) keeps the current file and 14 rotated ones, up to 15 days; `rotate 13` holds 14. The `md2-api` container runs Docker's default `json-file` driver without limits, so its log lives until the container is removed at the next deployment, and `json-file` rotates by size only. Both are host configuration, outside the reach of CI.
- `tests/component/legal-view.test.ts` and `tests/component/privacy-view.test.ts` assert the new wording.

## Alternatives considered

- Publishing the home address and phone number: declined by the publisher.
- Host details only, without the publisher's name: the privacy page names the controller anyway (GDPR article 13).
- A domiciliation address or a post office box: article 1-1, I, 1° asks a natural person for a home address, which neither is.
- The phone of Hostinger operations UAB: fits the shape of appendix D but names a company that is not the contracting entity.
- No contact line for the host.
- A retention of 30 days, 6 months or 12 months, the last two being the bounds the CNIL recommends for security logs.
- Adding the GDPR legal basis, the list of rights with the right to complain to the CNIL, and Hostinger as recipient of the logs: offered, not retained.
- Appendix D wording only: leaves the access logs undisclosed.
