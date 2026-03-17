#!/usr/bin/env python3
"""
AI-Powered Cybersecurity Threat Detection Bridge Server
Integrates the cybersecurity-threat-ai-main AI system with the anti-phishing extension
"""

import json
import logging
from flask import Flask, request, jsonify
import joblib
import pandas as pd
import numpy as np
from urllib.parse import urlparse
import re
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

# Load the trained AI model
try:
    model = joblib.load('cybersecurity-threat-ai-main/models/threat_detector_rf.pkl')
    FEATURE_COLUMNS = list(model.feature_names_in_)
    logger.info("AI model loaded successfully")
except Exception as e:
    logger.error(f"Error loading model: {e}")
    model = None
    FEATURE_COLUMNS = []

class ThreatFeatureExtractor:
    """Extract features from URLs and network requests for AI analysis"""
    
    @staticmethod
    def extract_url_features(url):
        """Extract features from URL for threat detection"""
        try:
            parsed = urlparse(url)
            features = {}
            
            # Basic URL features
            features['url_length'] = len(url)
            features['hostname_length'] = len(parsed.hostname or '')
            features['path_length'] = len(parsed.path or '')
            features['query_length'] = len(parsed.query or '')
            
            # Count special characters
            features['count_dot'] = url.count('.')
            features['count_hyphen'] = url.count('-')
            features['count_at'] = url.count('@')
            features['count_question'] = url.count('?')
            features['count_equal'] = url.count('=')
            features['count_and'] = url.count('&')
            features['count_exclamation'] = url.count('!')
            features['count_tilde'] = url.count('~')
            features['count_comma'] = url.count(',')
            features['count_plus'] = url.count('+')
            features['count_asterisk'] = url.count('*')
            features['count_hash'] = url.count('#')
            features['count_dollar'] = url.count('$')
            features['count_percent'] = url.count('%')
            
            # Protocol and port features
            features['protocol_type'] = 0 if parsed.scheme == 'http' else 1
            features['port'] = parsed.port or (80 if parsed.scheme == 'http' else 443)
            
            # Domain features
            hostname = parsed.hostname or ''
            features['count_www'] = 1 if 'www' in hostname else 0
            features['count_digits'] = sum(c.isdigit() for c in hostname)
            features['count_letters'] = sum(c.isalpha() for c in hostname)
            
            # Suspicious patterns
            features['has_ip'] = 1 if re.match(r'\d+\.\d+\.\d+\.\d+', hostname) else 0
            features['has_long_domain'] = 1 if len(hostname) > 20 else 0
            features['has_suspicious_tld'] = 1 if hostname.endswith(('.tk', '.ml', '.ga', '.cf')) else 0
            
            return features
            
        except Exception as e:
            logger.error(f"Error extracting URL features: {e}")
            return {}

    @staticmethod
    def extract_network_features(request_data):
        """Extract features from network request data"""
        features = {}
        
        # Request method
        method_map = {'GET': 0, 'POST': 1, 'PUT': 2, 'DELETE': 3, 'HEAD': 4}
        features['protocol_type'] = method_map.get(request_data.get('method', 'GET'), 0)
        
        # Content length
        features['content_length'] = len(request_data.get('body', ''))
        
        # Time-based features
        features['time'] = datetime.now().hour
        
        # User agent features
        ua = request_data.get('userAgent', '')
        features['count_ftp_commands'] = 1 if 'ftp' in ua.lower() else 0
        
        return features

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "model_loaded": model is not None,
        "timestamp": datetime.now().isoformat()
    })

@app.route('/predict', methods=['POST'])
def predict_threat():
    """Main prediction endpoint for threat detection"""
    try:
        if not model:
            return jsonify({"error": "AI model not loaded"}), 500
        
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Extract features based on input type
        if 'url' in data:
            features = ThreatFeatureExtractor.extract_url_features(data['url'])
        elif 'network_data' in data:
            features = ThreatFeatureExtractor.extract_network_features(data['network_data'])
        else:
            return jsonify({"error": "Invalid input format"}), 400
        
        # Ensure all required features are present
        feature_vector = []
        for col in FEATURE_COLUMNS:
            feature_vector.append(features.get(col, 0))
        
        # Make prediction
        prediction = model.predict([feature_vector])
        confidence = model.predict_proba([feature_vector]).max()
        
        # Map prediction to threat types
        threat_types = ['normal', 'dos', 'probe', 'r2l', 'u2r']
        threat_type = threat_types[prediction[0]] if prediction[0] < len(threat_types) else 'unknown'
        
        return jsonify({
            "prediction": threat_type,
            "confidence": float(confidence),
            "features": features,
            "timestamp": datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in prediction: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/batch_predict', methods=['POST'])
def batch_predict():
    """Batch prediction for multiple URLs/requests"""
    try:
        if not model:
            return jsonify({"error": "AI model not loaded"}), 500
        
        data = request.get_json()
        urls = data.get('urls', [])
        
        results = []
        for url in urls:
            features = ThreatFeatureExtractor.extract_url_features(url)
            feature_vector = [features.get(col, 0) for col in FEATURE_COLUMNS]
            
            prediction = model.predict([feature_vector])
            confidence = model.predict_proba([feature_vector]).max()
            
            threat_types = ['normal', 'dos', 'probe', 'r2l', 'u2r']
            threat_type = threat_types[prediction[0]] if prediction[0] < len(threat_types) else 'unknown'
            
            results.append({
                "url": url,
                "prediction": threat_type,
                "confidence": float(confidence)
            })
        
        return jsonify({"results": results})
        
    except Exception as e:
        logger.error(f"Error in batch prediction: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/threat_summary', methods=['GET'])
def get_threat_summary():
    """Get summary of current threat landscape"""
    return jsonify({
        "total_threats_analyzed": 0,  # This would be populated from logs
        "model_version": "1.0",
        "last_updated": datetime.now().isoformat(),
        "supported_threat_types": ["dos", "probe", "r2l", "u2r", "normal"]
    })

if __name__ == '__main__':
    logger.info("Starting AI Threat Detection Bridge Server...")
    app.run(host='0.0.0.0', port=5000, debug=True)
