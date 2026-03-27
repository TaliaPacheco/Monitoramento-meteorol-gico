import { useEffect, useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { toast } from 'react-toastify';
import { Cloud, Wind, Eye, Droplets, Download, LogOut, Zap, Sun, Moon, MapPin, RefreshCw, Thermometer, Gauge, Search } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { useTheme } from '../contexts/ThemeProvider';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface WeatherData {
  temp?: number;
  feels_like?: number;
  temp_max?: number;
  temp_min?: number;
  pressure?: number;
  humidity?: number;
  visibility?: number;
  wind?: { speed?: number; gust?: number; deg?: number };
  location?: string;
  country?: string;
  description?: string;
  weather_type?: string;
  coord?: { lat?: number; lon?: number };
}

interface Pokemon {
  id: number;
  name: string;
  types: string[];
  image: string;
  weatherCondition?: string;
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 13, { duration: 1.5 });
  }, [center, map]);
  return null;
}

export function Dashboard() {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [pokemons, setPokemons] = useState<Pokemon[]>([]);
  const [insights, setInsights] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState('Santos');
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const token = localStorage.getItem('token');
  const searchRef = useRef<HTMLInputElement>(null);

  const mapCenter: [number, number] = [
    weatherData?.coord?.lat ?? -23.958807,
    weatherData?.coord?.lon ?? -46.331928,
  ];

  delete (L.Icon.Default.prototype as any)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  });

  useEffect(() => {
    fetchWeatherForCity(city);
  }, []);

  async function fetchWeatherForCity(targetCity: string) {
    try {
      setError(null);
      setLoading(true);
      setPokemons([]);
      setInsights(null);

      const weatherRes = await fetch(`http://localhost:3000/api/weather/live?city=${encodeURIComponent(targetCity)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!weatherRes.ok) {
        const errorData = await weatherRes.json().catch(() => null);
        throw new Error(errorData?.message || 'Cidade não encontrada');
      }

      const data: WeatherData = await weatherRes.json();
      setWeatherData(data);
      setCity(data.location || targetCity);
      setLoading(false);

      const weatherCondition = data.weather_type || 'clouds';

      Promise.all([
        fetch('http://localhost:3000/api/weather/insights', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => data && setInsights(data))
          .catch(() => {}),
        fetch(`http://localhost:3000/api/pokemon?limit=6&weather=${weatherCondition}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => data && setPokemons(data.data || []))
          .catch(() => {}),
      ]);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar dados');
      toast.error(err.message || 'Erro ao buscar cidade');
      setLoading(false);
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    setSearching(true);
    await fetchWeatherForCity(trimmed);
    setSearching(false);
    setSearchInput('');
  }

  async function handleExport(format: 'csv' | 'xlsx') {
    try {
      const response = await fetch(`http://localhost:3000/api/weather/export/${format}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Erro ao exportar');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `weather.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success(`Dados exportados em ${format.toUpperCase()}`);
    } catch {
      toast.error(`Erro ao exportar ${format.toUpperCase()}`);
    }
  }

  function handleLogout() {
    localStorage.removeItem('token');
    window.location.href = '/';
  }

  const getWindLevel = (speed?: number): string => {
    if (!speed) return 'Calmo';
    if (speed >= 30) return 'Forte';
    if (speed >= 15) return 'Moderado';
    return 'Calmo';
  };

  if (loading && !weatherData) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">Carregando dashboard...</p>
        </div>
      </div>
    );
  }

  const metricCards = [
    {
      title: 'Temperatura',
      icon: Thermometer,
      iconColor: 'text-red-500',
      value: weatherData?.temp != null ? `${Math.round(weatherData.temp)}°C` : '--°C',
      subtitle: `Máx: ${weatherData?.temp_max != null ? Math.round(weatherData.temp_max) : '--'}° | Min: ${weatherData?.temp_min != null ? Math.round(weatherData.temp_min) : '--'}°`,
    },
    {
      title: 'Vento',
      icon: Wind,
      iconColor: 'text-emerald-500',
      value: weatherData?.wind?.speed != null ? `${Math.round(weatherData.wind.speed)} m/s` : '-- m/s',
      subtitle: `Rajadas: ${getWindLevel(weatherData?.wind?.gust)}`,
    },
    {
      title: 'Visibilidade',
      icon: Eye,
      iconColor: 'text-amber-500',
      value: weatherData?.visibility != null ? `${(weatherData.visibility / 1000).toFixed(1)} km` : '-- km',
      subtitle: 'Condições: Boas',
    },
    {
      title: 'Umidade',
      icon: Droplets,
      iconColor: 'text-blue-400',
      value: `${weatherData?.humidity ?? '--'}%`,
      subtitle: `Pressão: ${weatherData?.pressure ?? '--'} hPa`,
    },
  ];

  return (
    <div className="min-h-dvh bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary/10 rounded-xl flex items-center justify-center">
              <Cloud className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground leading-tight">Weather Dashboard</h1>
              <p className="text-xs text-muted-foreground">Monitoramento em tempo real</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Alternar tema"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-500/10 hover:bg-red-200 dark:hover:bg-red-500/20 border border-red-200 dark:border-red-500/20 transition-colors cursor-pointer"
            >
              <LogOut size={16} />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {error && (
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl text-destructive text-sm flex items-center gap-2">
            <span>{error}</span>
            <button onClick={() => fetchWeatherForCity(city)} className="ml-auto text-xs underline cursor-pointer">
              Tentar novamente
            </button>
          </div>
        )}

        {/* City search + location */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                type="text"
                placeholder="Buscar cidade... (ex: São Paulo, Tokyo, London)"
                className="pl-9 h-10 bg-background border-border text-foreground placeholder:text-muted-foreground"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={searching || !searchInput.trim()}
              className="h-10 bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            >
              {searching ? (
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              ) : (
                'Buscar'
              )}
            </Button>
          </form>

          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin size={14} className="text-primary" />
            <span className="text-sm font-medium text-foreground">{weatherData?.location || city}{weatherData?.country ? `, ${weatherData.country}` : ''}</span>
            {weatherData?.description && (
              <>
                <span className="text-border">|</span>
                <span className="text-sm capitalize">{weatherData.description}</span>
              </>
            )}
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metricCards.map((card) => (
            <Card key={card.title} className="bg-card border-border hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-muted-foreground text-xs font-medium uppercase tracking-wide">
                  {card.title}
                </CardTitle>
                <card.icon className={`h-4 w-4 ${card.iconColor}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl sm:text-3xl font-bold text-foreground tabular-nums">
                  {card.value}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Map + Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-foreground flex items-center gap-2 text-base font-semibold">
                <MapPin className="h-4 w-4 text-primary" />
                Mapa — {weatherData?.location || city}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl overflow-hidden border border-border min-h-[24rem]">
                <MapContainer
                  center={mapCenter}
                  zoom={13}
                  style={{ height: '100%', minHeight: '24rem' }}
                  scrollWheelZoom={false}
                  zoomControl={true}
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; OpenStreetMap contributors'
                  />
                  <MapUpdater center={mapCenter} />
                  <Marker position={mapCenter}>
                    <Popup>
                      <div className="text-center">
                        <p className="font-semibold">{weatherData?.location || 'Local'}</p>
                        <p className="text-sm capitalize">{weatherData?.description}</p>
                        <p className="text-sm">{weatherData?.temp != null ? `${Math.round(weatherData.temp)}°C` : '--'}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-foreground flex items-center gap-2 text-base font-semibold">
                <Zap className="h-4 w-4 text-amber-500" />
                Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {insights ? (
                <>
                  <div className="p-3 bg-muted/50 rounded-lg border border-border">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide mb-1.5">Análise IA</p>
                    <p className="text-foreground text-xs leading-relaxed">
                      {insights.aiInsight || 'Gerando análise...'}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {[
                      { label: 'Temp. Média', value: insights.avgTemp ? `${Math.round(insights.avgTemp)}°C` : '--', icon: Thermometer },
                      { label: 'Vento Máx.', value: insights.maxWindSpeed ? `${Math.round(insights.maxWindSpeed)} m/s` : '--', icon: Wind },
                      { label: 'Pressão', value: weatherData?.pressure ? `${weatherData.pressure} hPa` : '--', icon: Gauge },
                      { label: 'Registros', value: String(insights.totalRecords || 0), icon: Cloud },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border border-border">
                        <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-muted-foreground">{item.label}</p>
                          <p className="text-foreground font-semibold text-sm tabular-nums">{item.value}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center py-8">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <p className="text-muted-foreground text-xs">Carregando insights...</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Pokemons */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-foreground text-base font-semibold">
              Pokémons recomendados para este clima
              {weatherData?.description && (
                <span className="text-muted-foreground font-normal text-sm ml-2 capitalize">
                  ({weatherData.description})
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {pokemons.length > 0 ? (
                pokemons.map((pokemon) => (
                  <div
                    key={pokemon.id}
                    className="bg-muted/50 border border-border rounded-xl p-4 hover:shadow-md hover:border-primary/30 transition-all text-center cursor-pointer group"
                  >
                    {pokemon.image && (
                      <img
                        src={pokemon.image}
                        alt={pokemon.name}
                        className="w-16 h-16 mx-auto mb-2 object-contain group-hover:scale-105 transition-transform"
                        loading="lazy"
                      />
                    )}
                    <p className="text-foreground font-medium text-sm capitalize">{pokemon.name}</p>
                    <div className="flex flex-wrap gap-1 justify-center mt-2">
                      {pokemon.types?.slice(0, 2).map((type) => (
                        <span
                          key={type}
                          className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium"
                        >
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full flex items-center justify-center py-8">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <p className="text-muted-foreground text-sm">Carregando pokémons...</p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Export */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-foreground text-base font-semibold flex items-center gap-2">
              <Download className="h-4 w-4 text-primary" />
              Exportar Dados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 flex-wrap">
              <Button
                onClick={() => handleExport('csv')}
                className="bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
              >
                <Download size={16} />
                Exportar CSV
              </Button>
              <Button
                onClick={() => handleExport('xlsx')}
                className="bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
              >
                <Download size={16} />
                Exportar XLSX
              </Button>
              <Button
                onClick={() => fetchWeatherForCity(city)}
                variant="outline"
                className="border-border text-foreground hover:bg-muted cursor-pointer"
              >
                <RefreshCw size={16} />
                Atualizar
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
