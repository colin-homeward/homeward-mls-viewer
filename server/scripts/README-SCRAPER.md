# Firecrawl Address Scraper

This directory contains the Firecrawl-based address scraper for the Homeward MLS Viewer application.

## Overview

The scraper uses Firecrawl's search functionality to automatically find and extract property data for a list of addresses. It intelligently determines what data points to scrape based on the search results.

## Features

- **Automated Address Scraping**: Scrapes property data from multiple sources using Firecrawl search
- **Intelligent Data Extraction**: Automatically detects and extracts:
  - Price
  - Bedrooms & Bathrooms
  - Square footage
  - Lot size
  - Year built
  - Property type
  - MLS number
  - Listing status
  - Agent information
  - Property images
- **Batch Processing**: Processes addresses in batches with rate limiting
- **Data Validation**: Validates and scores data completeness
- **Multiple Output Formats**: Saves results as JSON and CSV
- **Duplicate Detection**: Automatically removes duplicate addresses
- **Error Handling**: Robust error handling with detailed reporting

## Setup

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Configure Environment

Copy the environment template and add your Firecrawl API key:

```bash
cp env.example .env
```

Edit `.env` and add your Firecrawl API key:

```env
# Firecrawl Configuration
FIRECRAWL_API_KEY=your_actual_api_key_here
FIRECRAWL_API_URL=https://api.firecrawl.dev/v1

# Scraping Configuration
SCRAPING_ENABLED=true
SCRAPING_BATCH_SIZE=5
SCRAPING_RATE_LIMIT_MS=2000
```

**Where to get a Firecrawl API key:**
- Sign up at [https://firecrawl.dev](https://firecrawl.dev)
- Navigate to your dashboard
- Copy your API key

### 3. Verify Setup

Test your Firecrawl connection:

```bash
npm run scrape-addresses
```

The script will check your API key and connection before starting the scrape.

## Usage

### Basic Usage

Run the scraper with the pre-configured addresses:

```bash
npm run scrape-addresses
```

### Output

The scraper creates an `output/` directory with three files:

1. **scraped-properties-{timestamp}.json** - Property data in JSON format
2. **scraping-results-{timestamp}.json** - Full results including metadata
3. **scraped-properties-{timestamp}.csv** - Property data in CSV format

### Customizing Addresses

Edit `scripts/scrape-addresses.js` and modify the `ADDRESSES` array:

```javascript
const ADDRESSES = [
  { street: '123 Main St', city: 'Austin', state: 'TX', zipCode: '78701' },
  { street: '456 Oak Ave', city: 'Dallas', state: 'TX', zipCode: '75201' },
  // Add more addresses...
];
```

### Customizing Data Points

You can customize what data points to search for by modifying the options:

```javascript
const options = {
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
    'photos',
    // Add custom data points...
  ]
};
```

## Architecture

### File Structure

```
server/
├── services/
│   └── firecrawl.service.js      # Firecrawl API wrapper
├── utils/
│   ├── property-extractor.js     # Data extraction logic
│   └── address-parser.js         # Address parsing utilities
├── scripts/
│   └── scrape-addresses.js       # Main scraper script
└── output/                        # Scraped data output (auto-created)
```

### How It Works

1. **Address Normalization**: Addresses are normalized and validated
2. **Duplicate Removal**: Duplicate addresses are automatically removed
3. **Batch Processing**: Addresses are processed in configurable batches
4. **Search**: For each address, Firecrawl searches for property listings
5. **Data Extraction**: Property data is extracted from search results using pattern matching
6. **Validation**: Data is validated and scored for completeness
7. **Storage**: Results are saved in multiple formats

### Data Extraction

The property extractor uses intelligent pattern matching to extract:

- **Price**: `$500,000`, `500K`, `Price: $500,000`
- **Bedrooms**: `3 bed`, `3 bedroom`, `bed: 3`
- **Bathrooms**: `2 bath`, `2.5 ba`, `bath: 2`
- **Square Feet**: `2,500 sq ft`, `2500 sqft`
- **Lot Size**: `0.25 acres`, `10,890 sq ft lot`
- **Year Built**: `Built 2020`, `Year built: 2020`
- **Property Type**: `Single family`, `Condo`, `Townhouse`
- **Status**: `For sale`, `Sold`, `Pending`
- **MLS Number**: `MLS#123456`, `#MLS123456`

## Configuration Options

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `FIRECRAWL_API_KEY` | - | **Required**. Your Firecrawl API key |
| `FIRECRAWL_API_URL` | `https://api.firecrawl.dev/v1` | Firecrawl API endpoint |
| `SCRAPING_ENABLED` | `true` | Enable/disable scraping |
| `SCRAPING_BATCH_SIZE` | `5` | Number of addresses to process in parallel |
| `SCRAPING_RATE_LIMIT_MS` | `2000` | Delay between requests (milliseconds) |

### Batch Processing

The scraper processes addresses in batches to:
- Respect rate limits
- Avoid overwhelming the API
- Provide progress updates
- Enable graceful error recovery

Adjust batch size and rate limit based on your Firecrawl plan limits.

## Output Format

### JSON Output

```json
{
  "address": "123 Main St",
  "city": "Austin",
  "state": "TX",
  "zipCode": "78701",
  "price": 500000,
  "bedrooms": 3,
  "bathrooms": 2.5,
  "squareFeet": 2500,
  "lotSize": 0.25,
  "yearBuilt": 2020,
  "propertyType": "SINGLE_FAMILY",
  "status": "FOR_SALE",
  "mlsNumber": "MLS123456",
  "description": "Beautiful home in downtown Austin...",
  "images": ["https://example.com/image1.jpg"],
  "sourceUrl": "https://source.com/listing",
  "scrapedAt": "2025-11-15T12:00:00.000Z"
}
```

### CSV Output

Includes all major fields in a spreadsheet-friendly format for easy analysis in Excel or Google Sheets.

## Data Quality

The scraper provides data quality metrics:

- **Completeness Score**: Percentage of fields successfully extracted (0-100%)
- **Validation**: Identifies missing required fields
- **Field Extraction Rates**: Success rate for each data point
- **Average Quality**: Overall data quality across all properties

## Troubleshooting

### "Firecrawl API key not configured"

- Ensure `FIRECRAWL_API_KEY` is set in your `.env` file
- Verify the API key is valid (no extra spaces or quotes)
- Check that `.env` is in the `server/` directory

### "Could not connect to Firecrawl API"

- Verify your internet connection
- Check if Firecrawl service is operational
- Confirm your API key is valid and active
- Check rate limits on your Firecrawl plan

### Low Data Completeness

- The scraper relies on pattern matching in search results
- Some properties may have limited public data
- Try adjusting `dataPoints` in options to be more specific
- Check the `sourceUrl` in results to verify data source

### Rate Limiting

If you encounter rate limiting:
- Increase `SCRAPING_RATE_LIMIT_MS` in `.env`
- Decrease `SCRAPING_BATCH_SIZE`
- Upgrade your Firecrawl plan for higher limits

## Best Practices

1. **Start Small**: Test with a few addresses first
2. **Monitor Progress**: Watch the console output for errors
3. **Check Data Quality**: Review the completeness scores
4. **Verify Sources**: Check `sourceUrl` to ensure data is from reliable sources
5. **Rate Limits**: Be mindful of your Firecrawl plan limits
6. **Backups**: Keep the JSON output files for record-keeping

## Examples

### Example: Scrape 5 Test Addresses

```javascript
const ADDRESSES = [
  { street: '360 Nueces St', city: 'Austin', state: 'TX', zipCode: '78701' },
  { street: '2318 Euclid Ave', city: 'Austin', state: 'TX', zipCode: '78704' },
  { street: '290 W 12th Ave', city: 'Denver', state: 'CO', zipCode: '80204' },
  { street: '185 Westfield Rd', city: 'Fanwood', state: 'NJ', zipCode: '7023' },
  { street: '806 Oak St', city: 'Wylie', state: 'TX', zipCode: '75098' }
];
```

Run with: `npm run scrape-addresses`

### Example Output

```
================================================================================
FIRECRAWL ADDRESS SCRAPER
================================================================================

Total addresses to scrape: 5

Testing Firecrawl connection...
✓ Connected to Firecrawl API

Normalizing addresses...
✓ Normalized 5 addresses

✓ Found 5 unique addresses (removed 0 duplicates)

Scraping options:
  - Batch size: 5
  - Rate limit: 2000ms between requests
  - Data points: price, beds, baths, square feet, lot size, year built, property type, MLS number, status, listing agent, photos

Starting scraping process...

================================================================================
Processing batch 1/1
Searching for: 360 Nueces St, Austin, TX 78701
Searching for: 2318 Euclid Ave, Austin, TX 78704
...

================================================================================

Scraping completed!

SUMMARY STATISTICS
--------------------------------------------------------------------------------
Total addresses processed: 5
✓ Successful: 5
✗ Failed: 0
Success rate: 100.0%
Total time: 12.5s
Average time per address: 2.5s

DATA QUALITY
--------------------------------------------------------------------------------
Average completeness: 78.5%
Min completeness: 64%
Max completeness: 93%

Field extraction rates:
  price: 100.0% (5/5)
  bedrooms: 100.0% (5/5)
  bathrooms: 100.0% (5/5)
  squareFeet: 80.0% (4/5)
  yearBuilt: 60.0% (3/5)

✓ Saved properties to: server/output/scraped-properties-2025-11-15.json
✓ Saved full results to: server/output/scraping-results-2025-11-15.json
✓ Saved CSV to: server/output/scraped-properties-2025-11-15.csv
```

## API Reference

### FirecrawlService

```javascript
const firecrawlService = require('../services/firecrawl.service');

// Search for property
const result = await firecrawlService.searchProperty(address, options);

// Scrape specific URL
const scraped = await firecrawlService.scrapeUrl(url, options);

// Batch scrape addresses
const results = await firecrawlService.batchScrapeAddresses(addresses, options);

// Test connection
const isConnected = await firecrawlService.testConnection();
```

### PropertyExtractor

```javascript
const { extractPropertyFromContent, validatePropertyData } = require('../utils/property-extractor');

// Extract property data
const property = extractPropertyFromContent(scrapedData, address);

// Validate data
const validation = validatePropertyData(property);
console.log(validation.completeness); // 0-100%
```

## Support

For issues or questions:
- Check the Firecrawl documentation: https://docs.firecrawl.dev
- Review the code in `services/firecrawl.service.js`
- Inspect the output JSON files for debugging

## License

MIT License - See project root for details
