// Content script for Anti-Phishing Scanner
class ContentScript {
    constructor() {
        this.setupListeners();
    }

    setupListeners() {
        // Listen for messages from background script
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === 'blockPage') {
                this.blockPage(request.result);
            }
        });

        // Also check for phishing indicators on page load
        this.checkPageOnLoad();
    }

    checkPageOnLoad() {
        // Check for common phishing indicators in the current page
        setTimeout(() => {
            const indicators = this.detectPhishingIndicators();
            if (indicators.length > 0) {
                this.reportSuspiciousPage(indicators);
            }
        }, 2000); // Wait for page to load
    }

    detectPhishingIndicators() {
        const indicators = [];
        
        // Check for suspicious form elements
        const loginForms = document.querySelectorAll('form input[type="password"], form input[name*="password"], form input[name*="login"]');
        if (loginForms.length > 0) {
            indicators.push('Suspicious login form detected');
        }

        // Check for iframes from external domains
        const iframes = document.querySelectorAll('iframe');
        iframes.forEach(iframe => {
            try {
                const src = iframe.src;
                if (src && !src.startsWith(window.location.origin)) {
                    indicators.push(`External iframe: ${src}`);
                }
            } catch (e) {
                // Cross-origin iframe, can't access src
            }
        });

        // Check for suspicious scripts
        const scripts = document.querySelectorAll('script[src]');
        scripts.forEach(script => {
            const src = script.src;
            if (src.includes('phishing') || src.includes('malware') || src.includes('hack')) {
                indicators.push(`Suspicious script: ${src}`);
            }
        });

        return indicators;
    }

    reportSuspiciousPage(indicators) {
        chrome.runtime.sendMessage({
            action: 'suspiciousPage',
            url: window.location.href,
            indicators: indicators
        });
    }

    blockPage(result) {
        // Replace the entire page with a warning
        document.documentElement.innerHTML = this.createWarningPage(result);
        
        // Prevent any further navigation
        window.addEventListener('beforeunload', (e) => {
            e.preventDefault();
            e.returnValue = '';
        });

        // Disable all interactive elements
        this.disableInteractions();
    }

    createWarningPage(result) {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Security Warning - Phishing/Malware Detected</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin: 0;
                    padding: 20px;
                    color: white;
                }
                
                .warning-container {
                    background: rgba(255, 255, 255, 0.95);
                    padding: 40px;
                    border-radius: 15px;
                    text-align: center;
                    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
                    max-width: 500px;
                    width: 100%;
                }
                
                .warning-icon {
                    font-size: 4rem;
                    margin-bottom: 20px;
                }
                
                .warning-title {
                    color: #c23616;
                    font-size: 2rem;
                    font-weight: 700;
                    margin-bottom: 15px;
                }
                
                .warning-message {
                    color: #2f3640;
                    font-size: 1.1rem;
                    line-height: 1.6;
                    margin-bottom: 25px;
                }
                
                .details {
                    background: #f8f9fa;
                    padding: 20px;
                    border-radius: 8px;
                    margin: 20px 0;
                    text-align: left;
                }
                
                .detail-item {
                    margin-bottom: 10px;
                    color: #2f3640;
                }
                
                .detail-item strong {
                    color: #c23616;
                }
                
                .actions {
                    margin-top: 25px;
                }
                
                .back-button {
                    background: #c23616;
                    color: white;
                    border: none;
                    padding: 12px 30px;
                    border-radius: 8px;
                    font-size: 1.1rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background 0.3s ease;
                }
                
                .back-button:hover {
                    background: #e84118;
                }
                
                .risk-meter {
                    margin: 20px 0;
                }
                
                .progress-container {
                    height: 20px;
                    background: #e9ecef;
                    border-radius: 10px;
                    overflow: hidden;
                    margin: 10px 0;
                }
                
                .progress-bar {
                    height: 100%;
                    background: linear-gradient(90deg, #ff4757, #ff6b6b);
                    border-radius: 10px;
                }
            </style>
        </head>
        <body>
            <div class="warning-container">
                <div class="warning-icon">🚨</div>
                <h1 class="warning-title">SECURITY WARNING</h1>
                
                <p class="warning-message">
                    Our security system has detected that this website may be attempting to 
                    steal your personal information or install malicious software.
                </p>
                
                <div class="details">
                    <div class="detail-item">
                        <strong>Threat Type:</strong> ${result.attack_type}
                    </div>
                    <div class="detail-item">
                        <strong>Risk Level:</strong> ${result.status}
                    </div>
                    <div class="risk-meter">
                        <strong>Risk Score:</strong> ${result.risk_score}/100
                        <div class="progress-container">
                            <div class="progress-bar" style="width: ${result.risk_score}%"></div>
                        </div>
                    </div>
                    <div class="detail-item">
                        <strong>URL:</strong> ${window.location.href}
                    </div>
                    <div class="detail-item">
                        <strong>Detected:</strong> ${new Date(result.timestamp).toLocaleString()}
                    </div>
                </div>
                
                <p class="warning-message">
                    <strong>Recommended Action:</strong> Do not enter any personal information 
                    or download anything from this site. Close this tab immediately.
                </p>
                
                <div class="actions">
                    <button class="back-button" onclick="window.history.back()">
                        ⬅️ Go Back to Safety
                    </button>
                </div>
                
                <p style="margin-top: 20px; color: #7f8c8d; font-size: 0.9rem;">
                    Protected by Anti-Phishing Scanner v1.0.0
                </p>
            </div>
        </body>
        </html>
        `;
    }

    disableInteractions() {
        // Disable right-click context menu
        document.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Disable text selection
        document.addEventListener('selectstart', (e) => e.preventDefault());
        
        // Disable drag and drop
        document.addEventListener('dragstart', (e) => e.preventDefault());
        
        // Disable keyboard shortcuts that might bypass the warning
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
            }
        });
    }
}

// Initialize the content script
new ContentScript();
