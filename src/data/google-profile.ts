// Öffentlicher Google-Maps-Eintrag des Inhabers. Am 11.12.2026 stimmten
// Name, Anschrift, Telefon und reguläre Werkstattzeiten mit der Website überein.
export const googleProfile = {
  name: "White-Gloss Detailing",
  placeId: "ChIJt4HmUJZNl0cRclCPAX64s1Y",
  url: "https://www.google.com/maps?cid=6247539959424569458",
  writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJt4HmUJZNl0cRclCPAX64s1Y",
};

// Vom Inhaber am 16.12.2026 bestätigter Stand für das gemeinsame Google-Profil.
export const googleRating = { ratingValue: 4.9, reviewCount: 22, bestRating: 5 } as const;

// Nur bestätigte Profilseiten aufnehmen (Gelbe Seiten, Das Örtliche,
// Das Telefonbuch, 11880 und wer kennt den BESTEN).
export const verifiedDirectoryUrls: readonly string[] = [];

export type GoogleReview = {
  id: string;
  author: string;
  rating: number;
  date: string;
  text: string;
};
export type GoogleReviewsData = {
  averageRating: number;
  totalReviewCount: number;
  reviews: GoogleReview[];
  fetchedAt: string;
};
