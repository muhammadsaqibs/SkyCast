const { useState, useEffect } = React;

function Spinner(){
  return (
    <div className="spinner-center">
      <div className="spinner-border text-light" role="status"><span className="visually-hidden">Loading...</span></div>
    </div>
  );
}

function WeatherCard({city, current, daily0}){
  if(!current) return null;
  const icon = current.weather?.[0]?.icon;
  const desc = current.weather?.[0]?.description || '';
  const min = daily0?.temp?.min;
  const max = daily0?.temp?.max;
  return (
    <div className="glass weather-card card-elevated">
      <div className="d-flex align-items-center">
        <div className="flex-grow-1">
          <div className="city">{city || 'Unknown location'}</div>
          <div className="meta small-meta">{desc}</div>
        </div>
        <div className="text-end">
          <div className="temperature">{Math.round(current.temp)}°C</div>
          <img className={`weather-icon animated`} src={`https://openweathermap.org/img/wn/${icon}@2x.png`} alt={desc} />
        </div>
      </div>

      <div className="row mt-3 small-meta">
        <div className="col-6 col-md-3">Humidity: <strong>{current.humidity}%</strong></div>
        <div className="col-6 col-md-3">Wind: <strong>{current.wind_speed} m/s</strong></div>
        <div className="col-6 col-md-3">Feels like: <strong>{Math.round(current.feels_like)}°C</strong></div>
        <div className="col-6 col-md-3">Min / Max: <strong>{Math.round(min)}° / {Math.round(max)}°</strong></div>
      </div>
    </div>
  );
}

function HourlyForecast({hours}){
  if(!hours) return null;
  return (
    <div className="glass p-2">
      <h6 className="mb-2">Hourly</h6>
      <div className="hourly-scroll">
        {hours.slice(0,24).map((h, idx)=>{
          const dt = new Date(h.dt*1000);
          const hour = dt.getHours();
          return (
            <div key={idx} className="hour-card">
              <div className="muted">{hour}:00</div>
              <img src={`https://openweathermap.org/img/wn/${h.weather[0].icon}@2x.png`} alt="" style={{width:48,height:48}}/>
              <div style={{fontWeight:700}}>{Math.round(h.temp)}°</div>
              <div className="muted" style={{fontSize:'0.78rem'}}>{h.pop?Math.round(h.pop*100)+'%':''}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WeeklyForecast({daily}){
  if(!daily) return null;
  return (
    <div className="glass p-3">
      <h6 className="mb-2">7-Day Forecast</h6>
      <div className="day-grid">
        {daily.slice(0,7).map((d, i)=>{
          const dt = new Date(d.dt*1000);
          const label = dt.toLocaleDateString(undefined,{weekday:'short'});
          return (
            <div key={i} className="day-card text-center">
              <div className="muted small-meta">{label}</div>
              <img src={`https://openweathermap.org/img/wn/${d.weather[0].icon}@2x.png`} alt="" style={{width:56,height:56}}/>
              <div style={{fontWeight:700}}>{Math.round(d.temp.day)}°C</div>
              <div className="muted">{Math.round(d.temp.min)}° / {Math.round(d.temp.max)}°</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function App(){
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');

  const fetchWeather = async ({lat, lon, city}={}) => {
    try{
      setError(null);
      setLoading(true);
      let url = '/api/weather?';
      if(city) url += `city=${encodeURIComponent(city)}`;
      else url += `lat=${lat}&lon=${lon}`;
      const res = await fetch(url);
      if(!res.ok){
        const txt = await res.text();
        throw new Error(txt || 'Failed to fetch');
      }
      const json = await res.json();
      setData(json);
    }catch(err){
      setError(err.message||String(err));
      setData(null);
    }finally{setLoading(false)}
  };

  useEffect(()=>{
    // try geolocation and fallback to London
    if(navigator.geolocation){
      navigator.geolocation.getCurrentPosition(pos=>{
        fetchWeather({lat:pos.coords.latitude, lon: pos.coords.longitude});
      }, ()=>{
        fetchWeather({lat:51.5074, lon:-0.1278});
      });
    }else{
      fetchWeather({lat:51.5074, lon:-0.1278});
    }
  },[]);

  return (
    <div className="dashboard">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="text-white m-0">SkyCast</h2>
        <div className="input-group search-row" style={{maxWidth:360}}>
          <input value={query} onChange={e=>setQuery(e.target.value)} className="form-control" placeholder="Search city (e.g. London)" />
          <button className="btn btn-sm" onClick={()=>{ if(query.trim()) fetchWeather({city:query.trim()}); }}>Search</button>
        </div>
      </div>

      {error && <div className="alert alert-danger alert-floating">{error}</div>}

      {loading && <Spinner />}

      {data && (
        <div className="row g-3">
          <div className="col-12 col-lg-6">
            <WeatherCard city={data.city} current={data.data.current} daily0={data.data.daily?.[0]} />
            <div className="mt-3"><HourlyForecast hours={data.data.hourly} /></div>
          </div>

          <div className="col-12 col-lg-6">
            <div className="glass p-3 card-elevated">
              <h6>Details</h6>
              <div className="row small-meta">
                <div className="col-6">Sunrise: <strong>{new Date(data.data.current.sunrise*1000).toLocaleTimeString()}</strong></div>
                <div className="col-6">Sunset: <strong>{new Date(data.data.current.sunset*1000).toLocaleTimeString()}</strong></div>
                <div className="col-6 mt-2">Pressure: <strong>{data.data.current.pressure} hPa</strong></div>
                <div className="col-6 mt-2">Visibility: <strong>{data.data.current.visibility} m</strong></div>
              </div>
            </div>

            <div className="mt-3"><WeeklyForecast daily={data.data.daily} /></div>
          </div>
        </div>
      )}
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
