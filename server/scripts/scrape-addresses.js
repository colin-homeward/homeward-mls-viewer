#!/usr/bin/env node

/**
 * Address Scraper Script
 * Scrapes property data for a list of addresses using Firecrawl
 */

require('dotenv').config();
const firecrawlService = require('../services/firecrawl.service');
const { extractPropertyFromContent, validatePropertyData } = require('../utils/property-extractor');
const { normalizeAddress, formatAddress, validateAddress } = require('../utils/address-parser');
const fs = require('fs').promises;
const path = require('path');

// Addresses to scrape
const ADDRESSES = [
  { street: '715 S Ext Rd', city: 'Mesa', state: 'AZ', zipCode: '85210' },
  { street: '217 Dam Town Rd', city: 'Fort Defiance', state: 'VA', zipCode: '24437' },
  { street: '1504 Kandinsky Bend', city: 'Pflugerville', state: 'TX', zipCode: '78660' },
  { street: 'Crestwood Ct', city: 'Paulding County', state: 'GA', zipCode: '30134' },
  { street: '214 Stephanie Dr', city: 'Kerrville', state: 'TX', zipCode: '78028' },
  { street: '503 Swanee Dr', city: 'Austin', state: 'TX', zipCode: '78752' },
  { street: '185 Westfield Rd', city: 'Fanwood', state: 'NJ', zipCode: '7023' },
  { street: 'Wildwest Dr', city: 'Fort Worth', state: 'TX', zipCode: '76131' },
  { street: '290 W 12th Ave', city: 'Denver', state: 'CO', zipCode: '80204' },
  { street: '4402 Authentic Dr', city: 'Austin', state: 'TX', zipCode: '78703' },
  { street: '13393 E Asbury Dr', city: 'Aurora', state: 'CO', zipCode: '80014' },
  { street: '2632 Century Park Blvd', city: 'Austin', state: 'TX', zipCode: '78727' },
  { street: '609 Cardenas Ln', city: 'Manchaca', state: 'TX', zipCode: '78652' },
  { street: '711 McQueen St', city: 'Austin', state: 'TX', zipCode: '78745' },
  { street: '6010 Long Champ Ct', city: 'Austin', state: 'TX', zipCode: '78746' },
  { street: '164 Loy St', city: 'Ellijay', state: 'GA', zipCode: '30540' },
  { street: '6333 Settlers Way', city: 'Katy', state: 'TX', zipCode: '77493' },
  { street: '2214 S Lakeline Blvd', city: 'Cedar Park', state: 'TX', zipCode: '78613' },
  { street: '806 Oak St', city: 'Wylie', state: 'TX', zipCode: '75098' },
  { street: 'Via Del Corso Dr', city: 'Bee Cave', state: 'TX', zipCode: '78669' },
  { street: '1800 Lavaca St', city: 'Austin', state: 'TX', zipCode: '78701' },
  { street: '17929 Kenai Fjords Dr', city: 'Pflugerville', state: 'TX', zipCode: '78660' },
  { street: '2644 W. Augusta Blvd', city: 'Chicago', state: 'IL', zipCode: '60622' },
  { street: '2613 Preakness Pl', city: 'McKinney', state: 'TX', zipCode: '75071' },
  { street: '360 Nueces St', city: 'Austin', state: 'TX', zipCode: '78701' },
  { street: '2318 Euclid Ave', city: 'Austin', state: 'TX', zipCode: '78704' },
  { street: '2100 Pipers Field Dr', city: 'Austin', state: 'TX', zipCode: '78758' },
  { street: '6000 S Congress Ave', city: 'Austin', state: 'TX', zipCode: '78745' },
  { street: '12 Plaza Rd', city: 'Fair Lawn', state: 'NJ', zipCode: '7410' },
  { street: '2324 Twisted Willow Ln', city: 'Liberty Hill', state: 'TX', zipCode: '78642' },
  { street: '3073 Maverick Dr', city: 'Heath', state: 'TX', zipCode: '75032' },
  { street: '4137 S Mobile Cir', city: 'Aurora', state: 'CO', zipCode: '80013' },
  { street: '900 Old Mill Rd', city: 'Cedar Park', state: 'TX', zipCode: '78613' },
  { street: '260 Baldovino Skyway', city: 'Briarcliff', state: 'TX', zipCode: '78669' },
  { street: '9758 Laredo St', city: 'Commerce City', state: 'CO', zipCode: '80022' },
  { street: '6840 W 84th Cir', city: 'Arvada', state: 'CO', zipCode: '80003' },
  { street: '2716 Halcyon Dr', city: 'Austin', state: 'TX', zipCode: '78702' },
  { street: '18736 Nautical Dr', city: 'Cornelius', state: 'NC', zipCode: '28031' },
  { street: '1101 E Parmer Ln', city: 'Austin', state: 'TX', zipCode: '78753' },
  { street: '8200 Neely Dr', city: 'Austin', state: 'TX', zipCode: '78759' },
  { street: '225 Sage Hill Dr', city: 'Carrollton', state: 'GA', zipCode: '30116' },
  { street: '8518 Cahill Dr', city: 'Austin', state: 'TX', zipCode: '78729' },
  { street: '1713 Lantana Dr', city: 'Round Rock', state: 'TX', zipCode: '78664' },
  { street: '2012 E 13th St', city: 'Austin', state: 'TX', zipCode: '78702' },
  { street: '604 N Bluff Dr', city: 'Austin', state: 'TX', zipCode: '78745' }
];

/**
 * Main scraping function
 */
async function main() {
  console.log('='.repeat(80));
  console.log('FIRECRAWL ADDRESS SCRAPER');
  console.log('='.repeat(80));
  console.log(`\nTotal addresses to scrape: ${ADDRESSES.length}\n`);

  // Check if Firecrawl is available
  if (!firecrawlService.isAvailable()) {
    console.error('❌ ERROR: Firecrawl API key not configured!');
    console.error('Please set FIRECRAWL_API_KEY in your .env file\n');
    process.exit(1);
  }

  // Test connection
  console.log('Testing Firecrawl connection...');
  const connectionOk = await firecrawlService.testConnection();
  if (!connectionOk) {
    console.error('❌ ERROR: Could not connect to Firecrawl API\n');
    process.exit(1);
  }
  console.log('✓ Connected to Firecrawl API\n');

  // Normalize addresses
  console.log('Normalizing addresses...');
  const normalizedAddresses = ADDRESSES.map(addr => {
    const normalized = normalizeAddress(addr);
    const validation = validateAddress(normalized);

    if (!validation.valid) {
      console.warn(`⚠ Warning: Invalid address: ${formatAddress(addr)}`);
      console.warn(`  Errors: ${validation.errors.join(', ')}`);
    }

    return normalized;
  });
  console.log(`✓ Normalized ${normalizedAddresses.length} addresses\n`);

  // Remove duplicates
  const uniqueAddresses = removeDuplicateAddresses(normalizedAddresses);
  console.log(`✓ Found ${uniqueAddresses.length} unique addresses (removed ${normalizedAddresses.length - uniqueAddresses.length} duplicates)\n`);

  // Get scraping options from command line or use defaults
  const options = {
    batchSize: parseInt(process.env.SCRAPING_BATCH_SIZE) || 5,
    delay: parseInt(process.env.SCRAPING_RATE_LIMIT_MS) || 2000,
    dataPoints: [
      'price',
      'beds',
      'baths',
      'square feet',
      'lot size',
      'year built',
      'property type',
      'MLS number',
      'status',
      'listing agent',
      'photos'
    ]
  };

  console.log('Scraping options:');
  console.log(`  - Batch size: ${options.batchSize}`);
  console.log(`  - Rate limit: ${options.delay}ms between requests`);
  console.log(`  - Data points: ${options.dataPoints.join(', ')}`);
  console.log('');

  // Start scraping
  console.log('Starting scraping process...\n');
  console.log('='.repeat(80));

  const startTime = Date.now();
  const results = await firecrawlService.batchScrapeAddresses(uniqueAddresses, options);
  const endTime = Date.now();

  console.log('='.repeat(80));
  console.log('\nScraping completed!\n');

  // Process results
  const processedData = processResults(results);

  // Display summary
  displaySummary(processedData, startTime, endTime);

  // Save results
  await saveResults(processedData);

  // Display sample data
  displaySampleData(processedData);

  console.log('\n' + '='.repeat(80));
  console.log('SCRAPING COMPLETE');
  console.log('='.repeat(80));
}

/**
 * Remove duplicate addresses
 * @param {Array} addresses - Array of address objects
 * @returns {Array} - Unique addresses
 */
function removeDuplicateAddresses(addresses) {
  const seen = new Set();
  return addresses.filter(addr => {
    const key = formatAddress(addr).toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * Process scraping results
 * @param {Array} results - Raw scraping results
 * @returns {object} - Processed data
 */
function processResults(results) {
  const processed = {
    successful: [],
    failed: [],
    properties: []
  };

  for (const result of results) {
    if (result.success && result.extractedData) {
      // Extract property data
      const property = extractPropertyFromContent(result.extractedData, result.address);

      if (property) {
        const validation = validatePropertyData(property);
        property._validation = validation;

        processed.properties.push(property);
        processed.successful.push({
          address: result.address,
          property,
          validation
        });
      } else {
        processed.failed.push({
          address: result.address,
          reason: 'Could not extract property data'
        });
      }
    } else {
      processed.failed.push({
        address: result.address,
        reason: result.searchResult?.error || 'Search failed'
      });
    }
  }

  return processed;
}

/**
 * Display summary statistics
 * @param {object} data - Processed data
 * @param {number} startTime - Start timestamp
 * @param {number} endTime - End timestamp
 */
function displaySummary(data, startTime, endTime) {
  const duration = ((endTime - startTime) / 1000).toFixed(2);
  const avgTime = (duration / (data.successful.length + data.failed.length)).toFixed(2);

  console.log('SUMMARY STATISTICS');
  console.log('-'.repeat(80));
  console.log(`Total addresses processed: ${data.successful.length + data.failed.length}`);
  console.log(`✓ Successful: ${data.successful.length}`);
  console.log(`✗ Failed: ${data.failed.length}`);
  console.log(`Success rate: ${((data.successful.length / (data.successful.length + data.failed.length)) * 100).toFixed(1)}%`);
  console.log(`Total time: ${duration}s`);
  console.log(`Average time per address: ${avgTime}s`);
  console.log('');

  // Data completeness statistics
  if (data.properties.length > 0) {
    const completeness = data.properties.map(p => p._validation.completeness);
    const avgCompleteness = (completeness.reduce((a, b) => a + b, 0) / completeness.length).toFixed(1);
    const minCompleteness = Math.min(...completeness);
    const maxCompleteness = Math.max(...completeness);

    console.log('DATA QUALITY');
    console.log('-'.repeat(80));
    console.log(`Average completeness: ${avgCompleteness}%`);
    console.log(`Min completeness: ${minCompleteness}%`);
    console.log(`Max completeness: ${maxCompleteness}%`);
    console.log('');

    // Field extraction success rates
    const fields = ['price', 'bedrooms', 'bathrooms', 'squareFeet', 'yearBuilt'];
    console.log('Field extraction rates:');
    for (const field of fields) {
      const count = data.properties.filter(p => p[field] !== null && p[field] !== undefined).length;
      const rate = ((count / data.properties.length) * 100).toFixed(1);
      console.log(`  ${field}: ${rate}% (${count}/${data.properties.length})`);
    }
    console.log('');
  }

  // Failed addresses
  if (data.failed.length > 0) {
    console.log('FAILED ADDRESSES');
    console.log('-'.repeat(80));
    data.failed.forEach((fail, index) => {
      console.log(`${index + 1}. ${formatAddress(fail.address)}`);
      console.log(`   Reason: ${fail.reason}`);
    });
    console.log('');
  }
}

/**
 * Save results to files
 * @param {object} data - Processed data
 */
async function saveResults(data) {
  const outputDir = path.join(__dirname, '../output');

  try {
    // Create output directory
    await fs.mkdir(outputDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

    // Save properties as JSON
    const propertiesFile = path.join(outputDir, `scraped-properties-${timestamp}.json`);
    await fs.writeFile(propertiesFile, JSON.stringify(data.properties, null, 2));
    console.log(`✓ Saved properties to: ${propertiesFile}`);

    // Save full results
    const resultsFile = path.join(outputDir, `scraping-results-${timestamp}.json`);
    await fs.writeFile(resultsFile, JSON.stringify(data, null, 2));
    console.log(`✓ Saved full results to: ${resultsFile}`);

    // Save as CSV
    const csvFile = path.join(outputDir, `scraped-properties-${timestamp}.csv`);
    await saveAsCSV(data.properties, csvFile);
    console.log(`✓ Saved CSV to: ${csvFile}`);

    console.log('');
  } catch (error) {
    console.error('Error saving results:', error.message);
  }
}

/**
 * Save properties as CSV
 * @param {Array} properties - Property objects
 * @param {string} filePath - Output file path
 */
async function saveAsCSV(properties, filePath) {
  const headers = [
    'address', 'city', 'state', 'zipCode', 'price', 'bedrooms', 'bathrooms',
    'squareFeet', 'lotSize', 'yearBuilt', 'propertyType', 'status',
    'mlsNumber', 'sourceUrl', 'completeness'
  ];

  const rows = properties.map(p => {
    return headers.map(header => {
      let value = header === 'completeness' ? p._validation.completeness : p[header];
      if (value === null || value === undefined) value = '';
      // Escape commas and quotes
      value = String(value).replace(/"/g, '""');
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        value = `"${value}"`;
      }
      return value;
    }).join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  await fs.writeFile(filePath, csv);
}

/**
 * Display sample data
 * @param {object} data - Processed data
 */
function displaySampleData(data) {
  if (data.successful.length === 0) return;

  console.log('SAMPLE SCRAPED DATA (First 3 properties)');
  console.log('-'.repeat(80));

  const samples = data.successful.slice(0, 3);

  samples.forEach((item, index) => {
    const p = item.property;
    console.log(`\n${index + 1}. ${formatAddress(item.address)}`);
    console.log(`   Price: ${p.price ? '$' + p.price.toLocaleString() : 'N/A'}`);
    console.log(`   Beds/Baths: ${p.bedrooms || 'N/A'} / ${p.bathrooms || 'N/A'}`);
    console.log(`   Sq Ft: ${p.squareFeet ? p.squareFeet.toLocaleString() : 'N/A'}`);
    console.log(`   Year Built: ${p.yearBuilt || 'N/A'}`);
    console.log(`   Type: ${p.propertyType || 'N/A'}`);
    console.log(`   Status: ${p.status || 'N/A'}`);
    console.log(`   MLS: ${p.mlsNumber || 'N/A'}`);
    console.log(`   Source: ${p.sourceUrl || 'N/A'}`);
    console.log(`   Completeness: ${item.validation.completeness}%`);
  });

  console.log('');
}

// Run the scraper
if (require.main === module) {
  main().catch(error => {
    console.error('\n❌ FATAL ERROR:', error.message);
    console.error(error.stack);
    process.exit(1);
  });
}

module.exports = { main, ADDRESSES };
