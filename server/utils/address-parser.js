/**
 * Address Parser Utility
 * Parses and normalizes address data
 */

/**
 * Parse a CSV line or tab-separated line into address components
 * @param {string} line - Address line
 * @returns {object} - Parsed address
 */
function parseAddressLine(line) {
  // Split by tab or multiple spaces (common in CSV/TSV)
  const parts = line.split(/\t+|\s{2,}/).map(p => p.trim()).filter(p => p);

  if (parts.length < 4) {
    console.warn(`Invalid address line: ${line}`);
    return null;
  }

  return {
    street: parts[0],
    city: parts[1],
    state: parts[2],
    zipCode: parts[3]
  };
}

/**
 * Parse addresses from text content
 * @param {string} content - Text content with addresses
 * @returns {Array} - Array of parsed addresses
 */
function parseAddressesFromText(content) {
  const lines = content.split('\n').filter(line => line.trim());
  const addresses = [];

  for (const line of lines) {
    const address = parseAddressLine(line);
    if (address) {
      addresses.push(address);
    }
  }

  return addresses;
}

/**
 * Format address for display
 * @param {object} address - Address object
 * @returns {string} - Formatted address
 */
function formatAddress(address) {
  return `${address.street}, ${address.city}, ${address.state} ${address.zipCode}`;
}

/**
 * Normalize address components
 * @param {object} address - Address object
 * @returns {object} - Normalized address
 */
function normalizeAddress(address) {
  return {
    street: normalizeStreet(address.street),
    city: normalizeCity(address.city),
    state: normalizeState(address.state),
    zipCode: normalizeZipCode(address.zipCode)
  };
}

/**
 * Normalize street address
 * @param {string} street - Street address
 * @returns {string} - Normalized street
 */
function normalizeStreet(street) {
  if (!street) return street;

  // Common abbreviations to expand
  const replacements = {
    ' St$': ' Street',
    ' Ave$': ' Avenue',
    ' Blvd$': ' Boulevard',
    ' Dr$': ' Drive',
    ' Rd$': ' Road',
    ' Ln$': ' Lane',
    ' Ct$': ' Court',
    ' Cir$': ' Circle',
    ' Pl$': ' Place',
    ' Ext$': ' Extension'
  };

  let normalized = street.trim();

  for (const [pattern, replacement] of Object.entries(replacements)) {
    normalized = normalized.replace(new RegExp(pattern, 'i'), replacement);
  }

  return normalized;
}

/**
 * Normalize city name
 * @param {string} city - City name
 * @returns {string} - Normalized city
 */
function normalizeCity(city) {
  if (!city) return city;
  return city.trim();
}

/**
 * Normalize state
 * @param {string} state - State abbreviation or name
 * @returns {string} - Normalized state (2-letter code)
 */
function normalizeState(state) {
  if (!state) return state;

  const stateMap = {
    'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR',
    'california': 'CA', 'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE',
    'florida': 'FL', 'georgia': 'GA', 'hawaii': 'HI', 'idaho': 'ID',
    'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA', 'kansas': 'KS',
    'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
    'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS',
    'missouri': 'MO', 'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV',
    'new hampshire': 'NH', 'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY',
    'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH', 'oklahoma': 'OK',
    'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
    'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT',
    'vermont': 'VT', 'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV',
    'wisconsin': 'WI', 'wyoming': 'WY'
  };

  const normalized = state.trim().toUpperCase();

  // If already 2-letter code, return it
  if (normalized.length === 2) {
    return normalized;
  }

  // Try to map from full name
  return stateMap[state.toLowerCase()] || normalized;
}

/**
 * Normalize zip code
 * @param {string} zipCode - Zip code
 * @returns {string} - Normalized zip code
 */
function normalizeZipCode(zipCode) {
  if (!zipCode) return zipCode;

  // Remove any non-digit characters and take first 5 digits
  const digits = zipCode.toString().replace(/\D/g, '');
  return digits.substring(0, 5);
}

/**
 * Validate address object
 * @param {object} address - Address object
 * @returns {object} - Validation result
 */
function validateAddress(address) {
  const errors = [];

  if (!address.street || address.street.trim() === '') {
    errors.push('Street address is required');
  }

  if (!address.city || address.city.trim() === '') {
    errors.push('City is required');
  }

  if (!address.state || address.state.trim() === '') {
    errors.push('State is required');
  }

  if (!address.zipCode) {
    errors.push('Zip code is required');
  } else {
    const zipPattern = /^\d{5}$/;
    if (!zipPattern.test(address.zipCode.toString().replace(/\D/g, '').substring(0, 5))) {
      errors.push('Invalid zip code format');
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  parseAddressLine,
  parseAddressesFromText,
  formatAddress,
  normalizeAddress,
  normalizeStreet,
  normalizeCity,
  normalizeState,
  normalizeZipCode,
  validateAddress
};
