const weekdays = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
let currentCity = null;
let favorites = JSON.parse(localStorage.getItem('weatherFavorites')) || [];

async function getCoordinates(city) {
    try {
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=de&format=json`);
        const data = await response.json();
        
        if (!data.results || data.results.length === 0) {
            return null;
        }
        
        const result = data.results[0];
        return {
            latitude: result.latitude,
            longitude: result.longitude,
            city: result.name,
            country: result.country
        };
    } catch (error) {
        console.error('Fehler bei der Geo-Suche:', error);
        return null;
    }
}

async function getWeather(latitude, longitude, city, country) {
    try {
        const response = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&temperature_unit=celsius&weather_code=wmo&timezone=auto&forecast_days=1`
        );
        const data = await response.json();
        
        if (!data.current) {
            return null;
        }
        
        const current = data.current;
        const now = new Date();
        const weekday = weekdays[now.getDay()];
        
        return {
            city: city,
            country: country,
            temperature: Math.round(current.temperature_2m),
            apparent_temperature: Math.round(current.apparent_temperature),
            humidity: current.relative_humidity_2m,
            wind_speed: Math.round(current.wind_speed_10m * 10) / 10,
            weather_code: current.weather_code,
            description: getWeatherDescription(current.weather_code),
            weekday: weekday,
            date: now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
        };
    } catch (error) {
        console.error('Fehler beim Abrufen des Wetters:', error);
        return null;
    }
}

function getWeatherDescription(code) {
    const descriptions = {
        0: 'Klarer Himmel',
        1: 'Hauptsächlich klar',
        2: 'Teilweise bewölkt',
        3: 'Bewölkt',
        45: 'Nebel',
        48: 'Gefriernebel',
        51: 'Leichte Nieselregenschauer',
        53: 'Mäßige Nieselregenschauer',
        55: 'Dichter Nieselregen',
        61: 'Schwacher Regen',
        63: 'Mäßiger Regen',
        65: 'Starker Regen',
        71: 'Schwacher Schneefall',
        73: 'Mäßiger Schneefall',
        75: 'Starker Schneefall',
        77: 'Schneeregen',
        80: 'Schwache Regenschauer',
        81: 'Mäßige Regenschauer',
        82: 'Heftige Regenschauer',
        85: 'Schwache Schneeschauer',
        86: 'Heftige Schneeschauer',
        95: 'Gewitter',
        96: 'Gewitter mit Hagel',
        99: 'Gewitter mit Hagel'
    };
    return descriptions[code] || 'Unbekannt';
}

async function searchWeather() {
    const city = document.getElementById('cityInput').value.trim();
    if (!city) {
        showError('Bitte geben Sie einen Stadt-Namen ein!');
        return;
    }
    
    showLoading();
    
    const coords = await getCoordinates(city);
    if (!coords) {
        showError(`Stadt "${city}" nicht gefunden. Versuchen Sie es mit einem anderen Namen!`);
        return;
    }
    
    const weather = await getWeather(coords.latitude, coords.longitude, coords.city, coords.country);
    if (!weather) {
        showError('Fehler beim Abrufen der Wetterdaten. Bitte versuchen Sie es später erneut!');
        return;
    }
    
    displayWeather(weather);
}

function showLoading() {
    document.getElementById('weatherInfo').innerHTML = '<p class="loading">⏳ Lädt...</p>';
}

function showError(message) {
    document.getElementById('weatherInfo').innerHTML = `<div class="error">❌ ${message}</div>`;
}

function displayWeather(weather) {
    currentCity = weather.city;
    const isFavorite = favorites.includes(weather.city);
    const heartIcon = isFavorite ? '❤️' : '🤍';
    
    const html = `
        <button class="add-favorite-btn ${isFavorite ? 'active' : ''}" onclick="toggleFavorite('${weather.city}')" title="Zu Favoriten hinzufügen">${heartIcon}</button>
        <div class="city-info">
            <div class="city-name">${weather.city}, ${weather.country}</div>
            <div class="weekday">📅 ${weather.weekday}, ${weather.date}</div>
        </div>
        
        <div class="temperature-section">
            <div class="description">🌤️ ${weather.description}</div>
            <div class="temperature">${weather.temperature}°C</div>
            <div style="font-size: 14px; color: #999;">Gefühlte Temperatur: ${weather.apparent_temperature}°C</div>
        </div>
        
        <div class="weather-details">
            <div class="detail-item">
                <div class="detail-label">💨 Wind</div>
                <div class="detail-value">${weather.wind_speed} km/h</div>
            </div>
            <div class="detail-item">
                <div class="detail-label">💧 Luftfeuchtigkeit</div>
                <div class="detail-value">${weather.humidity}%</div>
            </div>
        </div>
    `;
    document.getElementById('weatherInfo').innerHTML = html;
}

// Event Listeners und Favoriten-Funktionen
function toggleFavorite(city) {
    const index = favorites.indexOf(city);
    if (index > -1) {
        favorites.splice(index, 1);
    } else {
        favorites.push(city);
    }
    localStorage.setItem('weatherFavorites', JSON.stringify(favorites));
    displayFavorites();
    
    if (currentCity === city) {
        const isFav = favorites.includes(city);
        const btn = document.querySelector('.add-favorite-btn');
        if (btn) {
            btn.textContent = isFav ? '❤️' : '🤍';
            btn.classList.toggle('active', isFav);
        }
    }
}

function displayFavorites() {
    const favoritesList = document.getElementById('favoritesList');
    const section = document.getElementById('favoritesSection');
    
    if (favorites.length === 0) {
        favoritesList.innerHTML = '<p style="color: #ccc; font-size: 14px;">Keine Favoriten hinzugefügt</p>';
        section.style.display = 'none';
        return;
    }
    
    section.style.display = 'block';
    favoritesList.innerHTML = favorites.map(city => `
        <button class="favorite-btn" onclick="loadFavorite('${city}')">
            <span>❤️ ${city}</span>
        </button>
    `).join('');
}

async function loadFavorite(city) {
    document.getElementById('cityInput').value = city;
    searchWeather();
}

document.getElementById('cityInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchWeather();
});

// Initial message
window.addEventListener('load', () => {
    displayFavorites();
    document.getElementById('weatherInfo').innerHTML = '<p>Stadt eingeben um Wetter anzuzeigen 🌍</p>';
});
