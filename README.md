# Blood Reserve App

Simple Node + Express app that lets staff check current blood supply by blood type. It proxies requests to the hospital API to avoid CORS from browsers.

API endpoint (hospital): https://blood-group-api.wl.r.appspot.com/

How to run (Windows PowerShell):

```powershell
cd "C:\Users\Access Point\blood"
npm install
npm start
```

Open http://localhost:3000 in your browser. Enter blood types like "A+", "O-", etc.

Notes
- The server proxies /api/blood/:type to the upstream API and returns the JSON response under the "data" field.
- Valid types: A+, A-, B+, B-, AB+, AB-, O+, O-

Python (Flask) alternative

```powershell
cd "C:\Users\Access Point\blood"
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

The Flask app serves the same UI and proxy endpoint at http://localhost:3000 by default.
