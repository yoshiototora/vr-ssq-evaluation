from flask import Flask, send_from_directory
import os
from api.save import save_results

# Local wrapper Flask app serving static files from 'public'
app = Flask(__name__, static_folder='public', static_url_path='')

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

# Register the API endpoint locally
app.add_url_rule('/api/save', 'save_results', save_results, methods=['POST'])

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8501))
    print(f"Starting VR SSQ Evaluation Tool server at http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=True)