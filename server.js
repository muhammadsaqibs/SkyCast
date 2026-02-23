require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());

// Serve static frontend files (so open the app over http://localhost:3000/)
app.use(express.static(path.join(__dirname)));

// Set a relaxed CSP allowing connect to our proxy and OpenWeather endpoints
app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' 'unsafe-inline' data: https:; " +
    "connect-src 'self' http://localhost:3000 https://api.openweathermap.org; " +
    "img-src 'self' data: https://openweathermap.org https:;"
  );
  next();
});

const API_KEY = process.env.WEATHER_API_KEY;
if(!API_KEY){
  console.warn('Warning: WEATHER_API_KEY not set in environment. Server will fail API calls without it.');
}

async function fetchJson(url){
  const res = await fetch(url);
  if(!res.ok){
    const txt = await res.text();
    throw new Error(`Upstream error ${res.status}: ${txt}`);
  }
  return res.json();
}

app.get('/api/weather', async (req, res) => {
  try{
    const { lat, lon, city } = req.query;
    let useLat = lat, useLon = lon, placeName = null;

    if(city){
      const geoUrl = `http://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(city)}&limit=1&appid=${API_KEY}`;
      const geo = await fetchJson(geoUrl);
      if(geo && geo.length){
        useLat = geo[0].lat;
        useLon = geo[0].lon;
        placeName = `${geo[0].name}${geo[0].country?(', '+geo[0].country):''}`;
      }
    }

    if(!useLat || !useLon){
      return res.status(400).json({error:'Provide lat & lon or city parameter'});
    }

    // Try One Call 3.0 first (new). If key is not subscribed, fall back to One Call v2.5 (commonly available).
    const onecallUrlV3 = `https://api.openweathermap.org/data/3.0/onecall?lat=${useLat}&lon=${useLon}&units=metric&exclude=minutely,alerts&appid=${API_KEY}`;
    let onecall;
    try{
      const res = await fetch(onecallUrlV3);
      if(res.ok){
        onecall = await res.json();
      }else{
        const txt = await res.text();
        // If the error indicates One Call 3.0 subscription is required, try v2.5 fallback
        if(res.status === 401 && txt && txt.includes('One Call 3.0')){
          const fallbackUrl = `https://api.openweathermap.org/data/2.5/onecall?lat=${useLat}&lon=${useLon}&units=metric&exclude=minutely,alerts&appid=${API_KEY}`;
          const fr = await fetch(fallbackUrl);
          if(!fr.ok){
            const ftxt = await fr.text();
            throw new Error(`Upstream fallback error ${fr.status}: ${ftxt}`);
          }
          onecall = await fr.json();
        }else{
          throw new Error(`Upstream error ${res.status}: ${txt}`);
        }
      }
    }catch(err){
      throw err;
    }

    if(!placeName){
      const revUrl = `http://api.openweathermap.org/geo/1.0/reverse?lat=${useLat}&lon=${useLon}&limit=1&appid=${API_KEY}`;
      const rev = await fetchJson(revUrl);
      if(rev && rev.length) placeName = `${rev[0].name}${rev[0].country?(', '+rev[0].country):''}`;
    }

    res.json({ city: placeName || '', data: onecall });
  }catch(err){
    console.error(err);
    res.status(502).json({error: err.message});
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`Weather proxy running on http://localhost:${PORT}`));
