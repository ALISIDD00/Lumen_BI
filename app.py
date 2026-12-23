# Root app.py for Python ML Microservice
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'ml_service'))
from ml_service.app import app, PORT

if __name__ == '__main__':
    print(f"[ML SERVICE] Python ML Microservice starting on port {PORT}...")
    app.run(host="0.0.0.0", port=PORT, debug=False)

