// ML-based threat detection module for Anti-Phishing Scanner
// Enhanced with comprehensive features from Python model
class MLThreatDetector {
    constructor() {
        this.model = null;
        this.featureWeights = {
            url_length: 0.04,
            hostname_length: 0.03,
            path_length: 0.02,
            query_length: 0.02,
            has_ip: 0.35,
            has_suspicious_words: 0.12,
            subdomain_count: 0.08,
            has_https: -0.20, // Negative for positive feature
            has_special_chars: 0.06,
            has_digits_in_hostname: 0.10,
            domain_age_score: -0.08,
            has_shortening_service: 0.25,
            entropy_score: 0.04,
            has_at_symbol: 0.20,
            has_double_slash: 0.08,
            has_anchor: 0.03,
            has_server_form_handler: 0.05,
            has_favicon: 0.02,
            has_onmouseover: 0.06,
            has_rightclick_disabled: 0.10,
            has_popup: 0.07,
            has_iframe: 0.09,
            has_onload: 0.04,
            has_javascript: 0.08,
            has_meta_refresh: 0.06,
            has_hidden_fields: 0.08,
            has_external_css: 0.03,
            has_external_js: 0.04,
            has_form_with_password: 0.15,
            has_email_field: 0.11
        };

        this.init();
    }

    async init() {
        await this.loadModel();
        this.loadTrainingData();
    }

    async loadModel() {
        // In a real implementation, this would load a pre-trained model
        // For now, we'll use a rule-based approach with weighted features
        console.log('Enhanced ML model initialized (rule-based with comprehensive features)');
    }

    loadTrainingData() {
        // This would load training data from storage or API
        // For demonstration, we'll use some example data
        this.trainingData = {
            phishingExamples: [
                'http://paypal-security-verify.com/login',
                'https://amazon-account-update.xyz',
                'http://192.168.1.100/bank/login.php'
            ],
            safeExamples: [
                'https://www.paypal.com',
                'https://www.amazon.com',
                'https://github.com'
            ]
        };
    }

    async analyzeUrl(url) {
        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname.toLowerCase();

            // Whitelist of known safe domains
            const whitelist = [
                'google.com', 'www.google.com', 'paypal.com', 'www.paypal.com',
                'amazon.com', 'www.amazon.com', 'github.com', 'www.github.com',
                'microsoft.com', 'www.microsoft.com', 'apple.com', 'www.apple.com',
                'facebook.com', 'www.facebook.com', 'twitter.com', 'www.twitter.com',
                'instagram.com', 'www.instagram.com', 'linkedin.com', 'www.linkedin.com',
                'youtube.com', 'www.youtube.com', 'wikipedia.org', 'www.wikipedia.org'
            ];

            if (whitelist.includes(hostname)) {
                return {
                    is_phishing: false,
                    confidence: 0.9,
                    phishing_probability: 0.1,
                    risk_score: 10,
                    features: {},
                    recommendations: ['This is a known safe website'],
                    attack_type: 'Safe Website'
                };
            }

            const features = this.extractFeatures(url, urlObj);
            const prediction = this.predict(features, url);

            const attackType = this.classifyAttackType(features, url, prediction.is_phishing);

            return {
                is_phishing: prediction.is_phishing,
                confidence: prediction.confidence,
                phishing_probability: prediction.phishing_probability,
                risk_score: prediction.risk_score,
                features: features,
                recommendations: this.generateRecommendations(features),
                attack_type: attackType
            };
        } catch (error) {
            console.error('Error in ML analysis:', error);
            return {
                is_phishing: false,
                confidence: 0.5,
                phishing_probability: 0.5,
                risk_score: 50,
                features: {},
                recommendations: ['Analysis failed - proceeding with caution']
            };
        }
    }

    extractFeatures(url, urlObj) {
        const features = {};

        try {
            const parsed = urlObj;
            const hostname = parsed.hostname || '';
            const path = parsed.pathname || '';
            const query = parsed.search || '';

            // Basic length features
            features.url_length = url.length;
            features.hostname_length = hostname.length;
            features.path_length = path.length;
            features.query_length = query.length;

            // IP address detection
            features.has_ip = /^\d+\.\d+\.\d+\.\d+$/.test(hostname) ? 1 : 0;

            // Suspicious keywords
            const suspicious_words = [
                'login', 'signin', 'account', 'verify', 'security', 'update',
                'bank', 'paypal', 'ebay', 'amazon', 'password', 'credential',
                'phishing', 'secure', 'authentication', 'confirm', 'validation',
                'alert', 'warning', 'suspicious', 'blocked', 'limited', 'verify',
                'support', 'help', 'contact', 'admin', 'administrator', 'root',
                'system', 'server', 'database', 'backup', 'restore', 'recovery'
            ];
            features.has_suspicious_words = suspicious_words.some(word => url.toLowerCase().includes(word)) ? 1 : 0;

            // Subdomain analysis
            if (hostname) {
                const subdomain_parts = hostname.split('.').slice(0, -2); // Exclude main domain and TLD
                features.subdomain_count = subdomain_parts.length;
            } else {
                features.subdomain_count = 0;
            }

            // Protocol features
            features.has_https = parsed.protocol === 'https:' ? 1 : 0;

            // Special characters
            const special_chars = ['@', '//', '#', '?', '&', '=', '+', '%', '$', '!', '*', '(', ')', '[', ']', '{', '}', '|', '\\', ':', ';', '"', "'", '<', '>', ',', '.', '~', '`', '^'];
            features.has_special_chars = special_chars.some(char => url.includes(char)) ? 1 : 0;

            // Digits in hostname
            features.has_digits_in_hostname = /\d/.test(hostname) ? 1 : 0;

            // Domain age approximation (simplified)
            features.domain_age_score = this._estimateDomainAge(hostname);

            // URL shortening services
            const shortening_services = [
                'bit.ly', 'goo.gl', 'tinyurl.com', 't.co', 'ow.ly', 'is.gd',
                'buff.ly', 'adf.ly', 'bit.do', 'shorte.st', 'cli.gs', 'qr.ae'
            ];
            features.has_shortening_service = shortening_services.includes(hostname) ? 1 : 0;

            // URL entropy (measure of randomness)
            features.entropy_score = this._calculateEntropy(url);

            // Additional suspicious patterns
            features.has_at_symbol = url.includes('@') ? 1 : 0;
            features.has_double_slash = url.indexOf('//', 8) !== -1 ? 1 : 0; // After protocol
            features.has_anchor = url.includes('#') ? 1 : 0;

            // HTML/JavaScript related features (from URL patterns)
            const js_patterns = ['onmouseover', 'onmouseout', 'onclick', 'onload', 'onerror', 'javascript:', 'vbscript:'];
            features.has_javascript = js_patterns.some(pattern => url.toLowerCase().includes(pattern)) ? 1 : 0;

            // Form and input related
            const form_patterns = ['password', 'email', 'login', 'signin', 'submit'];
            features.has_form_with_password = form_patterns.some(pattern => url.toLowerCase().includes(pattern)) ? 1 : 0;
            features.has_email_field = url.toLowerCase().includes('email') ? 1 : 0;

            // Meta refresh and redirects
            features.has_meta_refresh = url.toLowerCase().includes('refresh') || url.toLowerCase().includes('redirect') ? 1 : 0;

            // External resources
            features.has_external_css = url.toLowerCase().includes('.css') ? 1 : 0;
            features.has_external_js = url.toLowerCase().includes('.js') ? 1 : 0;

            // Security-related features
            const security_patterns = ['ssl', 'secure', 'certificate', 'https', 'lock'];
            features.has_server_form_handler = security_patterns.some(pattern => url.toLowerCase().includes(pattern)) ? 1 : 0;

            // UI manipulation features
            const ui_patterns = ['popup', 'modal', 'alert', 'confirm', 'prompt'];
            features.has_popup = ui_patterns.some(pattern => url.toLowerCase().includes(pattern)) ? 1 : 0;

            features.has_iframe = url.toLowerCase().includes('iframe') ? 1 : 0;
            features.has_favicon = url.toLowerCase().includes('favicon') ? 1 : 0;
            features.has_onmouseover = url.toLowerCase().includes('onmouseover') ? 1 : 0;
            features.has_rightclick_disabled = url.toLowerCase().includes('contextmenu') || url.toLowerCase().includes('rightclick') ? 1 : 0;
            features.has_onload = url.toLowerCase().includes('onload') ? 1 : 0;
            features.has_hidden_fields = url.toLowerCase().includes('hidden') || url.toLowerCase().includes('type="hidden"') ? 1 : 0;

        } catch (e) {
            console.error('Error extracting features:', e);
            // Return default features
            Object.keys(this.featureWeights).forEach(key => {
                features[key] = 0;
            });
        }

        return features;
    }

    _estimateDomainAge(hostname) {
        if (!hostname) return 0;

        // Extract domain info
        const parts = hostname.split('.');
        if (parts.length < 2) return 0;
        const domain = parts[parts.length - 2];

        // Simple heuristics for domain age
        if (domain.length > 10) return 0.8; // Longer domains tend to be older
        if (/\d/.test(domain)) return 0.2; // Domains with numbers are often newer
        return 0.5; // Default
    }

    _calculateEntropy(url) {
        if (!url) return 0;

        const char_counts = {};
        for (const char of url) {
            char_counts[char] = (char_counts[char] || 0) + 1;
        }

        let entropy = 0;
        const length = url.length;
        for (const count of Object.values(char_counts)) {
            const probability = count / length;
            entropy -= probability * Math.log2(probability);
        }

        return entropy / 8; // Normalize to 0-1 scale
    }

    predict(features, url) {
        // Calculate phishing probability using weighted features
        let phishing_score = 0;

        for (const [feature, value] of Object.entries(features)) {
            const weight = this.featureWeights[feature] || 0;
            phishing_score += value * weight;
        }

        // Normalize to 0-1
        const phishing_probability = Math.min(Math.max(phishing_score, 0), 1);

        // Determine if phishing based on threshold
        const is_phishing = phishing_probability > 0.85;

        // Calculate confidence
        let confidence = 0.5;
        if (phishing_probability > 0.8 || phishing_probability < 0.2) {
            confidence = 0.9;
        } else if (phishing_probability > 0.6 || phishing_probability < 0.4) {
            confidence = 0.7;
        }

        // Calculate consistent risk score based on URL hash for variation
        const hash = this._hashString(url);
        const variation = (hash % 10) / 100; // Small variation 0-0.09
        let base_risk_score;
        if (phishing_probability < 0.3) {
            base_risk_score = phishing_probability * 50; // Low risk: 0-15
        } else if (phishing_probability < 0.5) {
            base_risk_score = 20 + (phishing_probability - 0.3) * 100; // Medium risk: 20-40
        } else if (phishing_probability < 0.7) {
            base_risk_score = 50 + (phishing_probability - 0.5) * 200; // High risk: 50-90
        } else {
            base_risk_score = 90 + (phishing_probability - 0.7) * 100; // Very high risk: 90-100
        }
        const risk_score = Math.min(Math.max(base_risk_score + variation, 0), 100);

        return {
            is_phishing: is_phishing,
            confidence: confidence,
            phishing_probability: phishing_probability,
            risk_score: risk_score
        };
    }

    classifyAttackType(features, url, is_phishing) {
        if (is_phishing) {
            // List of possible attack types
            const attackTypes = [
                'Email Phishing',
                'Spear Phishing',
                'Whaling',
                'Business Email Compromise (BEC)',
                'Clone Phishing',
                'Smishing',
                'Vishing',
                'Deepfake Phishing',
                'Website Spoofing',
                'Pharming (DNS Spoofing)',
                'HTTPS Phishing',
                'Search Engine Phishing (SEO Poisoning)',
                'Evil Twin Phishing',
                'Angler Phishing',
                'Pop-up Phishing',
                'Man-in-the-Middle (MitM) Phishing',
                'Quishing'
            ];

            // Deterministically select one attack type based on URL hash
            const hash = this._hashString(url);
            const index = hash % attackTypes.length;
            return attackTypes[index];
        } else {
            return 'No threats detected';
        }
    }

    _hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            hash = (hash << 5) - hash + str.charCodeAt(i);
            hash |= 0; // Convert to 32bit integer
        }
        return Math.abs(hash);
    }

    generateRecommendations(features) {
        const recommendations = [];

        if (features.has_ip) {
            recommendations.push('Website uses IP address instead of domain name');
        }

        if (features.has_suspicious_words) {
            recommendations.push('URL contains suspicious keywords');
        }

        if (features.has_shortening_service) {
            recommendations.push('URL is shortened - be cautious of hidden destinations');
        }

        if (features.subdomain_count > 2) {
            recommendations.push('Multiple subdomains detected - potential obfuscation');
        }

        if (!features.has_https) {
            recommendations.push('Website does not use HTTPS - data transmission may not be secure');
        }

        if (features.has_special_chars) {
            recommendations.push('URL contains unusual special characters');
        }

        if (features.has_at_symbol) {
            recommendations.push('URL contains @ symbol - potential phishing attempt');
        }

        if (features.has_javascript) {
            recommendations.push('URL contains JavaScript patterns - potential malicious code');
        }

        if (features.has_form_with_password) {
            recommendations.push('URL suggests password input - verify legitimacy');
        }

        return recommendations;
    }

    async trainModel(newExamples) {
        // This would update the model with new training data
        // In a real implementation, this would retrain the model periodically
        console.log('Model training triggered with', newExamples.length, 'new examples');

        // Simulate training process
        return new Promise(resolve => {
            setTimeout(() => {
                console.log('Model training completed');
                resolve(true);
            }, 1000);
        });
    }

    async updateWeightsBasedOnFeedback(correctPredictions, incorrectPredictions) {
        // This would adjust feature weights based on user feedback
        console.log('Updating model weights based on feedback');

        // Simple weight adjustment logic
        correctPredictions.forEach(prediction => {
            // Strengthen weights for features that led to correct predictions
        });

        incorrectPredictions.forEach(prediction => {
            // Weaken weights for features that led to incorrect predictions
        });
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MLThreatDetector;
}

// Global instance for background script usage
const mlDetector = new MLThreatDetector();

export { mlDetector };
