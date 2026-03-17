// Background service worker for Anti-Phishing Scanner with urlscan.io
import { mlDetector } from './ml_model.js';

class AntiPhishingScanner {
    constructor() {
        console.log('AntiPhishingScanner constructor called - urlscan.io mode');
        this.phishingDomains = new Set();
        this.malwareDomains = new Set();
        this.cache = new Map();
        this.urlscanApiKey = '019cf07d-32bc-713b-9858-2589c54f283b';
        this.urlscanBaseUrl = 'https://urlscan.io/api/v1/search/';
        this.suspiciousKeywords = [
            'login', 'signin', 'account', 'bank', 'paypal', 'ebay', 'amazon',
            'verify', 'security', 'update', 'password', 'credential', 'phishing',
            'secure', 'authentication', 'confirm', 'validation'
        ];
        this.init();
    }

    async init() {
        await this.loadThreatData();
        await this.loadCache();
        this.setupListeners();
        this.setupAutoUpdate();
    }

    async loadThreatData() {
        try {
            const storedData = await chrome.storage.local.get(['phishingDomains', 'malwareDomains']);
            if (storedData.phishingDomains) {
                this.phishingDomains = new Set(storedData.phishingDomains);
            }
            if (storedData.malwareDomains) {
                this.malwareDomains = new Set(storedData.malwareDomains);
            }
            this.fetchExternalThreatData();
        } catch (error) {
            console.error('Error loading threat data:', error);
        }
    }

    async fetchExternalThreatData() {
        try {
            const response = await fetch('https://data.phishtank.com/data/online-valid.json');
            if (response.ok) {
                const data = await response.json();
                data.forEach(entry => {
                    this.phishingDomains.add(new URL(entry.url).hostname);
                });
                await chrome.storage.local.set({
                    phishingDomains: Array.from(this.phishingDomains),
                    malwareDomains: Array.from(this.malwareDomains)
                });
            }
        } catch (error) {
            console.log('Using cached threat data');
        }
    }

    setupListeners() {
        chrome.webRequest.onBeforeRequest.addListener(
            (details) => {
                this.analyzeUrl(details.url, details.tabId);
            },
            { urls: ["<all_urls>"] },
            ["blocking"]
        );

        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            console.log('Background message received:', request.action);
            if (request.action === 'scanUrl') {
                console.log('Scanning URL:', request.url);
                this.analyzeUrl(request.url).then(result => {
                    console.log('Scan result:', result.status, result.risk_score);
                    sendResponse(result);
                }).catch(error => {
                    console.error('Scan error:', error);
                    sendResponse({
                        status: 'Error',
                        risk_score: 0,
                        attack_type: 'Analysis failed',
                        block: false,
                        timestamp: new Date().toISOString()
                    });
                });
                return true;
            }
        });
    }

    setupAutoUpdate() {
        chrome.alarms.create('updateThreatData', { periodInMinutes: 1440 });
        chrome.alarms.onAlarm.addListener((alarm) => {
            if (alarm.name === 'updateThreatData') {
                this.fetchExternalThreatData();
            }
        });
    }

    async analyzeUrl(url, tabId = null) {
        console.time('URL Analysis');
        if (this.cache.has(url)) {
            const cachedResult = this.cache.get(url);
            if (tabId && cachedResult.block) this.blockPage(tabId, cachedResult);
            console.timeEnd('URL Analysis');
            return cachedResult;
        }

        try {
            const urlObj = new URL(url);
            const hostname = urlObj.hostname;

            if (this.phishingDomains.has(hostname)) {
                const result = this.createResult('Phishing Detected', 95, 'Blacklisted', true);
                this.cache.set(url, result);
                this.saveCache();
                if (tabId) this.blockPage(tabId, result);
                console.timeEnd('URL Analysis');
                return result;
            }

            const mlResult = await this.mlAnalysis(url);
            const usResult = await this.checkUrlscan(url);
            
            // Combine ML + urlscan.io
            const finalResult = this.combineResults(mlResult, usResult);
            this.cache.set(url, finalResult);
            this.saveCache();

            if (finalResult.block && tabId) {
                this.blockPage(tabId, finalResult);
            }
            console.timeEnd('URL Analysis');
            return finalResult;
        } catch (error) {
            console.error('Analysis error:', error);
            console.timeEnd('URL Analysis');
            return this.createResult('Error', 0, 'Analysis failed', false);
        }
    }

    async checkUrlscan(url) {
        try {
            console.log('Checking urlscan.io:', url);
            const params = new URLSearchParams({
                q: url,
                apiKey: this.urlscanApiKey
            });
            const response = await fetch(`${this.urlscanBaseUrl}?${params}`);
            
            if (!response.ok) {
                console.error('urlscan.io API error:', response.status);
                return { threats_found: false };
            }
            
            const data = await response.json();
            console.log('urlscan.io response:', data);
            return this.parseUrlscanResult(data);
        } catch (error) {
            console.error('urlscan.io check error:', error);
            return { threats_found: false };
        }
    }

    parseUrlscanResult(data) {
        if (!data.results || data.results.length === 0) {
            return {
                threats_found: false,
                malicious_count: 0,
                suspicious_count: 0,
                clean_count: 1,
                risk_score: 0,
                threat_names: [],
                engines: ['urlscan.io'],
                is_phishing: false
            };
        }

        const firstResult = data.results[0];
        const malicious = firstResult.scores?.malicious || 0;
        const tags = firstResult.tags || [];
        const riskScore = Math.min(100, malicious * 100);

        return {
            threats_found: malicious > 50,
            malicious_count: malicious > 50 ? 1 : 0,
            suspicious_count: malicious > 25 ? 1 : 0,
            clean_count: malicious <= 25 ? 1 : 0,
            risk_score: riskScore,
            threat_names: tags.slice(0,3),
            engines: ['urlscan.io'],
            is_phishing: malicious > 75,
            is_suspicious: malicious > 25
        };
    }

    combineResults(mlResult, usResult) {
        const risk_score = Math.max(mlResult.risk_score, usResult.risk_score);
        const block = mlResult.block || usResult.threats_found;
        const status = risk_score > 80 ? 'Phishing Detected' : 
                      risk_score > 50 ? 'Suspicious' : 'Safe';
        
        const recommendations = [
            ...mlResult.recommendations,
            `urlscan.io: ${usResult.threat_names.join(', ')} (${usResult.risk_score.toFixed(0)}%)`
        ];

        return this.createResult(
            status, risk_score, usResult.threat_names[0] || mlResult.attack_type, 
            block, recommendations, 
            {...mlResult.features, urlscan_malicious: usResult.malicious_count},
            mlResult, { ...usResult, service: 'urlscan.io' }
        );
    }

    async mlAnalysis(url) {
        const result = await mlDetector.analyzeUrl(url);
        return result;
    }

    createResult(status, risk_score, attack_type, block, recommendations = [], features = {}, mlData = {}, usData = {}) {
        return {
            status, risk_score, attack_type, block,
            timestamp: new Date().toISOString(),
            recommendations, features,
            mlData, usData
        };
    }

    async saveCache() {
        const cacheObj = Object.fromEntries(this.cache);
        await chrome.storage.local.set({ scanCache: cacheObj });
    }

    async loadCache() {
        const stored = await chrome.storage.local.get('scanCache');
        if (stored.scanCache) {
            this.cache = new Map(Object.entries(stored.scanCache));
        }
    }

    blockPage(tabId, result) {
        chrome.tabs.sendMessage(tabId, { action: 'blockPage', result })
            .catch(() => {
                chrome.scripting.executeScript({
                    target: { tabId },
                    files: ['content.js']
                }).then(() => {
                    chrome.tabs.sendMessage(tabId, { action: 'blockPage', result });
                });
            });
    }
}

const scanner = new AntiPhishingScanner();
