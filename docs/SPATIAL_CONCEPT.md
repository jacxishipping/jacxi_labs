# jacxiLabs Spatial Concept Prototype

A first client-facing concept for the jacxiLabs website: an architectural index of six destinations, built around a dark monolithic installation and restrained indigo detail.

![Spatial concept homepage preview](spatial-prototype-preview.png)

## Explore

Run locally from `web/` with `npm ci` and `npm run dev`. The home page presents six physical thresholds. Select one to travel through it; the destination opens as a real HTML interface, and its URL can be refreshed or shared. The return control reverses the camera journey.

Direct routes are `/about`, `/solutions`, `/products`, `/technology`, `/research`, and `/contact`. On narrow screens, the thresholds reflow into a two-column, depth-based arrangement; the destination list remains touch accessible. Reduced-motion and non-WebGL alternatives are included.

## Content boundaries

The Solutions destination uses the six service areas approved for this concept. No product catalogue or research publications/results were supplied, so those spaces explicitly reserve room for verified material rather than inventing releases, experiments, or performance claims.

## Contact intake

The form validates in the browser and on `POST /api/contact`. Production delivery uses Resend's email API from the server only. Configure `RESEND_API_KEY` as a sensitive environment variable, `CONTACT_FROM_EMAIL` as a sender already verified in Resend, and `CONTACT_TO_EMAIL` as the recipient.

When any delivery setting is missing, the API returns `503` and tells the visitor their message was not sent. Invalid fields return `422`; provider failures return `502`. A submission is reported as delivered only after Resend returns a successful response.
