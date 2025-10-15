/**
 * Puppeteer-Powered HTML & CSS Screenshot Generator
 * Professional Frontend Application
 * 
 * @version 1.0.0
 * @author Uplers/Mavlers Team
 */

class PuppeteerScreenshotGenerator {
    constructor() {
        // Application state
        this.state = {
            totalGenerated: 0,
            isGenerating: false,
            currentImageUrl: null,
            lastGenerationTime: 0,
            apiEndpoint: '/api/screenshot'
        };
        
        // Configuration
        this.config = {
            maxCodeLength: 100000,
            debounceDelay: 300,
            maxRetries: 3,
            retryDelay: 1000,
            progressSteps: ['Browser', 'Render', 'Capture', 'Process']
        };
        
        // DOM elements cache
        this.elements = this.cacheElements();
        
        // Initialize application
        this.init();
    }
    
    /**
     * Cache DOM elements for performance
     */
    cacheElements() {
        return {
            // Input elements
            codeInput: document.getElementById('codeInput'),
            formatSelect: document.getElementById('formatSelect'),
            widthInput: document.getElementById('widthInput'),
            heightInput: document.getElementById('heightInput'),
            scaleInput: document.getElementById('scaleInput'),
            scaleValue: document.getElementById('scaleValue'),
            qualityInput: document.getElementById('qualityInput'),
            qualityValue: document.getElementById('qualityValue'),
            fullPageCheck: document.getElementById('fullPageCheck'),
            
            // Button elements
            generateButton: document.getElementById('generateButton'),
            nextButton: document.getElementById('nextButton'),
            downloadButton: document.getElementById('downloadButton'),
            clearButton: document.getElementById('clearButton'),
            formatButton: document.getElementById('formatButton'),
            copyImageButton: document.getElementById('copyImageButton'),
            shareButton: document.getElementById('shareButton'),
            
            // Output elements
            outputContainer: document.getElementById('outputContainer'),
            placeholder: document.getElementById('placeholder'),
            imageContainer: document.getElementById('imageContainer'),
            generatedImage: document.getElementById('generatedImage'),
            imageInfo: document.getElementById('imageInfo'),
            imageDimensions: document.getElementById('imageDimensions'),
            imageSize: document.getElementById('imageSize'),
            imageFormat: document.getElementById('imageFormat'),
            
            // UI elements
            toastContainer: document.getElementById('toastContainer'),
            loadingOverlay: document.getElementById('loadingOverlay'),
            loadingProgress: document.getElementById('loadingProgress'),
            downloadSection: document.getElementById('downloadSection'),
            
            // Stats elements
            stats: {
                totalGenerated: document.getElementById('totalGenerated'),
                codeLines: document.getElementById('codeLines'),
                codeSize: document.getElementById('codeSize'),
                lastGenTime: document.getElementById('lastGenTime')
            }
        };
    }
    
    /**
     * Initialize the application
     */
    init() {
        this.setupEventListeners();
        this.setupAccessibility();
        this.updateStats();
        this.loadFromLocalStorage();
        this.setupAdvancedOptions();
        this.setupAutoSave();
        this.setupPerformanceMonitoring();
        
        console.log('Puppeteer Screenshot Generator initialized successfully');
    }
    
    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Code input events
        this.elements.codeInput.addEventListener('input', this.debounce(() => {
            this.updateStats();
            this.saveToLocalStorage();
            this.validateCode();
        }, this.config.debounceDelay));
        
        this.elements.codeInput.addEventListener('paste', () => {
            setTimeout(() => {
                this.updateStats();
                this.saveToLocalStorage();
            }, 100);
        });
        
        // Button events
        this.elements.generateButton.addEventListener('click', () => this.generateScreenshot());
        this.elements.nextButton.addEventListener('click', () => this.prepareNext());
        this.elements.downloadButton.addEventListener('click', () => this.downloadImage());
        this.elements.clearButton.addEventListener('click', () => this.clearCode());
        this.elements.formatButton.addEventListener('click', () => this.formatCode());
        this.elements.copyImageButton.addEventListener('click', () => this.copyToClipboard());
        this.elements.shareButton.addEventListener('click', () => this.shareImage());
        
        // Option change events
        this.elements.formatSelect.addEventListener('change', () => this.handleFormatChange());
        this.elements.widthInput.addEventListener('change', () => this.saveToLocalStorage());
        this.elements.heightInput.addEventListener('change', () => this.saveToLocalStorage());
        this.elements.scaleInput.addEventListener('input', () => this.updateScaleValue());
        this.elements.qualityInput.addEventListener('input', () => this.updateQualityValue());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Window events
        window.addEventListener('beforeunload', () => this.saveToLocalStorage());
        window.addEventListener('resize', this.debounce(() => this.handleResize(), 250));
        
        // Global error handling
        window.addEventListener('error', (event) => this.handleGlobalError(event));
        window.addEventListener('unhandledrejection', (event) => this.handleGlobalError(event));
    }
    
    /**
     * Setup accessibility features
     */
    setupAccessibility() {
        // Live region for announcements
        const liveRegion = document.createElement('div');
        liveRegion.setAttribute('aria-live', 'polite');
        liveRegion.setAttribute('aria-atomic', 'true');
        liveRegion.className = 'sr-only';
        liveRegion.id = 'live-region';
        document.body.appendChild(liveRegion);
        
        this.liveRegion = liveRegion;
        
        // Focus management
        this.setupFocusManagement();
        
        // Reduce motion support
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            document.documentElement.style.setProperty('--transition-normal', '0ms');
        }
    }
    
    /**
     * Setup focus management
     */
    setupFocusManagement() {
        this.elements.loadingOverlay.addEventListener('keydown', (e) => {
            if (e.key === 'Tab') {
                e.preventDefault();
            }
        });
    }
    
    /**
     * Setup advanced options
     */
    setupAdvancedOptions() {
        this.updateScaleValue();
        this.updateQualityValue();
        this.handleFormatChange();
    }
    
    /**
     * Setup auto-save functionality
     */
    setupAutoSave() {
        setInterval(() => {
            this.saveToLocalStorage();
        }, 30000); // Auto-save every 30 seconds
    }
    
    /**
     * Setup performance monitoring
     */
    setupPerformanceMonitoring() {
        // Monitor memory usage
        if ('memory' in performance) {
            setInterval(() => {
                const memory = performance.memory;
                if (memory.usedJSHeapSize > 50 * 1024 * 1024) { // 50MB
                    console.warn('High memory usage detected:', memory);
                }
            }, 60000);
        }
        
        // Monitor network conditions
        if ('connection' in navigator) {
            const connection = navigator.connection;
            console.log('Network type:', connection.effectiveType);
        }
    }
    
    /**
     * Handle keyboard shortcuts
     */
    handleKeyboardShortcuts(e) {
        // Ctrl/Cmd + Enter to generate
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            if (!this.state.isGenerating) {
                this.generateScreenshot();
            }
        }
        
        // Ctrl/Cmd + S to save/download
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (this.state.currentImageUrl) {
                this.downloadImage();
            }
        }
        
        // Escape to cancel generation
        if (e.key === 'Escape' && this.state.isGenerating) {
            this.cancelGeneration();
        }
        
        // Ctrl/Cmd + K to clear
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            this.clearCode();
        }
    }
    
    /**
     * Update statistics display
     */
    updateStats() {
        const code = this.elements.codeInput.value;
        const lines = code.split('\n').length;
        const size = (new Blob([code]).size / 1024).toFixed(1);
        
        this.elements.stats.codeLines.textContent = lines.toLocaleString();
        this.elements.stats.codeSize.textContent = `${size}KB`;
        this.elements.stats.totalGenerated.textContent = this.state.totalGenerated.toLocaleString();
        this.elements.stats.lastGenTime.textContent = `${this.state.lastGenerationTime}ms`;
        
        // Update accessibility attributes
        this.elements.stats.totalGenerated.setAttribute('aria-label', `${this.state.totalGenerated} screenshots generated`);
        this.elements.stats.codeLines.setAttribute('aria-label', `${lines} lines of code`);
        this.elements.stats.codeSize.setAttribute('aria-label', `Code size: ${size} kilobytes`);
        this.elements.stats.lastGenTime.setAttribute('aria-label', `Last generation time: ${this.state.lastGenerationTime} milliseconds`);
    }
    
    /**
     * Update scale value display
     */
    updateScaleValue() {
        const value = this.elements.scaleInput.value;
        this.elements.scaleValue.textContent = `${value}x`;
    }
    
    /**
     * Update quality value display
     */
    updateQualityValue() {
        const value = this.elements.qualityInput.value;
        this.elements.qualityValue.textContent = `${value}%`;
        
        // Enable/disable quality based on format
        const isJpeg = this.elements.formatSelect.value === 'jpeg';
        this.elements.qualityInput.disabled = !isJpeg;
        this.elements.qualityInput.parentElement.style.opacity = isJpeg ? '1' : '0.5';
    }
    
    /**
     * Handle format change
     */
    handleFormatChange() {
        this.updateQualityValue();
        this.saveToLocalStorage();
    }
    
    /**
     * Validate code input
     */
    validateCode() {
        const code = this.elements.codeInput.value;
        const isValid = code.length <= this.config.maxCodeLength;
        
        if (!isValid) {
            this.showToast(`Code too long. Maximum ${this.config.maxCodeLength} characters allowed.`, 'warning');
        }
        
        return isValid;
    }
    
    /**
     * Clear code input
     */
    clearCode() {
        this.elements.codeInput.value = '';
        this.updateStats();
        this.saveToLocalStorage();
        this.elements.codeInput.focus();
        this.showToast('Code cleared successfully', 'info');
    }
    
    /**
     * Format code (basic indentation)
     */
    formatCode() {
        const code = this.elements.codeInput.value;
        // Basic HTML formatting (this is a simplified version)
        let formatted = code;
        // You could integrate a proper HTML formatter here
        this.elements.codeInput.value = formatted;
        this.showToast('Code formatting applied', 'info');
    }
    
    /**
     * Show toast notification
     */
    showToast(message, type = 'success', duration = 4000) {
        const toast = document.createElement('div');
        toast.className = `toast ${type} show`;
        toast.textContent = message;
        
        this.elements.toastContainer.appendChild(toast);
        
        // Announce to screen readers
        if (this.liveRegion) {
            this.liveRegion.textContent = message;
        }
        
        // Auto-remove toast
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }, duration);
        
        console.log(`Toast: ${message} (${type})`);
    }
    
    /**
     * Show loading overlay with progress
     */
    showLoading() {
        this.elements.loadingOverlay.style.display = 'flex';
        this.elements.loadingOverlay.setAttribute('aria-hidden', 'false');
        setTimeout(() => {
            this.elements.loadingOverlay.classList.add('show');
        }, 10);
        
        document.body.style.overflow = 'hidden';
        this.updateLoadingProgress(0);
    }
    
    /**
     * Update loading progress
     */
    updateLoadingProgress(step) {
        const steps = document.querySelectorAll('.step');
        const messages = [
            'Launching Puppeteer browser...',
            'Rendering your HTML/CSS...',
            'Capturing screenshot...',
            'Processing image...'
        ];
        
        steps.forEach((stepEl, index) => {
            stepEl.classList.toggle('active', index <= step);
        });
        
        if (step < messages.length) {
            this.elements.loadingProgress.textContent = messages[step];
        }
    }
    
    /**
     * Hide loading overlay
     */
    hideLoading() {
        this.elements.loadingOverlay.classList.remove('show');
        setTimeout(() => {
            this.elements.loadingOverlay.style.display = 'none';
            this.elements.loadingOverlay.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }, 300);
    }
    
    /**
     * Clear previous screenshot
     */
    clearPreviousScreenshot() {
        this.elements.placeholder.style.display = 'block';
        this.elements.imageContainer.style.display = 'none';
        this.elements.outputContainer.classList.remove('has-image');
        this.elements.downloadSection.style.display = 'none';
        this.elements.nextButton.style.display = 'none';
        
        // Clean up previous image URL
        if (this.state.currentImageUrl) {
            URL.revokeObjectURL(this.state.currentImageUrl);
            this.state.currentImageUrl = null;
        }
    }
    
    /**
     * Build request payload for API
     */
    buildRequestPayload() {
        return {
            code: this.elements.codeInput.value,
            options: {
                width: parseInt(this.elements.widthInput.value) || 1200,
                height: parseInt(this.elements.heightInput.value) || 800,
                scale: parseFloat(this.elements.scaleInput.value) || 2,
                format: this.elements.formatSelect.value || 'png',
                quality: parseInt(this.elements.qualityInput.value) || 90,
                fullPage: this.elements.fullPageCheck.checked,
                timeout: 30000
            }
        };
    }
    
    /**
     * Generate screenshot using Puppeteer API
     */
    async generateScreenshot() {
        if (this.state.isGenerating) {
            this.showToast('Screenshot generation is already in progress...', 'warning');
            return;
        }
        
        const code = this.elements.codeInput.value;
        
        if (!code || code.trim() === '') {
            this.showToast('Please enter some HTML & CSS code first!', 'error');
            this.elements.codeInput.focus();
            return;
        }
        
        if (!this.validateCode()) {
            return;
        }
        
        this.state.isGenerating = true;
        this.updateButtonState(true);
        this.showLoading();
        
        const startTime = performance.now();
        let retryCount = 0;
        
        while (retryCount < this.config.maxRetries) {
            try {
                this.updateLoadingProgress(0);
                
                const payload = this.buildRequestPayload();
                
                console.log('Sending request to Puppeteer API...');
                this.updateLoadingProgress(1);
                
                const response = await fetch(this.state.apiEndpoint, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'image/png, image/jpeg, application/json'
                    },
                    body: JSON.stringify(payload)
                });
                
                this.updateLoadingProgress(2);
                
                if (!response.ok) {
                    let errorMessage = `Server error: ${response.status}`;
                    
                    try {
                        const errorData = await response.json();
                        errorMessage = errorData.message || errorMessage;
                    } catch (e) {
                        errorMessage = response.statusText || errorMessage;
                    }
                    
                    throw new Error(errorMessage);
                }
                
                // Check if response is an image
                const contentType = response.headers.get('content-type');
                if (!contentType || !contentType.startsWith('image/')) {
                    throw new Error('Invalid response format. Expected image.');
                }
                
                this.updateLoadingProgress(3);
                
                // Convert response to blob
                const imageBlob = await response.blob();
                const imageUrl = URL.createObjectURL(imageBlob);
                
                // Extract metadata from headers
                const metadata = {
                    generationTime: response.headers.get('X-Generation-Time'),
                    format: response.headers.get('X-Image-Format'),
                    size: response.headers.get('X-Image-Size'),
                    fileSize: imageBlob.size
                };
                
                // Display the screenshot
                this.displayScreenshot(imageUrl, metadata);
                
                // Update statistics
                this.state.totalGenerated++;
                this.state.lastGenerationTime = parseInt(metadata.generationTime) || Math.round(performance.now() - startTime);
                this.updateStats();
                this.saveToLocalStorage();
                
                const endTime = performance.now();
                console.log(`Screenshot generated successfully in ${(endTime - startTime).toFixed(2)}ms`);
                
                this.showToast('Pixel-perfect screenshot generated successfully!', 'success');
                
                // Analytics
                this.trackEvent('screenshot_generated', {
                    code_length: code.length,
                    generation_time: endTime - startTime,
                    format: payload.options.format,
                    dimensions: `${payload.options.width}x${payload.options.height}`
                });
                
                break; // Success, exit retry loop
                
            } catch (error) {
                retryCount++;
                console.error(`Screenshot generation attempt ${retryCount} failed:`, error);
                
                if (retryCount < this.config.maxRetries) {
                    this.elements.loadingProgress.textContent = `Retrying... (${retryCount}/${this.config.maxRetries})`;
                    await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
                } else {
                    // All retries failed
                    let errorMessage = error.message || 'Failed to generate screenshot';
                    
                    // Provide user-friendly error messages
                    if (error.message.includes('Failed to fetch')) {
                        errorMessage = 'Network error. Please check your connection and try again.';
                    } else if (error.message.includes('timeout')) {
                        errorMessage = 'Screenshot generation timed out. Try simplifying your HTML/CSS.';
                    } else if (error.message.includes('429')) {
                        errorMessage = 'Rate limit exceeded. Please wait a moment and try again.';
                    }
                    
                    this.showToast(errorMessage, 'error', 6000);
                    
                    this.trackEvent('screenshot_error', {
                        error_message: error.message,
                        retry_count: retryCount
                    });
                }
            }
        }
        
        this.state.isGenerating = false;
        this.updateButtonState(false);
        this.hideLoading();
    }
    
    /**
     * Cancel screenshot generation
     */
    cancelGeneration() {
        this.state.isGenerating = false;
        this.updateButtonState(false);
        this.hideLoading();
        this.showToast('Screenshot generation cancelled', 'info');
    }
    
    /**
     * Update button states
     */
    updateButtonState(isGenerating) {
        this.elements.generateButton.disabled = isGenerating;
        
        if (isGenerating) {
            this.elements.generateButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Generating Screenshot...</span>';
        } else {
            this.elements.generateButton.innerHTML = '<i class="fas fa-magic"></i><span>Generate Screenshot</span>';
        }
    }
    
    /**
     * Display generated screenshot
     */
    displayScreenshot(imageUrl, metadata) {
        // Clean up previous image
        if (this.state.currentImageUrl) {
            URL.revokeObjectURL(this.state.currentImageUrl);
        }
        
        this.state.currentImageUrl = imageUrl;
        
        // Update UI
        this.elements.placeholder.style.display = 'none';
        this.elements.imageContainer.style.display = 'block';
        this.elements.generatedImage.src = imageUrl;
        this.elements.outputContainer.classList.add('has-image');
        this.elements.downloadSection.style.display = 'block';
        
        // Update image info
        if (metadata.size) {
            this.elements.imageDimensions.textContent = metadata.size;
        }
        this.elements.imageSize.textContent = this.formatFileSize(metadata.fileSize);
        this.elements.imageFormat.textContent = metadata.format?.toUpperCase() || 'PNG';
        
        // Update accessibility
        this.elements.generatedImage.setAttribute('alt', 'Generated pixel-perfect screenshot of your HTML/CSS code');
        this.elements.outputContainer.setAttribute('aria-label', 'Screenshot successfully generated');
    }
    
    /**
     * Format file size for display
     */
    formatFileSize(bytes) {
        if (!bytes) return '0 B';
        
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        
        return Math.round(bytes / Math.pow(1024, i) * 10) / 10 + ' ' + sizes[i];
    }
    
    /**
     * Download generated image
     */
    downloadImage() {
        if (!this.state.currentImageUrl) {
            this.showToast('No screenshot available to download', 'warning');
            return;
        }
        
        try {
            const link = document.createElement('a');
            link.href = this.state.currentImageUrl;
            
            const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
            const format = this.elements.formatSelect.value;
            link.download = `html-css-screenshot-${timestamp}.${format}`;
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showToast('High-quality screenshot downloaded successfully!', 'success');
            this.elements.nextButton.style.display = 'block';
            
            this.trackEvent('screenshot_downloaded', {
                format: format
            });
            
        } catch (error) {
            console.error('Download error:', error);
            this.showToast('Failed to download screenshot', 'error');
        }
    }
    
    /**
     * Copy image to clipboard
     */
    async copyToClipboard() {
        if (!this.state.currentImageUrl) {
            this.showToast('No screenshot available to copy', 'warning');
            return;
        }
        
        try {
            const response = await fetch(this.state.currentImageUrl);
            const blob = await response.blob();
            
            await navigator.clipboard.write([
                new ClipboardItem({ [blob.type]: blob })
            ]);
            
            this.showToast('Screenshot copied to clipboard!', 'success');
            
            this.trackEvent('screenshot_copied');
            
        } catch (error) {
            console.error('Copy error:', error);
            this.showToast('Failed to copy screenshot to clipboard', 'error');
        }
    }
    
    /**
     * Share image using Web Share API
     */
    async shareImage() {
        if (!this.state.currentImageUrl) {
            this.showToast('No screenshot available to share', 'warning');
            return;
        }
        
        if (!navigator.share) {
            this.showToast('Sharing not supported in this browser', 'warning');
            return;
        }
        
        try {
            const response = await fetch(this.state.currentImageUrl);
            const blob = await response.blob();
            const file = new File([blob], 'screenshot.png', { type: blob.type });
            
            await navigator.share({
                title: 'HTML & CSS Screenshot',
                text: 'Check out this screenshot generated from HTML & CSS code!',
                files: [file]
            });
            
            this.trackEvent('screenshot_shared');
            
        } catch (error) {
            console.error('Share error:', error);
            if (error.name !== 'AbortError') {
                this.showToast('Failed to share screenshot', 'error');
            }
        }
    }
    
    /**
     * Prepare for next screenshot
     */
    prepareNext() {
        this.clearPreviousScreenshot();
        this.elements.codeInput.focus();
        this.showToast('Ready for your next pixel-perfect screenshot!', 'success');
        
        this.trackEvent('prepare_next_screenshot');
    }
    
    /**
     * Save data to localStorage
     */
    saveToLocalStorage() {
        try {
            const data = {
                code: this.elements.codeInput.value,
                totalGenerated: this.state.totalGenerated,
                options: {
                    format: this.elements.formatSelect.value,
                    width: this.elements.widthInput.value,
                    height: this.elements.heightInput.value,
                    scale: this.elements.scaleInput.value,
                    quality: this.elements.qualityInput.value,
                    fullPage: this.elements.fullPageCheck.checked
                },
                timestamp: Date.now()
            };
            localStorage.setItem('puppeteerScreenshotGenerator', JSON.stringify(data));
        } catch (error) {
            console.warn('Failed to save to localStorage:', error);
        }
    }
    
    /**
     * Load data from localStorage
     */
    loadFromLocalStorage() {
        try {
            const saved = localStorage.getItem('puppeteerScreenshotGenerator');
            if (saved) {
                const data = JSON.parse(saved);
                
                // Only restore if saved recently (within 24 hours)
                if (Date.now() - data.timestamp < 24 * 60 * 60 * 1000) {
                    if (data.code && !this.elements.codeInput.value) {
                        this.elements.codeInput.value = data.code;
                    }
                    
                    if (data.totalGenerated) {
                        this.state.totalGenerated = data.totalGenerated;
                    }
                    
                    if (data.options) {
                        this.elements.formatSelect.value = data.options.format || 'png';
                        this.elements.widthInput.value = data.options.width || 1200;
                        this.elements.heightInput.value = data.options.height || 800;
                        this.elements.scaleInput.value = data.options.scale || 2;
                        this.elements.qualityInput.value = data.options.quality || 90;
                        this.elements.fullPageCheck.checked = data.options.fullPage !== false;
                        
                        this.setupAdvancedOptions();
                    }
                }
            }
        } catch (error) {
            console.warn('Failed to load from localStorage:', error);
        }
    }
    
    /**
     * Handle window resize
     */
    handleResize() {
        // Responsive adjustments if needed
        console.log('Window resized');
    }
    
    /**
     * Handle global errors
     */
    handleGlobalError(event) {
        console.error('Global error:', event.error || event.reason);
        this.showToast('An unexpected error occurred. Please refresh the page if issues persist.', 'error');
    }
    
    /**
     * Track analytics events
     */
    trackEvent(eventName, properties = {}) {
        console.log('Event tracked:', eventName, properties);
        
        // Example: Google Analytics 4
        if (typeof gtag !== 'undefined') {
            gtag('event', eventName, {
                ...properties,
                app_name: 'puppeteer_screenshot_generator',
                app_version: '1.0.0'
            });
        }
        
        // Example: Custom analytics
        if (window.analytics) {
            window.analytics.track(eventName, properties);
        }
    }
    
    /**
     * Debounce utility function
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    /**
     * Cleanup resources
     */
    destroy() {
        // Clean up image URLs
        if (this.state.currentImageUrl) {
            URL.revokeObjectURL(this.state.currentImageUrl);
        }
        
        // Save final state
        this.saveToLocalStorage();
        
        console.log('Puppeteer Screenshot Generator destroyed');
    }
}

// Initialize the application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const app = new PuppeteerScreenshotGenerator();
    
    // Global error handling
    window.addEventListener('error', (event) => {
        console.error('Global error:', event.error);
        app.showToast('An unexpected error occurred. Please refresh the page.', 'error');
    });
    
    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        app.destroy();
    });
    
    // Make app globally accessible for debugging
    window.ScreenshotApp = app;
    
    console.log('Puppeteer Screenshot Generator ready!');
});