/**
 * Property Data Extractor
 * Extracts structured property data from scraped content
 */

/**
 * Extract property data from text/markdown content
 * @param {object} scrapedData - Data from Firecrawl
 * @param {object} address - Original address
 * @returns {object} - Structured property data
 */
function extractPropertyFromContent(scrapedData, address) {
  if (!scrapedData) return null;

  const content = scrapedData.markdown || scrapedData.description || '';
  const title = scrapedData.title || '';
  const allText = `${title} ${content}`.toLowerCase();

  return {
    // Basic address info
    address: address.street,
    city: address.city,
    state: address.state,
    zipCode: address.zipCode,

    // Extract pricing
    price: extractPrice(allText),

    // Extract property details
    bedrooms: extractNumber(allText, ['bed', 'br', 'bedroom']),
    bathrooms: extractNumber(allText, ['bath', 'ba', 'bathroom']),
    squareFeet: extractSquareFeet(allText),
    lotSize: extractLotSize(allText),
    yearBuilt: extractYear(allText),

    // Property type
    propertyType: extractPropertyType(allText),

    // Status
    status: extractStatus(allText),

    // MLS number
    mlsNumber: extractMLSNumber(allText),

    // Description
    description: extractDescription(content),

    // Images
    images: extractImages(scrapedData),

    // Source information
    sourceUrl: scrapedData.sourceUrl,
    scrapedAt: new Date().toISOString(),

    // Raw data for debugging
    _rawTitle: title,
    _rawContent: content.substring(0, 500) // First 500 chars
  };
}

/**
 * Extract price from text
 * @param {string} text - Text to search
 * @returns {number|null} - Extracted price
 */
function extractPrice(text) {
  // Look for patterns like $500,000 or $500000 or 500,000 or 500K
  const patterns = [
    /\$\s*(\d{1,3}(?:,\d{3})+)/,  // $500,000
    /\$\s*(\d+)/,                   // $500000
    /price[:\s]+\$?\s*(\d{1,3}(?:,\d{3})+)/i,  // Price: $500,000
    /(\d+)\s*k\b/i                  // 500K
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      let price = match[1].replace(/,/g, '');

      // Handle K notation (e.g., 500K)
      if (text.match(/k\b/i)) {
        price = parseInt(price) * 1000;
      }

      const numPrice = parseInt(price);

      // Sanity check: price should be between $10,000 and $50,000,000
      if (numPrice >= 10000 && numPrice <= 50000000) {
        return numPrice;
      }
    }
  }

  return null;
}

/**
 * Extract a number associated with certain keywords
 * @param {string} text - Text to search
 * @param {Array} keywords - Keywords to search for
 * @returns {number|null} - Extracted number
 */
function extractNumber(text, keywords) {
  for (const keyword of keywords) {
    // Look for patterns like "3 bed", "3 bedroom", "bed: 3", "bedroom: 3"
    const patterns = [
      new RegExp(`(\\d+)\\s*${keyword}`, 'i'),
      new RegExp(`${keyword}[:\\s]+(\\d+)`, 'i')
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const num = parseInt(match[1]);
        // Sanity check
        if (num > 0 && num < 50) {
          return num;
        }
      }
    }
  }

  return null;
}

/**
 * Extract square feet
 * @param {string} text - Text to search
 * @returns {number|null} - Extracted square feet
 */
function extractSquareFeet(text) {
  const patterns = [
    /(\d{1,3}(?:,\d{3})+)\s*(?:sq\.?\s*ft|sqft|square feet)/i,
    /(\d+)\s*(?:sq\.?\s*ft|sqft|square feet)/i,
    /(?:sq\.?\s*ft|sqft|square feet)[:\s]+(\d{1,3}(?:,\d{3})+)/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const sqft = parseInt(match[1].replace(/,/g, ''));
      // Sanity check: 100 - 50,000 sq ft
      if (sqft >= 100 && sqft <= 50000) {
        return sqft;
      }
    }
  }

  return null;
}

/**
 * Extract lot size
 * @param {string} text - Text to search
 * @returns {number|null} - Extracted lot size in acres
 */
function extractLotSize(text) {
  const patterns = [
    /([\d.]+)\s*acres?/i,
    /lot[:\s]+([\d.]+)\s*acres?/i,
    /(\d{1,3}(?:,\d{3})+)\s*sq\.?\s*ft\s*lot/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      let size = parseFloat(match[1].replace(/,/g, ''));

      // If in sq ft, convert to acres (1 acre = 43,560 sq ft)
      if (text.includes('sq') && !text.includes('acre')) {
        size = size / 43560;
      }

      // Sanity check: 0.01 - 100 acres
      if (size >= 0.01 && size <= 100) {
        return size;
      }
    }
  }

  return null;
}

/**
 * Extract year built
 * @param {string} text - Text to search
 * @returns {number|null} - Extracted year
 */
function extractYear(text) {
  const patterns = [
    /built[:\s]+(\d{4})/i,
    /year built[:\s]+(\d{4})/i,
    /(\d{4})\s*built/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const year = parseInt(match[1]);
      const currentYear = new Date().getFullYear();

      // Sanity check: year should be between 1800 and current year + 2
      if (year >= 1800 && year <= currentYear + 2) {
        return year;
      }
    }
  }

  return null;
}

/**
 * Extract property type
 * @param {string} text - Text to search
 * @returns {string|null} - Property type
 */
function extractPropertyType(text) {
  const types = {
    'single family': 'SINGLE_FAMILY',
    'single-family': 'SINGLE_FAMILY',
    'townhouse': 'TOWNHOUSE',
    'condo': 'CONDO',
    'condominium': 'CONDO',
    'multi-family': 'MULTI_FAMILY',
    'multifamily': 'MULTI_FAMILY',
    'apartment': 'APARTMENT',
    'land': 'LAND',
    'lot': 'LAND',
    'commercial': 'COMMERCIAL'
  };

  for (const [keyword, type] of Object.entries(types)) {
    if (text.includes(keyword)) {
      return type;
    }
  }

  return 'SINGLE_FAMILY'; // Default
}

/**
 * Extract listing status
 * @param {string} text - Text to search
 * @returns {string} - Status
 */
function extractStatus(text) {
  const statuses = {
    'for sale': 'FOR_SALE',
    'active': 'FOR_SALE',
    'sold': 'SOLD',
    'pending': 'PENDING',
    'under contract': 'PENDING',
    'withdrawn': 'WITHDRAWN',
    'expired': 'EXPIRED',
    'off market': 'WITHDRAWN'
  };

  for (const [keyword, status] of Object.entries(statuses)) {
    if (text.includes(keyword)) {
      return status;
    }
  }

  return 'FOR_SALE'; // Default
}

/**
 * Extract MLS number
 * @param {string} text - Text to search
 * @returns {string|null} - MLS number
 */
function extractMLSNumber(text) {
  const patterns = [
    /mls[#:\s]+([a-z0-9-]+)/i,
    /mls number[:\s]+([a-z0-9-]+)/i,
    /#([a-z0-9-]{5,})/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].toUpperCase();
    }
  }

  return null;
}

/**
 * Extract description
 * @param {string} content - Content to extract from
 * @returns {string|null} - Description
 */
function extractDescription(content) {
  if (!content) return null;

  // Look for common description patterns
  const descPattern = /(?:description|about this property)[:\s]+(.{100,}?)(?:\n\n|\n[A-Z])/is;
  const match = content.match(descPattern);

  if (match) {
    return match[1].trim().substring(0, 500);
  }

  // Otherwise, take first substantial paragraph
  const paragraphs = content.split('\n\n');
  for (const para of paragraphs) {
    if (para.length > 100 && para.length < 1000) {
      return para.trim();
    }
  }

  return null;
}

/**
 * Extract image URLs
 * @param {object} scrapedData - Scraped data
 * @returns {Array} - Array of image URLs
 */
function extractImages(scrapedData) {
  const images = [];

  // Check metadata for images
  if (scrapedData.metadata && scrapedData.metadata.images) {
    images.push(...scrapedData.metadata.images);
  }

  // Extract from markdown
  if (scrapedData.markdown) {
    const imgPattern = /!\[.*?\]\((https?:\/\/[^\)]+)\)/g;
    let match;
    while ((match = imgPattern.exec(scrapedData.markdown)) !== null) {
      images.push(match[1]);
    }
  }

  // Deduplicate
  return [...new Set(images)];
}

/**
 * Validate extracted property data
 * @param {object} property - Property object
 * @returns {object} - Validation result
 */
function validatePropertyData(property) {
  const errors = [];
  const warnings = [];

  // Required fields
  if (!property.address) errors.push('Missing address');
  if (!property.city) errors.push('Missing city');
  if (!property.state) errors.push('Missing state');
  if (!property.zipCode) errors.push('Missing zipCode');

  // Data quality warnings
  if (!property.price) warnings.push('Price not found');
  if (!property.bedrooms) warnings.push('Bedrooms not found');
  if (!property.bathrooms) warnings.push('Bathrooms not found');
  if (!property.squareFeet) warnings.push('Square feet not found');

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    completeness: calculateCompleteness(property)
  };
}

/**
 * Calculate data completeness percentage
 * @param {object} property - Property object
 * @returns {number} - Completeness percentage (0-100)
 */
function calculateCompleteness(property) {
  const fields = [
    'address', 'city', 'state', 'zipCode',
    'price', 'bedrooms', 'bathrooms', 'squareFeet',
    'lotSize', 'yearBuilt', 'propertyType', 'status',
    'mlsNumber', 'description'
  ];

  const filledFields = fields.filter(field => {
    const value = property[field];
    return value !== null && value !== undefined && value !== '';
  }).length;

  return Math.round((filledFields / fields.length) * 100);
}

module.exports = {
  extractPropertyFromContent,
  extractPrice,
  extractNumber,
  extractSquareFeet,
  extractLotSize,
  extractYear,
  extractPropertyType,
  extractStatus,
  extractMLSNumber,
  extractDescription,
  extractImages,
  validatePropertyData,
  calculateCompleteness
};
