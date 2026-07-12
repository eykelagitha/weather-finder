# 🌤️ WeatherFinder

Aplikasi cuaca real-time dengan React Native & Expo. Menampilkan informasi cuaca terkini dengan antarmuka yang user-friendly.

## ✨ Fitur

### Level 1 - Core Features
- TextInput dengan debounce 500ms
- 2-step API fetch (Geocoding → Forecast)
- 4 kondisi UI (Empty, Loading, Error, Success)
- WMO Weather Code mapping (23+ kode cuaca)
- Cleanup dengan AbortController

### Level 2 - Advanced Features
- 💨 Arah dan kecepatan angin
- 🌙 Indikator siang/malam
- 🌡️ Suhu min/max harian
- 📋 Riwayat pencarian (5 kota terakhir)
- 🔄 Tombol refresh
- 🎨 Background dinamis sesuai cuaca

### Level 3 - Bonus
- Multi-city display (3 kota)
- AsyncStorage favorites (persistent)
- Pull-to-refresh gesture
- Animasi fade-in

## 🚀 Quick Start

### Requirements
- Node.js & npm
- Expo Go (di HP)
- WiFi connection

### Installation
```bash
# Clone atau download project
cd weather-finder

# Install dependencies
npm install

# Start Expo
npm start
```

### Run di Expo Go
1. Download **Expo Go** (App Store / Google Play)
2. Scan QR code dari terminal
3. App akan load otomatis

## 🧪 Testing

### Core Features
- Empty state saat app dibuka
- Loading spinner saat fetch API
- Success card dengan semua data
- Error message untuk kota invalid

### Advanced Features
- Arah angin (Utara/Timur/dll)
- Siang/malam indicator
- Temperature range
- History chips (clickable)
- Refresh button
- Dynamic colors

### Bonus
- 3 kota sekaligus
- Favorite dengan ❤️ button
- Pull-to-refresh
- Smooth animations

## 🛠️ Tech Stack

- **React Native** 0.76.0
- **Expo** 56
- **AsyncStorage** 1.23.1
- **Open-Meteo API** (Weather data)

## 📡 API

Menggunakan Open-Meteo API (gratis, tanpa API key):

1. **Geocoding API** - Konversi nama kota ke koordinat
   ```
   GET https://geocoding-api.open-meteo.com/v1/search
   ```

2. **Forecast API** - Ambil data cuaca
   ```
   GET https://api.open-meteo.com/v1/forecast
   ```

## 📁 Project Structure

```
WeatherFinder-Misi10/
├── App.js              # Main component
├── app.json            # Expo config
├── package.json        # Dependencies
├── README.md           # This file
└── .gitignore
```

## 📸 Screenshots

| Empty State | Loading State |
|:-----------:|:-------------:|
| <img src="./screenshot/1_empty.jpeg" alt="Empty State" width="320"/> | <img src="./screenshot/2_loading.jpeg" alt="Loading State" width="320"/> |

| Success State | Error State |
|:-------------:|:-----------:|
| <img src="./screenshot/3_success.jpeg" alt="Success State" width="320"/> | <img src="./screenshot/4_error.jpeg" alt="Error State" width="320"/> |


## 🐛 Troubleshooting

**Error: Cannot find module**
```bash
npm cache clean --force
npm install
```

**Error: AsyncStorage undefined**
```bash
npm install @react-native-async-storage/async-storage
```

**Error: Too many API calls**
- Verifikasi debounce 500ms di `handleSearch()`
- Check Network tab: harusnya ≤2 requests per pencarian


## 📝 Notes

- ✅ Tested di Snack Expo
- ✅ No errors di VSCode
- ✅ Compatible SDK 56
- ✅ Production ready

## 📚 References

- [React Native Docs](https://reactnative.dev/)
- [Expo Docs](https://docs.expo.dev/)
- [Open-Meteo API](https://open-meteo.com/en/docs)
- [AsyncStorage](https://react-native-async-storage.github.io/async-storage/)

## 👨‍💻 Author

**Eykel Agitha Kembaren**
- ID: 243303621275
- University: Universitas Prima Indonesia (UNPRI)
- Program: Information Systems
- Mata Kuliah: Praktikum Pemrograman Mobile (React Native) 

## 📄 License

MIT

---

**Links:**
**[[GitHub](https://github.com/eykelagitha/weather-finder.git)]**
**[[Expo Snack](https://snack.expo.dev/@eykel21/weatherfinder)]**