# jacxiLabs Spatial Website

The jacxiLabs client-facing site uses an architectural index of six destinations, now presented in a warm light palette with restrained indigo detail.

**Live site:** [jacxilabs.vercel.app](https://jacxilabs.vercel.app)

## Explore

The home page presents six physical thresholds. Select one to travel through it; the destination opens as a real HTML interface, and its URL can be refreshed or shared. The return control reverses the camera journey.

Direct routes are `/about`, `/solutions`, `/products`, `/technology`, `/research`, and `/contact`. On narrow screens, the thresholds reflow into a two-column, depth-based arrangement; the destination list remains touch accessible. Reduced-motion and non-WebGL alternatives are included.

## Content boundaries

The Solutions destination uses the six service areas approved for this concept. No product catalogue or research publications/results were supplied, so those spaces explicitly reserve room for verified material rather than inventing releases, experiments, or performance claims.

## Contact intake

The form validates in the browser and on `POST /api/contact`. Production delivery uses Resend's email API from the server only. Configure `RESEND_API_KEY` as a sensitive environment variable, `CONTACT_FROM_EMAIL` as a sender already verified in Resend, and `CONTACT_TO_EMAIL` as the recipient.

The contact page checks delivery readiness before enabling the form. When any delivery setting is missing, it clearly says submissions are not sent, disables the form, and offers `jacxishipping@gmail.com` as a direct email alternative. The API returns `503`; invalid fields return `422`; provider failures return `502`. A submission is reported as delivered only after Resend returns a successful response.
