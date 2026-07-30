export const institutions = [
  {
    id: "all",
    shortName: "All",
    fullName: "All institutions",
    heroLabel: "All Colleges",
    showOnHome: false,
    referencePoint: "",
    aliases: [],
    areas: [
      "JIST Gate",
      "Sotai",
      "JEC Gate",
      "Tarajan",
      "Ayush Pharmacy Area",
      "Kaziranga ITI Area",
    ],
  },
  {
    id: "jist",
    shortName: "JIST",
    fullName: "Jorhat Institute of Science and Technology",
    heroLabel: "JIST",
    showOnHome: true,
    referencePoint: "JIST Main Gate",
    aliases: ["JIST Gate", "Nearby JIST"],
    areas: ["JIST Gate", "Sotai", "Kokilamukh Road", "Nearby JIST"],
  },
  {
    id: "jec",
    shortName: "JEC",
    fullName: "Jorhat Engineering College",
    heroLabel: "JEC",
    showOnHome: true,
    referencePoint: "JEC Main Gate",
    aliases: ["JEC Gate", "Nearby JEC"],
    areas: ["JEC Gate", "Garmur", "Tarajan", "Nearby JEC"],
  },
  {
    id: "ayush",
    shortName: "AYUSH",
    fullName: "Ayush Pharmacy",
    heroLabel: "AYUSH",
    showOnHome: true,
    referencePoint: "Ayush Pharmacy Main Gate",
    aliases: [
      "Ayush",
      "Ayush Pharmacy",
      "ayush-pharmacy",
      "Ayush Pharmacy Area",
      "Nearby Ayush Pharmacy",
    ],
    areas: ["Ayush Pharmacy Area", "Tarajan", "Nearby Ayush Pharmacy"],
  },
  {
    id: "kaziranga-iti",
    shortName: "Kaziranga ITI",
    fullName: "Kaziranga ITI",
    heroLabel: "Kaziranga ITI",
    showOnHome: true,
    referencePoint: "Kaziranga ITI Main Gate",
    aliases: [
      "kaziranga",
      "Kaziranga",
      "kaziranga-iti",
      "Kaziranga ITI Area",
      "Nearby Kaziranga ITI",
    ],
    areas: ["Kaziranga ITI Area", "Sotai", "Nearby Kaziranga ITI"],
  },
];

export function normalizeInstitution(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function getInstitutionAliases(institution) {
  if (!institution) return [];

  return [
    institution.id,
    institution.shortName,
    institution.fullName,
    institution.heroLabel,
    institution.referencePoint,
    ...(institution.aliases || []),
    ...(institution.id === "all" ? [] : institution.areas || []),
  ]
    .map(normalizeInstitution)
    .filter(Boolean);
}

export function findInstitution(value) {
  const normalizedValue = normalizeInstitution(value);

  if (!normalizedValue) return null;

  return (
    institutions.find((institution) => {
      const aliases = getInstitutionAliases(institution);

      if (institution.id === "all") {
        return aliases.some((alias) => alias === normalizedValue);
      }

      return aliases.some(
        (alias) =>
          alias === normalizedValue ||
          alias.includes(normalizedValue) ||
          normalizedValue.includes(alias)
      );
    }) || null
  );
}

export function getInstitutionById(id) {
  if (!id || id === "all") return institutions[0];

  return (
    institutions.find((institution) => institution.id === id) ||
    findInstitution(id) ||
    institutions[0]
  );
}

export function getInstitutionReferencePoint(value) {
  return findInstitution(value)?.referencePoint || "";
}

function getListingInstitutionValues(listing) {
  return [
    listing?.institutionId,
    listing?.nearbyCollege,
    listing?.nearbyInstitutionText,
    ...(Array.isArray(listing?.nearbyInstitutions)
      ? listing.nearbyInstitutions
      : []),
    ...Object.keys(listing?.institutionDistances || {}),
  ].filter(Boolean);
}

export function listingMatchesInstitution(listing, institutionId) {
  if (!institutionId || institutionId === "all") return true;

  const institution = getInstitutionById(institutionId);
  if (!institution || institution.id === "all") return true;

  const selectedAliases = getInstitutionAliases(institution);
  const listingValues = getListingInstitutionValues(listing)
    .map((value) => ({
      raw: normalizeInstitution(value),
      matchedId: findInstitution(value)?.id || "",
    }))
    .filter((item) => item.raw || item.matchedId);

  return listingValues.some((item) => {
    if (item.matchedId && item.matchedId === institution.id) return true;

    return selectedAliases.some(
      (alias) => item.raw === alias || item.raw.includes(alias)
    );
  });
}
