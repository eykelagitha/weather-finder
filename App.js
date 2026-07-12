import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Animated,
  StyleSheet,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// WMO Weather Code Mapping
const WMO_CODES = {
  0: { label: 'Cerah', emoji: '☀️' },
  1: { label: 'Cerah', emoji: '☀️' },
  2: { label: 'Berawan Sebagian', emoji: '⛅' },
  3: { label: 'Berawan', emoji: '☁️' },
  45: { label: 'Berkabut', emoji: '🌫️' },
  48: { label: 'Berkabut (Embun Beku)', emoji: '❄️' },
  51: { label: 'Hujan Ringan', emoji: '🌧️' },
  53: { label: 'Hujan Sedang', emoji: '🌧️' },
  55: { label: 'Hujan Lebat', emoji: '⛈️' },
  61: { label: 'Hujan Ringan', emoji: '🌧️' },
  63: { label: 'Hujan Sedang', emoji: '🌧️' },
  65: { label: 'Hujan Lebat', emoji: '⛈️' },
  71: { label: 'Salju Ringan', emoji: '🌨️' },
  73: { label: 'Salju Sedang', emoji: '🌨️' },
  75: { label: 'Salju Lebat', emoji: '❄️' },
  80: { label: 'Hujan Ringan', emoji: '🌧️' },
  81: { label: 'Hujan Sedang', emoji: '🌧️' },
  82: { label: 'Hujan Lebat', emoji: '⛈️' },
  85: { label: 'Salju Ringan', emoji: '🌨️' },
  86: { label: 'Salju Lebat', emoji: '❄️' },
  95: { label: 'Badai', emoji: '⛈️' },
  96: { label: 'Badai (Hujan Es)', emoji: '⛈️' },
  99: { label: 'Badai (Hujan Es Lebat)', emoji: '⛈️' },
};

// Mapping derajat angin ke arah mata angin
const getWindDirection = (degrees) => {
  const directions = ['U', 'UTL', 'TL', 'TLT', 'T', 'TBT', 'BD', 'BDL'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
};

// Mendapatkan warna background berdasarkan kondisi cuaca
const getBackgroundColor = (weatherCode, isDay) => {
  if (weatherCode === 0 || weatherCode === 1) {
    return isDay ? '#87CEEB' : '#001a4d'; // Cerah: biru terang atau malam gelap
  }
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(weatherCode)) {
    return '#4a5568'; // Hujan: abu
  }
  if ([71, 73, 75, 85, 86].includes(weatherCode)) {
    return '#e0f4ff'; // Salju: biru pucat
  }
  if ([45, 48].includes(weatherCode)) {
    return '#9ca3af'; // Kabut: abu muda
  }
  if ([95, 96, 99].includes(weatherCode)) {
    return '#1f2937'; // Badai: gelap
  }
  return isDay ? '#87CEEB' : '#1a1a2e'; // Default
};

export default function App() {
  const [searchInput, setSearchInput] = useState('');
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchHistory, setSearchHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const abortControllerRef = useRef(null);
  const debounceRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Load favorites dari AsyncStorage
  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const stored = await AsyncStorage.getItem('weatherFavorites');
      if (stored) setFavorites(JSON.parse(stored));
    } catch (err) {
      console.error('Error loading favorites:', err);
    }
  };

  const saveFavorites = async (newFavorites) => {
    try {
      await AsyncStorage.setItem('weatherFavorites', JSON.stringify(newFavorites));
    } catch (err) {
      console.error('Error saving favorites:', err);
    }
  };

  const toggleFavorite = (city) => {
    const isFavorited = favorites.some(fav => fav.name === city.name);
    let updated;
    if (isFavorited) {
      updated = favorites.filter(fav => fav.name !== city.name);
    } else {
      updated = [...favorites, city];
    }
    setFavorites(updated);
    saveFavorites(updated);
  };

  const isFavorited = (cityName) => {
    return favorites.some(fav => fav.name === cityName);
  };

  // Debounce search + Update search history
  const handleSearch = (text) => {
    setSearchInput(text);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (!text.trim()) {
      setCities([]);
      setError('');
      return;
    }

    debounceRef.current = setTimeout(() => {
      fetchWeather(text);
    }, 500);
  };

  // Fetch Geocoding + Forecast (2 langkah)
  const fetchWeather = async (cityName) => {
    try {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      setLoading(true);
      setError('');

      // Step 1: Geocoding
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          cityName
        )}&count=5&language=id`,
        { signal: abortControllerRef.current.signal }
      );

      if (!geoResponse.ok) throw new Error('Geocoding failed');
      const geoData = await geoResponse.json();

      if (!geoData.results || geoData.results.length === 0) {
        setError('Kota tidak ditemukan. Coba nama lain!');
        setCities([]);
        setLoading(false);
        return;
      }

      // Step 2: Fetch forecast untuk setiap kota (max 3)
      const forecastPromises = geoData.results.slice(0, 3).map(result =>
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${result.latitude}&longitude=${result.longitude}&current_weather=true&daily=temperature_2m_max,temperature_2m_min&timezone=auto&is_day=true`,
          { signal: abortControllerRef.current.signal }
        )
          .then(res => res.json())
          .then(data => ({
            name: result.name,
            country: result.country,
            latitude: result.latitude,
            longitude: result.longitude,
            current_weather: data.current_weather,
            daily: data.daily,
            timezone: data.timezone,
          }))
      );

      const weatherData = await Promise.all(forecastPromises);
      setCities(weatherData);

      // Update search history (max 5)
      const updated = [
        cityName,
        ...searchHistory.filter(c => c !== cityName),
      ].slice(0, 5);
      setSearchHistory(updated);

      // Animate appearance
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(`Error: ${err.message}`);
        setCities([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    if (searchInput.trim()) {
      fetchWeather(searchInput).finally(() => setRefreshing(false));
    } else {
      setRefreshing(false);
    }
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  const renderWeatherCard = (city, index) => {
    const weather = city.current_weather;
    const weatherInfo = WMO_CODES[weather.weathercode] || {
      label: 'Tidak Terdefinisi',
      emoji: '❓',
    };
    const windDir = getWindDirection(weather.winddirection);
    const bgColor = getBackgroundColor(weather.weathercode, weather.is_day);
    const tempMax = city.daily?.temperature_2m_max?.[0];
    const tempMin = city.daily?.temperature_2m_min?.[0];
    const isFav = isFavorited(city.name);

    return (
      <Animated.View
        key={index}
        style={[
          styles.card,
          { opacity: fadeAnim, backgroundColor: bgColor },
        ]}
      >
        {/* Header dengan nama kota & favorit button */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cityName}>
              {city.name}, {city.country}
            </Text>
            <Text style={styles.timezone}>{city.timezone}</Text>
          </View>
          <TouchableOpacity
            onPress={() => toggleFavorite(city)}
            style={styles.favButton}
          >
            <Text style={styles.favEmoji}>{isFav ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        </View>

        {/* Kondisi cuaca utama */}
        <View style={styles.weatherMain}>
          <Text style={styles.emoji}>{weatherInfo.emoji}</Text>
          <View style={styles.tempSection}>
            <Text style={styles.temp}>{Math.round(weather.temperature)}°C</Text>
            <Text style={styles.condition}>{weatherInfo.label}</Text>
          </View>
        </View>

        {/* Detail cuaca: angin, min/max, siang/malam */}
        <View style={styles.detailRow}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>💨 Angin</Text>
            <Text style={styles.detailValue}>
              {Math.round(weather.windspeed)} km/h ({windDir})
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>🌡️ Min/Max</Text>
            <Text style={styles.detailValue}>
              {Math.round(tempMin)}°C / {Math.round(tempMax)}°C
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>
              {weather.is_day ? '☀️ Siang' : '🌙 Malam'}
            </Text>
            <Text style={styles.detailValue}>
              {weather.is_day ? 'Terang' : 'Gelap'}
            </Text>
          </View>
        </View>
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchSection}>
        <TextInput
          style={styles.input}
          placeholder="Cari kota... (misal: Jakarta)"
          value={searchInput}
          onChangeText={handleSearch}
          placeholderTextColor="#888"
        />
      </View>

      {/* Riwayat pencarian */}
      {searchHistory.length > 0 && (
        <View style={styles.historySection}>
          <Text style={styles.historyTitle}>📋 Riwayat Pencarian:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {searchHistory.map((city, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.historyChip}
                onPress={() => handleSearch(city)}
              >
                <Text style={styles.historyChipText}>{city}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Favorite cities */}
      {favorites.length > 0 && (
        <View style={styles.favSection}>
          <Text style={styles.favTitle}>⭐ Kota Favorit:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {favorites.map((city, idx) => (
              <TouchableOpacity
                key={idx}
                style={styles.favChip}
                onPress={() => setSearchInput(city.name)}
              >
                <Text style={styles.favChipText}>{city.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Refresh Button */}
      {searchInput.trim() && !loading && (
        <TouchableOpacity style={styles.refreshButton} onPress={handleRefresh}>
          <Text style={styles.refreshButtonText}>🔄 Refresh</Text>
        </TouchableOpacity>
      )}

      {/* Status: Kosong, Loading, Error, Sukses */}
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {!searchInput.trim() && cities.length === 0 && !error && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🌍</Text>
            <Text style={styles.emptyText}>Cari kota untuk melihat cuacanya</Text>
            <Text style={styles.emptySubtext}>
              Contoh: Jakarta, Surabaya, Bandung...
            </Text>
          </View>
        )}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#007AFF" />
            <Text style={styles.loadingText}>Sedang mencari...</Text>
          </View>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorEmoji}>⚠️</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {cities.length > 0 && (
          <View>
            {cities.map((city, idx) => renderWeatherCard(city, idx))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: 40,
  },
  searchSection: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    borderColor: '#ddd',
    borderWidth: 1,
  },
  historySection: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  historyChip: {
    backgroundColor: '#E3F2FD',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  historyChipText: {
    fontSize: 13,
    color: '#1976D2',
    fontWeight: '500',
  },
  favSection: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  favTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  favChip: {
    backgroundColor: '#FFF3E0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  favChipText: {
    fontSize: 13,
    color: '#F57C00',
    fontWeight: '500',
  },
  refreshButton: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#87CEEB',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cityName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  timezone: {
    fontSize: 12,
    color: '#ffffffaa',
    marginTop: 2,
  },
  favButton: {
    padding: 8,
  },
  favEmoji: {
    fontSize: 24,
  },
  weatherMain: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  emoji: {
    fontSize: 64,
    marginRight: 16,
  },
  tempSection: {
    flex: 1,
  },
  temp: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
  },
  condition: {
    fontSize: 16,
    color: '#ffffffdd',
    marginTop: 4,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 10,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#ffffffaa',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    backgroundColor: '#FFEBEE',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  errorEmoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#C62828',
    fontWeight: '500',
    textAlign: 'center',
  },
});