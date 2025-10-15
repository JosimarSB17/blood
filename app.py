from flask import Flask, send_from_directory, jsonify
import requests
import os
import logging
import traceback

# Create the Flask app first, then configure logging so app.logger is available
app = Flask(__name__, static_folder='public', static_url_path='')

# Configure logging to ensure messages appear in the console
logging.basicConfig(level=logging.INFO)
app.logger.setLevel(logging.INFO)

VALID = {'A+','A-','B+','B-','AB+','AB-','O+','O-'}


def to_upstream_group(btype: str) -> str:
    """Convert normalized blood type like 'A+' to upstream group string 'Apositive'."""
    # Expect btype like 'A+' or 'AB-' (already uppercased, no spaces)
    if btype.endswith('+'):
        return btype[:-1] + 'positive'
    if btype.endswith('-'):
        return btype[:-1] + 'negative'
    return btype


@app.route('/')
def index():
    return send_from_directory('public', 'index.html')


@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory('public', filename)


@app.route('/api/blood/<type_>')
def proxy(type_):
    t = ''.join(type_.split()).upper()
    if t not in VALID:
        return jsonify({'error': 'Invalid blood type'}), 400

    group = to_upstream_group(t)
    url = 'https://blood-group-api.wl.r.appspot.com/api/blood_units_by_group'
    params = {'group': group}
    try:
        app.logger.info('Requesting upstream %s params=%s', url, params)
        r = requests.get(url, params=params, timeout=8)
        content_type = r.headers.get('content-type', '')
        app.logger.info('Upstream responded status=%s content-type=%s', r.status_code, content_type)
        body_snippet = (r.text or '')[:400]
        # log body snippet at INFO so it appears in default console output
        app.logger.info('Upstream body snippet: %s', body_snippet)

        if r.status_code != 200:
            return jsonify({'error': 'Upstream returned non-200', 'status': r.status_code, 'body': body_snippet}), 502
        if 'application/json' not in content_type:
            # upstream returned HTML; include body for debugging
            return jsonify({'error': 'Upstream returned non-JSON', 'body': body_snippet}), 502

        # Defensive JSON parsing: try to parse and on failure include the raw body
        text = r.text or ''
        try:
            import json
            data = json.loads(text)
        except Exception as e:
            app.logger.error('JSON parse failed: %s', e)
            return jsonify({'error': 'Upstream JSON parse failed', 'details': str(e), 'body': text[:1000], 'length': len(text)}), 502

        # Normalize upstream field name: 'group_name' -> 'blood_type'
        try:
            ba = data.get('blood_availability') if isinstance(data, dict) else None
            if isinstance(ba, dict) and 'group_name' in ba:
                ba['blood_type'] = ba.pop('group_name')
        except Exception:
            # If anything unexpected, continue without failing
            app.logger.exception('Failed to normalize upstream field names')

        return jsonify({'type': t, 'data': data})
    except Exception as e:
        tb = traceback.format_exc()
        app.logger.error('Upstream request failed: %s\n%s', e, tb)
        return jsonify({'error': 'Upstream error', 'details': str(e), 'traceback': tb.splitlines()[-5:]}), 502


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 3000))
    app.run(host='0.0.0.0', port=port)
