from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import re
import joblib
import os
from functools import lru_cache

app = Flask(__name__)
CORS(app)

MODEL_DIR = os.path.dirname(os.path.abspath(__file__))

vectorizer = None
model = None
df = None

def load_models():
   
    global vectorizer, model, df
    
    print("🔄 Loading ML models and dataset...")
    try:
        vectorizer = joblib.load(os.path.join(MODEL_DIR, "tfidf_vectorizer.pkl"))
        model = joblib.load(os.path.join(MODEL_DIR, "logistic_model.pkl"))
        df = pd.read_csv(os.path.join(MODEL_DIR, "Reviews_labeled.csv"))
        print(f" Models loaded successfully!")
        print(f" Dataset contains {len(df)} reviews for {df['ProductId'].nunique()} products")
    except Exception as e:
        print(f"Error loading models: {e}")
        raise

def extract_asin(url):
  
    match = re.search(r'/([A-Z0-9]{10})(?:[/?]|$)', url)
    return match.group(1) if match else None

@lru_cache(maxsize=100)
def get_product_reviews(asin):
    return df[df['ProductId'] == asin].copy()

@app.route('/api/health', methods=['GET'])
def health_check():
  
    return jsonify({
        'status': 'healthy',
        'service': 'Flask ML Analysis Service',
        'model_loaded': model is not None,
        'dataset_loaded': df is not None,
        'total_reviews': len(df) if df is not None else 0,
        'unique_products': df['ProductId'].nunique() if df is not None else 0
    })

@app.route('/api/analyze', methods=['POST'])
def analyze_product():
    
    try:
        # Get URL from request
        data = request.json
        url = data.get('url', '')
        
        if not url:
            return jsonify({
                'success': False,
                'error': 'URL is required'
            }), 400
        
        # Extract ASIN from URL
        asin = extract_asin(url)
        
        if not asin:
            return jsonify({
                'success': False,
                'error': 'Invalid Amazon product URL',
                'details': 'Could not extract product ID from URL'
            }), 400
        
        print(f" Analyzing product: {asin}")
        
        # Get reviews for this product
        product_reviews = get_product_reviews(asin)
        
        if product_reviews.empty:
            return jsonify({
                'success': False,
                'error': 'No reviews found for this product',
                'asin': asin,
                'details': 'This product is not in our dataset. Try another product.'
            }), 404
        
        # Get review texts
        reviews = product_reviews['Text'].tolist()
        
        X_product = vectorizer.transform(reviews)
      
        predictions = model.predict(X_product)
        probabilities = model.predict_proba(X_product)
 
        results = []
        for i, (review, pred, prob) in enumerate(zip(reviews, predictions, probabilities)):
            results.append({
                'id': i + 1,
                'text': str(review),
                'prediction': 'Genuine' if pred == 1 else 'Fake',
                'confidence': round(float(max(prob)) * 100, 2),
                'isFake': bool(pred == 0)
            })
        

        fake_count = int(sum(predictions == 0))
        genuine_count = int(sum(predictions == 1))
        total_count = len(reviews)
        fake_percentage = round((fake_count / total_count * 100), 2) if total_count > 0 else 0
        
        print(f" Analysis complete: {total_count} reviews ({genuine_count} genuine, {fake_count} fake)")
        
        return jsonify({
            'success': True,
            'asin': asin,
            'url': url,
            'summary': {
                'total': total_count,
                'genuine': genuine_count,
                'fake': fake_count,
                'fakePercentage': fake_percentage
            },
            'reviews': results
        })
        
    except Exception as e:
        print(f" Error during analysis: {str(e)}")
        return jsonify({
            'success': False,
            'error': 'Analysis failed',
            'details': str(e)
        }), 500

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """Get dataset statistics"""
    try:
        return jsonify({
            'total_reviews': len(df),
            'unique_products': df['ProductId'].nunique(),
            'model_type': type(model).__name__,
            'vectorizer_features': vectorizer.max_features if hasattr(vectorizer, 'max_features') else 'N/A'
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# Load models when app starts
load_models()

if __name__ == '__main__':
    print("="*50)
    print(" Starting Flask ML Service")
    print("="*50)
    app.run(debug=True, port=5001, host='0.0.0.0')