# AI-Powered Cybersecurity Threat Detection Integration Guide

This guide provides step-by-step instructions to integrate the cybersecurity-threat-ai-main AI system with your anti-phishing extension.

## 🚀 Quick Start

### Prerequisites
- Python 3.7+ installed
- Chrome browser
- Git (for cloning the AI project)

### Step 1: Setup AI Environment

1. **Navigate to the AI project directory:**
```bash
cd cybersecurity-threat-ai-main
```

2. **Create virtual environment:**
```bash
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate
```

3. **Install dependencies:**
```bash
pip install -r requirements.txt
```

4. **Start the AI bridge server:**
```bash
python ../ai-bridge-server.py
```

The server will start on `http://localhost:5000`

### Step 2: Test AI Integration

1. **Test the AI server:**
```bash
curl -X POST http://localhost:5000/health
```

2. **Test URL analysis:**
```bash
curl -X POST http://localhost:5000/predict \
  -H "Content-Type: application/json" \
  -d '{"url": "https://suspicious-site.com"}'
```

### Step 3: Load Extension

1. **Open Chrome Extensions:**
   - Go to `chrome://extensions/`
   - Enable "Developer mode"

2. **Load the extension:**
   - Click "Load unpacked"
   - Select the anti-phishing-extension directory

3. **Verify AI connection:**
   - Click the extension icon
   - Check if "AI Connected" appears in the dashboard

## 🔧 Configuration

### AI Server Configuration
Edit `ai-bridge-server.py` to customize:
- Server port (default: 5000)
- Model path
- Feature extraction parameters

### Extension Configuration
Edit `ai-threat-client.js` to change:
- AI server URL
- Connection timeout
- Retry attempts

## 📊 Features

### AI-Powered Threat Detection
- **Real-time URL analysis** using machine learning
- **Network request monitoring** with behavioral analysis
- **Threat classification** (DoS, Probe, R2L, U2R, Normal)
- **Confidence scoring** for each detection

### Enhanced Dashboard
- **AI risk assessment** with visual indicators
- **Real-time threat statistics**
- **AI-powered security reports**
- **Threat intelligence feeds**

### Advanced Features
- **Batch URL analysis** for multiple sites
- **Network traffic analysis**
- **Behavioral pattern detection**
- **Integration with existing phishing database**

## 🛠️ Development

### Adding New AI Models
1. Train your model using the cybersecurity-threat-ai-main framework
2. Save the model in `cybersecurity-threat-ai-main/models/`
3. Update `ai-bridge-server.py` to load the new model
4. Restart the AI server

### Custom Feature Extraction
Modify `ThreatFeatureExtractor` class in `ai-bridge-server.py` to add new features:
```python
@staticmethod
def extract_custom_features(url):
    # Add your custom feature extraction logic
    return {"custom_feature": value}
```

## 🔍 Troubleshooting

### Common Issues

**AI Server Not Starting:**
- Check Python version (3.7+ required)
- Verify all dependencies are installed
- Check if port 5000 is available

**Extension Not Connecting:**
- Ensure AI server is running
- Check firewall settings
- Verify CORS configuration

**Model Loading Issues:**
- Check model file path
- Verify model compatibility
- Check feature column names

### Debug Mode
Enable debug logging:
```bash
python ai-bridge-server.py --debug
```

## 📈 Performance Optimization

### Server Optimization
- Use production WSGI server (gunicorn/uwsgi)
- Enable caching for repeated requests
- Implement rate limiting

### Extension Optimization
- Cache AI responses
- Implement request batching
- Use background processing

## 🔒 Security Considerations

- **HTTPS**: Use HTTPS in production
- **Authentication**: Add API key authentication
- **Rate Limiting**: Implement request limits
- **Input Validation**: Sanitize all inputs

## 📋 API Endpoints

### Health Check
```
GET /health
```

### Single URL Analysis
```
POST /predict
{
  "url": "https://example.com"
}
```

### Batch Analysis
```
POST /batch_predict
{
  "urls": ["https://site1.com", "https://site2.com"]
}
```

### Threat Summary
```
GET /threat_summary
```

## 🎯 Testing

### Unit Tests
```bash
python -m pytest test_ai_bridge.py
```

### Integration Tests
```bash
npm test
```

### Manual Testing
1. Visit suspicious websites
2. Check AI detection in popup
3. Verify threat classification accuracy

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs
3. Test with sample URLs
4. Contact development team

## 🔄 Updates

To update the AI system:
1. Pull latest changes from cybersecurity-threat-ai-main
2. Retrain models with new data
3. Update server configuration
4. Restart services
