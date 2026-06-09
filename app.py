import os
from api.index import app

if __name__ == '__main__':
    # Local running server
    port = int(os.environ.get('PORT', 8501))
    print(f"Starting VR SSQ Evaluation Tool server at http://localhost:{port}")
    app.run(host='0.0.0.0', port=port, debug=True)