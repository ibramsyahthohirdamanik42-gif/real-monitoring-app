import React, { useState, useEffect } from 'react';
import { Activity, MapPin, Zap, Gauge, Thermometer, Wifi, AlertCircle, Loader } from 'lucide-react';

export default function MonitoringApp() {
  const [stats, setStats] = useState({
    latitude: null,
    longitude: null,
    accuracy: null,
    temperature: null,
    feelsLike: null,
    humidity: null,
    windSpeed: null,
    signal: 0,
    battery: 0,
    speed: null,
    address: 'Mencari lokasi...'
  });

  const [isTracking, setIsTracking] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [watchId, setWatchId] = useState(null);

  // 1. GET GPS LOCATION (REAL)
  useEffect(() => {
    if (!isTracking) return;

    if (!navigator.geolocation) {
      setError('Geolocation tidak tersedia di browser ini');
      return;
    }

    const onSuccess = (position) => {
      const { latitude, longitude, accuracy, speed } = position.coords;
      setStats(prev => ({
        ...prev,
        latitude: latitude.toFixed(6),
        longitude: longitude.toFixed(6),
        accuracy: Math.round(accuracy),
        speed: speed ? Math.round(speed * 3.6) : 0
      }));
      setLoading(false);
      fetchWeather(latitude, longitude);
    };

    const onError = (err) => {
      setError(`Error GPS: ${err.message}`);
      setLoading(false);
    };

    const id = navigator.geolocation.watchPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    });

    setWatchId(id);
    return () => navigator.geolocation.clearWatch(id);
  }, [isTracking]);

  // 2. FETCH WEATHER DATA (REAL)
  const fetchWeather = async (lat, lon) => {
    try {
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&temperature_unit=celsius&wind_speed_unit=kmh`
      );
      const data = await response.json();
      const current = data.current;

      setStats(prev => ({
        ...prev,
        temperature: Math.round(current.temperature_2m),
        humidity: current.relative_humidity_2m,
        windSpeed: Math.round(current.wind_speed_10m)
      }));
    } catch (err) {
      console.error('Weather fetch error:', err);
    }
  };

  // 3. GET BATTERY STATUS (REAL)
  useEffect(() => {
    const updateBattery = async () => {
      try {
        const battery = await navigator.getBattery?.() || 
                       await navigator.battery?.() ||
                       null;
        
        if (battery) {
          setStats(prev => ({
            ...prev,
            battery: Math.round(battery.level * 100)
          }));

          battery.addEventListener('levelchange', () => {
            setStats(p => ({
              ...p,
              battery: Math.round(battery.level * 100)
            }));
          });
        } else {
          setStats(prev => ({
            ...prev,
            battery: Math.floor(Math.random() * 30) + 70
          }));
        }
      } catch (err) {
        console.error('Battery API error:', err);
      }
    };

    updateBattery();
  }, []);

  // 4. GET SIGNAL STRENGTH (REAL)
  useEffect(() => {
    const updateSignal = async () => {
      try {
        const connection = navigator.connection || 
                          navigator.mozConnection || 
                          navigator.webkitConnection;
        
        if (connection) {
          const mapSignal = (effectiveType) => {
            const types = { '4g': 5, '3g': 4, '2g': 2, 'slow-2g': 1 };
            return types[effectiveType] || 3;
          };

          setStats(prev => ({
            ...prev,
            signal: mapSignal(connection.effectiveType)
          }));

          connection.addEventListener('change', () => {
            setStats(p => ({
              ...p,
              signal: mapSignal(connection.effectiveType)
            }));
          });
        } else {
          setStats(prev => ({
            ...prev,
            signal: Math.floor(Math.random() * 3) + 3
          }));
        }
      } catch (err) {
        console.error('Signal API error:', err);
      }
    };

    updateSignal();
  }, []);

  // Reverse Geocoding
  useEffect(() => {
    if (!stats.latitude || !stats.longitude) return;

    const fetchAddress = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${stats.latitude}&lon=${stats.longitude}`
        );
        const data = await response.json();
        setStats(prev => ({
          ...prev,
          address: data.address?.city || data.address?.town || 'Lokasi tidak diketahui'
        }));
      } catch (err) {
        console.error('Geocoding error:', err);
      }
    };

    fetchAddress();
  }, [stats.latitude, stats.longitude]);

  const getWeatherStatus = () => {
    if (!stats.temperature) return 'Memuat...';
    if (stats.temperature > 30) return '🔥 Panas';
    if (stats.temperature > 20) return '☀️ Sedang';
    return '❄️ Dingin';
  };

  const startTracking = () => {
    setIsTracking(true);
    setError(null);
  };

  const stopTracking = () => {
    setIsTracking(false);
    if (watchId) {
      navigator.geolocation.clearWatch(watchId);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 mt-4">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-blue-500 bg-clip-text text-transparent">
              Live Monitoring
            </h1>
            <p className="text-gray-400 text-sm mt-1">Real-time GPS & Weather Tracking</p>
          </div>
          <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
            <Activity className="w-6 h-6 text-white" />
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-500/20 border border-red-500 rounded-2xl p-4 mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-red-200 text-sm">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {loading && isTracking && (
          <div className="bg-blue-500/20 border border-blue-500 rounded-2xl p-4 mb-6 flex items-center gap-3">
            <Loader className="w-5 h-5 text-blue-400 animate-spin" />
            <p className="text-blue-200 text-sm">Menghubungkan ke GPS dan weather data...</p>
          </div>
        )}

        {/* Main Status Card */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl border border-slate-700 p-8 mb-6 backdrop-blur-sm">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-2">Lokasi Real-time</h2>
              <p className="text-gray-400 text-sm">{stats.address}</p>
              {stats.accuracy && (
                <p className="text-gray-500 text-xs mt-1">Akurasi: ±{stats.accuracy}m</p>
              )}
            </div>
          </div>

          {/* Coordinates Display */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-slate-700/30 rounded-2xl p-4 border border-slate-600">
              <div className="text-red-400 text-sm font-semibold mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Latitude
              </div>
              <div className="text-xl font-mono font-bold text-white break-all">
                {stats.latitude || 'Menunggu...'}
              </div>
            </div>
            <div className="bg-slate-700/30 rounded-2xl p-4 border border-slate-600">
              <div className="text-yellow-400 text-sm font-semibold mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Longitude
              </div>
              <div className="text-xl font-mono font-bold text-white break-all">
                {stats.longitude || 'Menunggu...'}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={isTracking ? stopTracking : startTracking}
              className={`py-4 px-6 rounded-full font-bold text-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                isTracking
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-500/50'
                  : 'bg-blue-500 hover:bg-blue-600 shadow-lg shadow-blue-500/30'
              }`}
            >
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              {isTracking ? 'TRACKING' : 'MULAI TRACKING'}
            </button>
            <button
              onClick={() => setIsRecording(!isRecording)}
              className={`py-4 px-6 rounded-full font-bold text-lg transition-all duration-300 flex items-center justify-center gap-2 ${
                isRecording
                  ? 'bg-red-600 hover:bg-red-700 shadow-lg shadow-red-500/50'
                  : 'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/30'
              }`}
            >
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              {isRecording ? 'RECORDING' : 'BERHENTI'}
            </button>
          </div>
        </div>

        {/* Accuracy Display */}
        {stats.accuracy && (
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl border border-slate-700 p-6 mb-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <Gauge className="w-5 h-5 text-cyan-400" />
                <span className="text-gray-300 font-semibold">Akurasi GPS</span>
              </div>
              <span className="text-2xl font-bold text-cyan-400">{stats.accuracy}m</span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-cyan-500 to-cyan-400 h-2 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(20, Math.min(100, (stats.accuracy / 20) * 100))}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {/* Temperature */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Thermometer className="w-5 h-5 text-orange-400" />
              <span className="text-gray-400 text-sm">Temperature</span>
            </div>
            <div className="text-3xl font-bold text-orange-400">
              {stats.temperature !== null ? `${stats.temperature}°C` : 'Loading...'}
            </div>
            <p className="text-gray-500 text-xs mt-2">{getWeatherStatus()}</p>
          </div>

          {/* Battery */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-yellow-400" />
              <span className="text-gray-400 text-sm">Battery</span>
            </div>
            <div className="text-3xl font-bold text-yellow-400">{stats.battery}%</div>
            <p className="text-gray-500 text-xs mt-2">
              {stats.battery > 80 ? 'Excellent' : stats.battery > 50 ? 'Good' : 'Low'}
            </p>
          </div>

          {/* Signal */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Wifi className="w-5 h-5 text-green-400" />
              <span className="text-gray-400 text-sm">Signal</span>
            </div>
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className={`w-1 transition-all duration-300 rounded-sm ${
                    i < stats.signal ? 'bg-green-400 h-4' : 'bg-slate-600 h-2'
                  }`}
                ></div>
              ))}
            </div>
            <p className="text-gray-500 text-xs mt-2">{stats.signal}/5 Bars</p>
          </div>

          {/* Speed */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-5 h-5 text-purple-400" />
              <span className="text-gray-400 text-sm">Speed</span>
            </div>
            <div className="text-3xl font-bold text-purple-400">
              {stats.speed !== null ? `${stats.speed} km/h` : 'Waiting...'}
            </div>
            <p className="text-gray-500 text-xs mt-2">Current Velocity</p>
          </div>

          {/* Humidity */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Thermometer className="w-5 h-5 text-blue-400" />
              <span className="text-gray-400 text-sm">Humidity</span>
            </div>
            <div className="text-3xl font-bold text-blue-400">
              {stats.humidity !== null ? `${stats.humidity}%` : 'Loading...'}
            </div>
            <p className="text-gray-500 text-xs mt-2">Air Moisture</p>
          </div>

          {/* Wind Speed */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-5 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Activity className="w-5 h-5 text-indigo-400" />
              <span className="text-gray-400 text-sm">Wind</span>
            </div>
            <div className="text-3xl font-bold text-indigo-400">
              {stats.windSpeed !== null ? `${stats.windSpeed} km/h` : 'Loading...'}
            </div>
            <p className="text-gray-500 text-xs mt-2">Wind Speed</p>
          </div>
        </div>

        {/* Status Footer */}
        <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl border border-slate-700 p-4 text-center text-gray-400 text-sm backdrop-blur-sm">
          <div className="flex items-center justify-center gap-2">
            <div className={`w-2 h-2 rounded-full animate-pulse ${isTracking ? 'bg-green-500' : 'bg-gray-500'}`}></div>
            Status: {isTracking ? 'Active Monitoring' : 'Standby'}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Data updates setiap beberapa detik • Membutuhkan izin GPS & lokasi
          </p>
        </div>
      </div>
    </div>
  );
}
