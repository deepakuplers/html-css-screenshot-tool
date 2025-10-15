// api/screenshot.js - Professional Puppeteer Screenshot API
import chromium from 'chrome-aws-lambda';
import puppeteer from 'puppeteer-core';

// Configuration constants
const CONFIG = {
    MAX_CODE_LENGTH: 100000, // 100KB max
    MAX_EXECUTION_TIME: 30000, // 30 seconds
    DEFAULT_VIEWPORT: {
        width: 1200,
        height: 800,
        deviceScaleFactor: 2
    },
    ALLOWED_ORIGINS: [
        'http://localhost:3000',
        'http://localhost:5173',
        'https://your-domain.vercel.app'
    ]
};

// Rate limiting (simple in-memory store)
const rateLimitStore = new Map();

// Clean up rate limit store periodically
setInterval(() => {
    const now = Date.now();
    for (const [key, data] of rateLimitStore.entries()) {
        if (now - data.timestamp > 60000) { // 1 minute
            rateLimitStore.delete(key);
        }
    }
}, 30000);

/**
 * Main API handler
 */
export default async function handler(req, res) {
    const startTime = Date.now();
    let browser = null;
    
    try {
        // CORS handling
        const origin = req.headers.origin;
        if (CONFIG.ALLOWED_ORIGINS.includes(origin)) {
            res.setHeader('Access-Control-Allow-Origin', origin);
        }
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Max-Age', '3600');
        
        // Handle preflight requests
        if (req.method === 'OPTIONS') {
            return res.status(200).end();
        }
        
        // Only allow POST requests
        if (req.method !== 'POST') {
            return sendError(res, 405, 'Method not allowed. Use POST.');
        }
        
        // Rate limiting
        const clientIP = getClientIP(req);
        if (isRateLimited(clientIP)) {
            return sendError(res, 429, 'Too many requests. Please wait before trying again.');
        }
        
        // Validate and extract request data
        const { code, options = {} } = req.body || {};
        
        // Input validation
        const validationError = validateInput(code, options);
        if (validationError) {
            return sendError(res, 400, validationError);
        }
        
        // Security checks
        const securityError = performSecurityChecks(code);
        if (securityError) {
            return sendError(res, 400, securityError);
        }
        
        // Configure screenshot options
        const screenshotConfig = buildScreenshotConfig(options);
        
        console.log(`[${new Date().toISOString()}] Starting screenshot generation for ${code.length} chars`);
        
        // Launch browser
        browser = await launchBrowser(screenshotConfig);
        
        // Generate screenshot
        const screenshotBuffer = await generateScreenshot(browser, code, screenshotConfig);
        
        // Update rate limiting
        updateRateLimit(clientIP);
        
        // Send response
        const executionTime = Date.now() - startTime;
        console.log(`[${new Date().toISOString()}] Screenshot generated successfully in ${executionTime}ms`);
        
        return sendSuccess(res, screenshotBuffer, screenshotConfig, executionTime);
        
    } catch (error) {
        const executionTime = Date.now() - startTime;
        console.error(`[${new Date().toISOString()}] Screenshot generation failed after ${executionTime}ms:`, error);
        
        return sendError(res, 500, getErrorMessage(error), error);
        
    } finally {
        // Always cleanup browser
        if (browser) {
            try {
                await browser.close();
                console.log('Browser closed successfully');
            } catch (closeError) {
                console.error('Error closing browser:', closeError);
            }
        }
    }
}

/**
 * Launch optimized Puppeteer browser
 */
async function launchBrowser(config) {
    const launchOptions = {
        args: [
            ...chromium.args,
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-extensions',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding',
            '--disable-features=TranslateUI',
            '--disable-web-security', // For CORS in screenshots
            '--disable-features=VizDisplayCompositor'
        ],
        defaultViewport: {
            width: config.viewport.width,
            height: config.viewport.height,
            deviceScaleFactor: config.viewport.deviceScaleFactor
        },
        executablePath: await chromium.executablePath,
        headless: chromium.headless,
        ignoreHTTPSErrors: true,
        timeout: 10000
    };
    
    return await puppeteer.launch(launchOptions);
}

/**
 * Generate screenshot from HTML code
 */
async function generateScreenshot(browser, code, config) {
    const page = await browser.newPage();
    
    try {
        // Configure page
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9'
        });
        
        await page.setUserAgent(
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        );
        
        // Set viewport
        await page.setViewport(config.viewport);
        
        // Set content with timeout
        await page.setContent(code, {
            waitUntil: ['networkidle0', 'domcontentloaded'],
            timeout: config.timeout
        });
        
        // Wait for any dynamic content
        await waitForPageReady(page);
        
        // Take screenshot
        const screenshotOptions = {
            type: config.format,
            quality: config.format === 'jpeg' ? config.quality : undefined,
            fullPage: config.fullPage,
            omitBackground: config.format === 'png',
            encoding: 'binary'
        };
        
        return await page.screenshot(screenshotOptions);
        
    } finally {
        await page.close();
    }
}

/**
 * Wait for page to be fully ready
 */
async function waitForPageReady(page) {
    try {
        // Wait for images to load
        await page.evaluate(async () => {
            const images = Array.from(document.images);
            await Promise.all(
                images.map(img => {
                    if (img.complete) return Promise.resolve();
                    return new Promise(resolve => {
                        img.onload = img.onerror = resolve;
                        setTimeout(resolve, 3000); // Max 3s per image
                    });
                })
            );
        });
        
        // Wait for fonts
        await page.evaluate(async () => {
            if (document.fonts) {
                await document.fonts.ready;
            }
        });
        
        // Wait for any animations to settle
        await page.waitForTimeout(1000);
        
    } catch (error) {
        console.warn('Page ready wait warning:', error.message);
        // Continue anyway
    }
}

/**
 * Validate input parameters
 */
function validateInput(code, options) {
    if (!code) {
        return 'HTML/CSS code is required';
    }
    
    if (typeof code !== 'string') {
        return 'Code must be a string';
    }
    
    if (code.trim() === '') {
        return 'Code cannot be empty';
    }
    
    if (code.length > CONFIG.MAX_CODE_LENGTH) {
        return `Code too large. Maximum ${CONFIG.MAX_CODE_LENGTH} characters allowed`;
    }
    
    // Validate options
    if (options.width && (options.width < 100 || options.width > 4000)) {
        return 'Width must be between 100 and 4000 pixels';
    }
    
    if (options.height && (options.height < 100 || options.height > 4000)) {
        return 'Height must be between 100 and 4000 pixels';
    }
    
    if (options.scale && (options.scale < 0.5 || options.scale > 3)) {
        return 'Scale must be between 0.5 and 3';
    }
    
    if (options.quality && (options.quality < 1 || options.quality > 100)) {
        return 'Quality must be between 1 and 100';
    }
    
    return null;
}

/**
 * Perform security checks on the code
 */
function performSecurityChecks(code) {
    const lowerCode = code.toLowerCase();
    
    // Check for potentially malicious patterns
    const dangerousPatterns = [
        /while\s*\(\s*true\s*\)/gi,
        /for\s*\(\s*;\s*;\s*\)/gi,
        /setinterval\s*\(\s*[^,]+\s*,\s*0\s*\)/gi,
        /settimeout\s*\(\s*[^,]+\s*,\s*0\s*\)/gi,
        /location\s*=\s*["']javascript:/gi,
        /eval\s*\(/gi,
        /function\s*\(\s*\)\s*\{\s*while/gi
    ];
    
    for (const pattern of dangerousPatterns) {
        if (pattern.test(code)) {
            return 'Potentially malicious code pattern detected';
        }
    }
    
    // Check for excessive script tags
    const scriptMatches = code.match(/<script/gi);
    if (scriptMatches && scriptMatches.length > 10) {
        return 'Too many script tags detected';
    }
    
    // Check for external resource loading abuse
    const externalMatches = code.match(/src\s*=\s*["']https?:\/\//gi);
    if (externalMatches && externalMatches.length > 20) {
        return 'Too many external resources detected';
    }
    
    return null;
}

/**
 * Build screenshot configuration
 */
function buildScreenshotConfig(options) {
    return {
        viewport: {
            width: Math.min(options.width || CONFIG.DEFAULT_VIEWPORT.width, 4000),
            height: Math.min(options.height || CONFIG.DEFAULT_VIEWPORT.height, 4000),
            deviceScaleFactor: Math.min(options.scale || CONFIG.DEFAULT_VIEWPORT.deviceScaleFactor, 3)
        },
        format: ['png', 'jpeg'].includes(options.format) ? options.format : 'png',
        quality: Math.min(Math.max(options.quality || 90, 1), 100),
        fullPage: options.fullPage !== false,
        timeout: Math.min(options.timeout || 20000, CONFIG.MAX_EXECUTION_TIME)
    };
}

/**
 * Rate limiting functions
 */
function getClientIP(req) {
    return req.headers['x-forwarded-for']?.split(',')[0] || 
           req.headers['x-real-ip'] || 
           req.connection?.remoteAddress || 
           'unknown';
}

function isRateLimited(clientIP) {
    const now = Date.now();
    const clientData = rateLimitStore.get(clientIP);
    
    if (!clientData) {
        return false;
    }
    
    // Allow 10 requests per minute
    if (now - clientData.timestamp < 60000 && clientData.count >= 10) {
        return true;
    }
    
    return false;
}

function updateRateLimit(clientIP) {
    const now = Date.now();
    const clientData = rateLimitStore.get(clientIP);
    
    if (!clientData || now - clientData.timestamp > 60000) {
        rateLimitStore.set(clientIP, { count: 1, timestamp: now });
    } else {
        clientData.count++;
    }
}

/**
 * Response helpers
 */
function sendSuccess(res, screenshotBuffer, config, executionTime) {
    const contentType = config.format === 'jpeg' ? 'image/jpeg' : 'image/png';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', screenshotBuffer.length);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('X-Generation-Time', `${executionTime}ms`);
    res.setHeader('X-Image-Format', config.format);
    res.setHeader('X-Image-Size', `${config.viewport.width}x${config.viewport.height}`);
    
    return res.status(200).send(screenshotBuffer);
}

function sendError(res, statusCode, message, error = null) {
    const errorResponse = {
        success: false,
        message: message,
        timestamp: new Date().toISOString(),
        ...(process.env.NODE_ENV === 'development' && error && {
            error: error.message,
            stack: error.stack
        })
    };
    
    res.setHeader('Content-Type', 'application/json');
    return res.status(statusCode).json(errorResponse);
}

function getErrorMessage(error) {
    if (error.name === 'TimeoutError') {
        return 'Screenshot generation timed out. Please simplify your HTML/CSS or reduce content complexity.';
    }
    
    if (error.message.includes('Navigation')) {
        return 'Invalid HTML content. Please check your code syntax.';
    }
    
    if (error.message.includes('Protocol error')) {
        return 'Browser communication error. Please try again.';
    }
    
    if (error.message.includes('Memory')) {
        return 'Content too complex. Please reduce HTML size or complexity.';
    }
    
    return 'Screenshot generation failed. Please check your HTML/CSS code and try again.';
}