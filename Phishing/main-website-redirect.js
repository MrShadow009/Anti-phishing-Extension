// Main Website Redirect functionality for Anti-Phishing Extension
// This script adds a button to redirect users to the main cyberthreat detection website

class MainWebsiteRedirect {
    constructor() {
        this.mainWebsiteUrl = chrome.runtime.getManifest().homepage_url || 'https://antiphishing-shield.com';
        this.init();
    }

    init() {
        this.addRedirectButton();
        this.setupEventListeners();
    }

    addRedirectButton() {
        // Add redirect button to both popup and enhanced popup
        const popupContainers = document.querySelectorAll('.popup-container');
        
        popupContainers.forEach(container => {
            if (!container.querySelector('.redirect-to-main')) {
                const redirectSection = document.createElement('div');
                redirectSection.className = 'redirect-section';
                redirectSection.innerHTML = `
                    <button class="redirect-btn" id="redirect-to-main">
                        <i class="fas fa-external-link-alt"></i>
                        Open Main Dashboard
                    </button>
                `;
                
                // Insert after actions section
                const actionsSection = container.querySelector('.actions-section');
                if (actionsSection) {
                    actionsSection.parentNode.insertBefore(redirectSection, actionsSection.nextSibling);
                } else {
                    container.appendChild(redirectSection);
                }
            }
        });
    }

    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (e.target.id === 'redirect-to-main' || e.target.closest('#redirect-to-main')) {
                this.redirectToMainWebsite();
            }
        });
    }

    redirectToMainWebsite() {
        // Open main website in new tab
        chrome.tabs.create({
            url: this.mainWebsiteUrl
        });
        
        // Close popup
        window.close();
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new MainWebsiteRedirect();
    });
} else {
    new MainWebsiteRedirect();
}
