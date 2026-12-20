import { DEFAULT_NEARBY_CLUSTERS, MATCH_WEIGHTS } from '../constants';
import { getPrimaryArea, getPrimaryNumericPrice } from '../utils/format';

const norm = (str) => String(str || '').trim().toLowerCase();

const CONFIG_ORDER = {
  '1 rk / studio': 0.5,
  '1 bhk': 1,
  '2 bhk': 2,
  '2.5 bhk': 2.5,
  '3 bhk': 3,
  'duplex': 3.5,
  '4 bhk': 4,
  'penthouse': 4.5,
  '5+ bhk': 5,
};

const RELATED_TYPE_GROUPS = [
  ['flat / apartment', 'penthouse'],
  ['independent house', 'row house', 'villa', 'bungalow'],
  ['commercial office', 'shop', 'showroom'],
  ['warehouse', 'industrial property'],
];

const FURNISHING_ORDER = {
  unfurnished: 0,
  'semi-furnished': 1,
  'fully furnished': 2,
};

function areTypesRelated(typeA, typeB) {
  const a = norm(typeA);
  const b = norm(typeB);
  if (!a || !b) return false;
  if (a === b) return true;
  return RELATED_TYPE_GROUPS.some((g) => g.includes(a) && g.includes(b));
}

function scorePropertyType(sourceType, candType) {
  const a = norm(sourceType);
  const b = norm(candType);
  if (!a || !b) return { ratio: 0, reason: null };
  if (a === b) return { ratio: 1, reason: `Same type (${candType})` };
  if (areTypesRelated(a, b)) return { ratio: 0.55, reason: `Similar type (${candType})` };
  return { ratio: 0, reason: null };
}

function scoreConfiguration(sourceConfig, candConfig) {
  const a = norm(sourceConfig);
  const b = norm(candConfig);
  if (!a || !b) return { ratio: 0, reason: null };
  if (a === b) return { ratio: 1, reason: `Same config (${candConfig})` };

  const numA = CONFIG_ORDER[a];
  const numB = CONFIG_ORDER[b];
  if (numA !== undefined && numB !== undefined) {
    const diff = Math.abs(numA - numB);
    if (diff <= 0.5) return { ratio: 0.8, reason: `Close config (${candConfig})` };
    if (diff <= 1) return { ratio: 0.5, reason: `Adjacent config (${candConfig})` };
  }
  return { ratio: 0, reason: null };
}

function areLocalitiesNearby(locA, locB, clusters = DEFAULT_NEARBY_CLUSTERS) {
  const a = norm(locA);
  const b = norm(locB);
  if (!a || !b) return false;
  return clusters.some((cluster) => {
    const normalized = cluster.map(norm);
    return (
      normalized.some((item) => item === a || a.includes(item) || item.includes(a)) &&
      normalized.some((item) => item === b || b.includes(item) || item.includes(b))
    );
  });
}

function scoreLocation(sourceLoc = {}, candLoc = {}, clusters = DEFAULT_NEARBY_CLUSTERS) {
  const sLocality = norm(sourceLoc.locality);
  const cLocality = norm(candLoc.locality);
  const sArea = norm(sourceLoc.area);
  const cArea = norm(candLoc.area);
  const sCity = norm(sourceLoc.city);
  const cCity = norm(candLoc.city);

  if (sLocality && cLocality && sLocality === cLocality) {
    return { ratio: 1, reason: `Same locality (${candLoc.locality})` };
  }
  if (sLocality && cLocality && (sLocality.includes(cLocality) || cLocality.includes(sLocality))) {
    return { ratio: 0.9, reason: `Matching area (${candLoc.locality})` };
  }
  if (sLocality && cLocality && areLocalitiesNearby(sLocality, cLocality, clusters)) {
    if (!sCity || !cCity || sCity === cCity) {
      return { ratio: 0.78, reason: `Nearby locality (${candLoc.locality})` };
    }
  }
  if (sArea && cArea && sArea === cArea) {
    return { ratio: 0.7, reason: `Same zone (${candLoc.area})` };
  }
  if (sLocality && cArea && sLocality === cArea) {
    return { ratio: 0.65, reason: `Adjacent zone (${candLoc.locality || candLoc.area})` };
  }
  if (sCity && cCity && sCity === cCity) {
    return { ratio: 0.3, reason: `Same city (${candLoc.city})` };
  }
  return { ratio: 0, reason: null };
}

function scoreBudget(sourcePrice, candPrice) {
  if (!sourcePrice || !candPrice) return { ratio: 0.3, reason: null };
  const pctDiff = Math.abs(candPrice - sourcePrice) / sourcePrice;
  if (pctDiff <= 0.1) {
    const pct = Math.round(pctDiff * 100);
    return {
      ratio: 1,
      reason: pct === 0 ? 'Exact same budget' : `Within ${pct}% of budget`,
    };
  }
  if (pctDiff <= 0.15) {
    return { ratio: 0.92, reason: `Within ${Math.round(pctDiff * 100)}% of budget` };
  }
  if (pctDiff <= 0.2) {
    return { ratio: 0.78, reason: `Within 20% of budget` };
  }
  if (pctDiff <= 0.3) {
    return { ratio: 0.48, reason: null };
  }
  if (pctDiff <= 0.45) {
    return { ratio: 0.22, reason: null };
  }
  return { ratio: 0, reason: null };
}

function scoreArea(sourceArea, candArea) {
  if (!sourceArea || !candArea) return { ratio: 0.3, reason: null };
  const pctDiff = Math.abs(candArea - sourceArea) / sourceArea;
  if (pctDiff <= 0.1) return { ratio: 1, reason: 'Similar area' };
  if (pctDiff <= 0.2) return { ratio: 0.78, reason: 'Comparable area' };
  if (pctDiff <= 0.35) return { ratio: 0.45, reason: null };
  if (pctDiff <= 0.5) return { ratio: 0.2, reason: null };
  return { ratio: 0, reason: null };
}

function scoreFurnishingAndAmenities(source, cand) {
  const sFurn = FURNISHING_ORDER[norm(source.details?.furnishingStatus)];
  const cFurn = FURNISHING_ORDER[norm(cand.details?.furnishingStatus)];
  let furnRatio = 0.25;
  let furnReason = null;
  if (sFurn !== undefined && cFurn !== undefined) {
    const diff = Math.abs(sFurn - cFurn);
    if (diff === 0) {
      furnRatio = 1;
      furnReason = `Same furnishing (${cand.details.furnishingStatus})`;
    } else if (diff === 1) {
      furnRatio = 0.55;
    } else {
      furnRatio = 0.1;
    }
  }

  const sAm = new Set((source.details?.amenities || []).map(norm).filter(Boolean));
  const cAm = new Set((cand.details?.amenities || []).map(norm).filter(Boolean));
  let amenRatio = 0.3;
  let commonCount = 0;
  if (sAm.size > 0 && cAm.size > 0) {
    for (const a of sAm) {
      if (cAm.has(a)) commonCount += 1;
    }
    const union = new Set([...sAm, ...cAm]).size;
    amenRatio = union > 0 ? commonCount / union : 0;
  }

  // Combine 50% furnishing + 50% amenities
  const ratio = furnRatio * 0.5 + amenRatio * 0.5;
  const reason =
    commonCount >= 2
      ? `${commonCount} shared amenities`
      : furnReason;

  return { ratio, reason };
}

/**
 * Find top 2–3 similar available properties for a given reference property.
 * Strictly enforces:
 *  - Same category (Sale != Rental)
 *  - Status must be 'Available'
 *  - Never recommends original property itself
 *  - Pure deterministic weighted scoring
 */
export function findSimilarProperties(source, allProperties, options = {}) {
  const { limit = 3, minScore = 30, nearbyClusters = DEFAULT_NEARBY_CLUSTERS } = options;
  if (!source || !Array.isArray(allProperties)) return [];

  const sourcePrice = getPrimaryNumericPrice(source);
  const sourceArea = getPrimaryArea(source);

  const scored = [];

  for (const cand of allProperties) {
    if (!cand) continue;
    if (cand.code === source.code) continue; // never self
    if (cand.category !== source.category) continue; // never mix Sale and Rental
    if (cand.status !== 'Available') continue; // only Available

    const typeRes = scorePropertyType(source.propertyType, cand.propertyType);
    const configRes = scoreConfiguration(source.details?.configuration, cand.details?.configuration);
    const locRes = scoreLocation(source.location, cand.location, nearbyClusters);
    const budgetRes = scoreBudget(sourcePrice, getPrimaryNumericPrice(cand));
    const areaRes = scoreArea(sourceArea, getPrimaryArea(cand));
    const furnAmenRes = scoreFurnishingAndAmenities(source, cand);

    const breakdown = {
      propertyType: Math.round(typeRes.ratio * MATCH_WEIGHTS.propertyType),
      configuration: Math.round(configRes.ratio * MATCH_WEIGHTS.configuration),
      location: Math.round(locRes.ratio * MATCH_WEIGHTS.location),
      budget: Math.round(budgetRes.ratio * MATCH_WEIGHTS.budget),
      area: Math.round(areaRes.ratio * MATCH_WEIGHTS.area),
      furnishingAmenities: Math.round(furnAmenRes.ratio * MATCH_WEIGHTS.furnishingAmenities),
    };

    const score = Math.min(
      100,
      Math.round(
        typeRes.ratio * MATCH_WEIGHTS.propertyType +
          configRes.ratio * MATCH_WEIGHTS.configuration +
          locRes.ratio * MATCH_WEIGHTS.location +
          budgetRes.ratio * MATCH_WEIGHTS.budget +
          areaRes.ratio * MATCH_WEIGHTS.area +
          furnAmenRes.ratio * MATCH_WEIGHTS.furnishingAmenities
      )
    );

    if (score < minScore) continue;

    // Prioritize location, budget, and configuration reasons first
    const reasons = [
      locRes.reason,
      configRes.reason,
      budgetRes.reason,
      typeRes.reason,
      areaRes.reason,
      furnAmenRes.reason,
    ].filter(Boolean);

    scored.push({
      property: cand,
      score,
      breakdown,
      reasons: reasons.slice(0, 4),
    });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    // Tie-breaker: closer budget then newer
    const diffA = sourcePrice ? Math.abs(getPrimaryNumericPrice(a.property) - sourcePrice) : 0;
    const diffB = sourcePrice ? Math.abs(getPrimaryNumericPrice(b.property) - sourcePrice) : 0;
    if (diffA !== diffB) return diffA - diffB;
    return new Date(b.property.updatedAt || b.property.dateAdded || 0) - new Date(a.property.updatedAt || a.property.dateAdded || 0);
  });

  return scored.slice(0, limit);
}

/**
 * Client Requirement Search ("Find Properties for Client").
 * Only searches Available properties in the selected category (Sale or Rental).
 * Dynamically normalizes weights based on the criteria the user actually filled in.
 */
export function matchPropertiesToClientRequirements(requirements, allProperties, options = {}) {
  const { nearbyClusters = DEFAULT_NEARBY_CLUSTERS } = options;
  if (!requirements || !Array.isArray(allProperties)) return [];

  const category = requirements.category || 'Sale';
  const reqType = norm(requirements.propertyType);
  const reqLoc = norm(requirements.location);
  const minBudget = Number(requirements.minBudget) || 0;
  const maxBudget = Number(requirements.maxBudget) || 0;
  const reqConfig = norm(requirements.configuration);
  const minArea = Number(requirements.minArea) || 0;
  const maxArea = Number(requirements.maxArea) || 0;
  const reqFurnishing = norm(requirements.furnishing);
  const reqParking = norm(requirements.parking);

  // Active weighted dimensions
  const activeWeights = [];
  if (reqLoc) activeWeights.push(['location', 25]);
  if (reqType) activeWeights.push(['propertyType', 20]);
  if (reqConfig) activeWeights.push(['configuration', 20]);
  if (minBudget > 0 || maxBudget > 0) activeWeights.push(['budget', 20]);
  if (minArea > 0 || maxArea > 0) activeWeights.push(['area', 10]);
  if (reqFurnishing) activeWeights.push(['furnishing', 7]);
  if (reqParking) activeWeights.push(['parking', 8]);

  const totalWeight = activeWeights.reduce((s, [, w]) => s + w, 0);

  const results = [];

  for (const prop of allProperties) {
    if (!prop) continue;
    if (prop.category !== category) continue;
    if (prop.status !== 'Available') continue;

    // If no filters other than category, return all available sorted by newest
    if (totalWeight === 0) {
      results.push({
        property: prop,
        score: 100,
        reasons: ['Available in selected category'],
        matchesAllStrict: true,
      });
      continue;
    }

    let earned = 0;
    const reasons = [];

    for (const [key, w] of activeWeights) {
      if (key === 'location') {
        const loc = prop.location || {};
        const haystack = [loc.locality, loc.area, loc.city, loc.address, loc.landmark]
          .map(norm)
          .filter(Boolean)
          .join(' ');
        if (norm(loc.locality) === reqLoc) {
          earned += w;
          reasons.push(`Exact locality: ${loc.locality}`);
        } else if (haystack.includes(reqLoc)) {
          earned += w * 0.9;
          reasons.push(`Matches location: ${loc.locality || loc.area}`);
        } else if (areLocalitiesNearby(reqLoc, loc.locality, nearbyClusters)) {
          earned += w * 0.72;
          reasons.push(`Nearby: ${loc.locality}`);
        }
      }

      if (key === 'propertyType') {
        const r = scorePropertyType(requirements.propertyType, prop.propertyType);
        earned += w * r.ratio;
        if (r.reason) reasons.push(r.reason);
      }

      if (key === 'configuration') {
        const r = scoreConfiguration(requirements.configuration, prop.details?.configuration);
        earned += w * r.ratio;
        if (r.reason) reasons.push(r.reason);
      }

      if (key === 'budget') {
        const price = getPrimaryNumericPrice(prop);
        if (price > 0) {
          const aboveMin = minBudget <= 0 || price >= minBudget;
          const belowMax = maxBudget <= 0 || price <= maxBudget;
          if (aboveMin && belowMax) {
            earned += w;
            reasons.push('Within budget');
          } else {
            const bound = !belowMax ? maxBudget : minBudget;
            const pctOff = Math.abs(price - bound) / bound;
            if (pctOff <= 0.1) {
              earned += w * 0.75;
              reasons.push('~10% from budget');
            } else if (pctOff <= 0.2) {
              earned += w * 0.45;
              reasons.push('~20% from budget');
            } else if (pctOff <= 0.3) {
              earned += w * 0.2;
            }
          }
        }
      }

      if (key === 'area') {
        const area = getPrimaryArea(prop);
        if (area > 0) {
          const aboveMin = minArea <= 0 || area >= minArea;
          const belowMax = maxArea <= 0 || area <= maxArea;
          if (aboveMin && belowMax) {
            earned += w;
            reasons.push('Matches area range');
          } else {
            const bound = !aboveMin ? minArea : maxArea;
            const pctOff = Math.abs(area - bound) / bound;
            if (pctOff <= 0.15) {
              earned += w * 0.65;
              reasons.push('Close to area range');
            } else if (pctOff <= 0.3) {
              earned += w * 0.3;
            }
          }
        }
      }

      if (key === 'furnishing') {
        const pFurn = norm(prop.details?.furnishingStatus);
        if (pFurn === reqFurnishing) {
          earned += w;
          reasons.push(prop.details.furnishingStatus);
        } else if (
          (reqFurnishing === 'semi-furnished' && pFurn === 'fully furnished') ||
          (reqFurnishing === 'unfurnished' && pFurn === 'semi-furnished')
        ) {
          earned += w * 0.55;
        }
      }

      if (key === 'parking') {
        const pPark = norm(prop.details?.parking);
        if (reqParking === 'required' || reqParking === 'any') {
          if (pPark && pPark !== 'none') {
            earned += w;
            reasons.push(`${prop.details.parking} parking`);
          }
        } else if (pPark === reqParking || (reqParking === 'covered' && pPark.includes('covered'))) {
          earned += w;
          reasons.push(`${prop.details.parking} parking`);
        } else if (reqParking === 'open' && pPark.includes('both')) {
          earned += w;
          reasons.push('Parking available');
        } else if (reqParking === 'none') {
          earned += w;
        }
      }
    }

    const score = Math.min(100, Math.round((earned / totalWeight) * 100));
    if (score >= 25) {
      results.push({
        property: prop,
        score,
        reasons: reasons.slice(0, 4),
        matchesAllStrict: score >= 95,
      });
    }
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return getPrimaryNumericPrice(a.property) - getPrimaryNumericPrice(b.property);
  });

  return results;
}
