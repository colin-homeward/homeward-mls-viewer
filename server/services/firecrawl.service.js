const axios = require('axios');

/**
 * Firecrawl Service - Wrapper for Firecrawl API
 * Provides methods to scrape and search for property data
 */
class FirecrawlService {
  constructor() {
    this.apiKey = process.env.FIRECRAWL_API_KEY;
    this.apiUrl = process.env.FIRECRAWL_API_URL || 'https://api.firecrawl.dev/v1';

    if (!this.apiKey) {
      console.warn('FIRECRAWL_API_KEY not set. Firecrawl service will not work.');
    }

    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000 // 60 second timeout
    });
  }

  /**
   * Search for property information using Firecrawl search
   * @param {string} address - Full address to search for
   * @param {object} options - Search options
   * @returns {Promise<object>} - Search results
   */
  async searchProperty(address, options = {}) {
    try {
      const searchQuery = this.buildPropertySearchQuery(address, options);

      console.log(`Searching for: ${searchQuery}`);

      const response = await this.client.post('/search', {
        query: searchQuery,
        pageOptions: {
          onlyMainContent: true,
          includeHtml: false
        },
        searchOptions: {
          limit: options.limit || 5,
          tbs: options.tbs,
          filter: options.filter
        },
        ...options
      });

      return {
        success: true,
        data: response.data,
        query: searchQuery
      };
    } catch (error) {
      console.error(`Error searching for property at ${address}:`, error.message);
      return {
        success: false,
        error: error.message,
        query: address
      };
    }
  }

  /**
   * Build search query for property data
   * @param {string} address - Property address
   * @param {object} options - Additional search options
   * @returns {string} - Formatted search query
   */
  buildPropertySearchQuery(address, options = {}) {
    const dataPoints = options.dataPoints || [
      'price',
      'beds',
      'baths',
      'square feet',
      'lot size',
      'year built',
      'property type',
      'MLS number',
      'status'
    ];

    // Build a comprehensive search query
    const queries = [
      `"${address}"`,
      'real estate',
      'property listing',
      ...dataPoints.map(dp => dp)
    ];

    return queries.join(' ');
  }

  /**
   * Scrape a specific URL for property data
   * @param {string} url - URL to scrape
   * @param {object} options - Scraping options
   * @returns {Promise<object>} - Scraped data
   */
  async scrapeUrl(url, options = {}) {
    try {
      console.log(`Scraping URL: ${url}`);

      const response = await this.client.post('/scrape', {
        url: url,
        formats: ['markdown', 'html'],
        onlyMainContent: true,
        includeTags: options.includeTags || ['article', 'main', 'section', 'div'],
        excludeTags: options.excludeTags || ['nav', 'footer', 'header', 'aside'],
        ...options
      });

      return {
        success: true,
        data: response.data,
        url: url
      };
    } catch (error) {
      console.error(`Error scraping URL ${url}:`, error.message);
      return {
        success: false,
        error: error.message,
        url: url
      };
    }
  }

  /**
   * Extract property data from search results
   * @param {object} searchResults - Results from searchProperty
   * @param {object} address - Original address object
   * @returns {object} - Extracted property data
   */
  extractPropertyData(searchResults, address) {
    if (!searchResults.success || !searchResults.data) {
      return null;
    }

    try {
      const results = searchResults.data.data || [];

      if (results.length === 0) {
        console.log(`No results found for ${address.street}, ${address.city}, ${address.state}`);
        return null;
      }

      // Take the first/most relevant result
      const topResult = results[0];

      return {
        sourceUrl: topResult.url,
        title: topResult.title,
        description: topResult.description || topResult.content,
        markdown: topResult.markdown,
        metadata: topResult.metadata,
        rawData: topResult
      };
    } catch (error) {
      console.error('Error extracting property data:', error.message);
      return null;
    }
  }

  /**
   * Scrape multiple addresses in batch
   * @param {Array} addresses - Array of address objects
   * @param {object} options - Batch options
   * @returns {Promise<Array>} - Array of scraping results
   */
  async batchScrapeAddresses(addresses, options = {}) {
    const results = [];
    const delay = options.delay || 1000; // 1 second delay between requests
    const batchSize = options.batchSize || 5;

    console.log(`Starting batch scrape of ${addresses.length} addresses (batch size: ${batchSize})`);

    for (let i = 0; i < addresses.length; i += batchSize) {
      const batch = addresses.slice(i, i + batchSize);
      console.log(`Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(addresses.length / batchSize)}`);

      const batchPromises = batch.map(async (address, index) => {
        // Add delay to respect rate limits
        await this.sleep(delay * index);

        const fullAddress = `${address.street}, ${address.city}, ${address.state} ${address.zipCode}`;
        const searchResult = await this.searchProperty(fullAddress, options);
        const extractedData = this.extractPropertyData(searchResult, address);

        return {
          address,
          searchResult,
          extractedData,
          success: searchResult.success && extractedData !== null
        };
      });

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      // Add delay between batches
      if (i + batchSize < addresses.length) {
        console.log(`Waiting ${delay}ms before next batch...`);
        await this.sleep(delay);
      }
    }

    const successful = results.filter(r => r.success).length;
    console.log(`\nBatch scrape complete: ${successful}/${addresses.length} successful`);

    return results;
  }

  /**
   * Sleep utility for rate limiting
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise}
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Check if Firecrawl service is configured and available
   * @returns {boolean}
   */
  isAvailable() {
    return !!this.apiKey;
  }

  /**
   * Test the Firecrawl connection
   * @returns {Promise<boolean>}
   */
  async testConnection() {
    if (!this.isAvailable()) {
      console.error('Firecrawl API key not configured');
      return false;
    }

    try {
      // Test with a simple search
      const response = await this.client.post('/search', {
        query: 'test',
        searchOptions: { limit: 1 }
      });

      console.log('Firecrawl connection test successful');
      return true;
    } catch (error) {
      console.error('Firecrawl connection test failed:', error.message);
      return false;
    }
  }
}

module.exports = new FirecrawlService();
