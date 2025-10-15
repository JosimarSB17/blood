const path = require('path');
const express = require('express');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

// Proxy endpoint to hospital API to avoid CORS from browser
app.get('/api/blood/:type', async (req, res) => {
  try {
    const raw = req.params.type || '';
    // Normalize input like "A+", "a+", "A +", "A + " -> A+
    const type = raw.replace(/\s+/g, '').toUpperCase();
    const valid = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
    if (!valid.includes(type)) {
      return res.status(400).json({ error: 'Invalid blood type' });
    }

    function toUpstreamGroup(t) {
      if (t.endsWith('+')) return t.slice(0, -1) + 'positive';
      if (t.endsWith('-')) return t.slice(0, -1) + 'negative';
      return t;
    }

    const group = toUpstreamGroup(type);
    const apiUrl = `https://blood-group-api.wl.r.appspot.com/api/blood_units_by_group?group=${encodeURIComponent(group)}`;
    const r = await fetch(apiUrl, { timeout: 5000 });
    if (!r.ok) {
      const body = await r.text().catch(() => '');
      return res.status(502).json({ error: 'Upstream API error', status: r.status, body });
    }
    const contentType = r.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const body = await r.text().catch(() => '');
      return res.status(502).json({ error: 'Upstream returned non-JSON', body });
    }
    const data = await r.json();
    try {
      if (data && data.blood_availability && data.blood_availability.group_name) {
        data.blood_availability.blood_type = data.blood_availability.group_name;
        delete data.blood_availability.group_name;
      }
    } catch (e) {
      console.error('Normalization error:', e && e.message);
    }
    return res.json({ type, data });
  } catch (err) {
    console.error('Error fetching upstream:', err && err.message);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
