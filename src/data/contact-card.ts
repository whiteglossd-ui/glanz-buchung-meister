import { freePickupLocations, aktivePakete, site } from "./site.ts";
import { priced } from "./prices.ts";
import { googleProfile } from "./google-profile.ts";
import { packagePath, ratingText } from "./offer-facts.ts";
import { lossburgLocation } from "./home-location.ts";
import { workshopCopy } from "./workshop-hours.ts";

/**
 * Public digital business card. Keep its published URL stable: printed QR
 * codes point here. The website and downloadable vCard share these values.
 */
export const contactCard = priced(() => ({
  name: site.legalName,
  owner: site.owner,
  tagline: `Fahrzeugaufbereitung in ${site.city} und ${lossburgLocation.name}`,
  slogan: site.slogan,
  rating: ratingText,
  reviewUrl: googleProfile.writeReviewUrl,
  packages: aktivePakete.map((pack) => ({
    name: pack.name.replace("White-Gloss ", ""),
    price: pack.price,
    url: new URL(packagePath(pack.id), site.origin).href,
  })),
  vatNote: site.vatNote,
  freePickupLocations,
  location: lossburgLocation,
  hours: workshopCopy.compact,
  appointment: workshopCopy.policy,
  phone: site.phoneHref.replace(/^tel:/, ""),
  phoneDisplay: site.phoneDisplay,
  email: site.email,
  street: site.street,
  postalCode: site.postalCode,
  city: site.city,
  country: site.country,
  website: `${site.origin}/`,
  whatsapp: site.whatsappHref,
  instagram: site.instagram,
  instagramHandle: site.instagramHandle,
  // Add only the Facebook profile URL confirmed by Lars. Until then it is
  // absent from both the public page and the contact download.
  facebook: null as string | null,
  cardUrl: `${site.origin}/visitenkarte.html`,
}));
