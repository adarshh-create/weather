        const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1';
        const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1';
        const locationInput = document.getElementById('locationInput');
        const searchBtn = document.getElementById('searchBtn');
        const locationBtn = document.getElementById('locationBtn');
        const dropdown = document.getElementById('dropdown');
        const errorMessage = document.getElementById('errorMessage');
        const loadingMessage = document.getElementById('loadingMessage');
        const weatherContent = document.getElementById('weatherContent');
        const weatherEffects = document.getElementById('weatherEffects');
        const locationName = document.getElementById('locationName');
        const weatherDescription = document.getElementById('weatherDescription');
        const temperature = document.getElementById('temperature');
        const feelsLike = document.getElementById('feelsLike');
        const humidity = document.getElementById('humidity');
        const windSpeed = document.getElementById('windSpeed');
        const pressure = document.getElementById('pressure');
        const forecastGrid = document.getElementById('forecastGrid');
        const weatherEmoji = document.getElementById('weatherEmoji');

        let searchTimeout;
        let selectedIndex = -1;
        let currentSuggestions = [];

        const weatherCodes = {
            0: { description: 'Clear sky', emoji: '☀️', theme: 'sunny' },
            1: { description: 'Mainly clear', emoji: '🌤️', theme: 'clear' },
            2: { description: 'Partly cloudy', emoji: '⛅', theme: 'cloudy' },
            3: { description: 'Overcast', emoji: '☁️', theme: 'cloudy' },
            45: { description: 'Fog', emoji: '🌫️', theme: 'cloudy' },
            48: { description: 'Depositing rime fog', emoji: '🌫️', theme: 'cloudy' },
            51: { description: 'Light drizzle', emoji: '🌦️', theme: 'rainy' },
            53: { description: 'Moderate drizzle', emoji: '🌦️', theme: 'rainy' },
            55: { description: 'Dense drizzle', emoji: '🌧️', theme: 'rainy' },
            56: { description: 'Light freezing drizzle', emoji: '🌨️', theme: 'snowy' },
            57: { description: 'Dense freezing drizzle', emoji: '🌨️', theme: 'snowy' },
            61: { description: 'Slight rain', emoji: '🌦️', theme: 'rainy' },
            63: { description: 'Moderate rain', emoji: '🌧️', theme: 'rainy' },
            65: { description: 'Heavy rain', emoji: '⛈️', theme: 'rainy' },
            66: { description: 'Light freezing rain', emoji: '🌨️', theme: 'snowy' },
            67: { description: 'Heavy freezing rain', emoji: '🌨️', theme: 'snowy' },
            71: { description: 'Slight snow fall', emoji: '🌨️', theme: 'snowy' },
            73: { description: 'Moderate snow fall', emoji: '❄️', theme: 'snowy' },
            75: { description: 'Heavy snow fall', emoji: '❄️', theme: 'snowy' },
            77: { description: 'Snow grains', emoji: '🌨️', theme: 'snowy' },
            80: { description: 'Slight rain showers', emoji: '🌦️', theme: 'rainy' },
            81: { description: 'Moderate rain showers', emoji: '🌧️', theme: 'rainy' },
            82: { description: 'Violent rain showers', emoji: '⛈️', theme: 'stormy' },
            85: { description: 'Slight snow showers', emoji: '🌨️', theme: 'snowy' },
            86: { description: 'Heavy snow showers', emoji: '❄️', theme: 'snowy' },
            95: { description: 'Thunderstorm', emoji: '⛈️', theme: 'stormy' },
            96: { description: 'Thunderstorm with slight hail', emoji: '⛈️', theme: 'stormy' },
            99: { description: 'Thunderstorm with heavy hail', emoji: '⛈️', theme: 'stormy' }
        };

        document.addEventListener('DOMContentLoaded', function() {
            setupEventListeners();
            searchWeather('New York');
        });

        function setupEventListeners() {
            locationInput.addEventListener('input', handleSearchInput);
            locationInput.addEventListener('keydown', handleKeyDown);
            locationInput.addEventListener('focus', handleInputFocus);
            locationInput.addEventListener('blur', handleInputBlur);

            searchBtn.addEventListener('click', () => {
                const location = locationInput.value.trim();
                if (location) {
                    hideDropdown();
                    searchWeather(location);
                }
            });

            locationBtn.addEventListener('click', () => {
                hideDropdown();
                getCurrentLocationWeather();
            });

            document.addEventListener('click', (e) => {
                if (!e.target.closest('.search-box')) {
                    hideDropdown();
                }
            });
        }

        function handleSearchInput(e) {
            const query = e.target.value.trim();
            selectedIndex = -1;
            
            clearTimeout(searchTimeout);
            
            if (query.length < 2) {
                hideDropdown();
                return;
            }
            
            searchTimeout = setTimeout(() => {
                searchCities(query);
            }, 300);
        }

        function handleKeyDown(e) {
            const dropdownItems = dropdown.querySelectorAll('.dropdown-item');
            
            switch(e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    selectedIndex = Math.min(selectedIndex + 1, dropdownItems.length - 1);
                    updateSelectedItem();
                    break;
                    
                case 'ArrowUp':
                    e.preventDefault();
                    selectedIndex = Math.max(selectedIndex - 1, -1);
                    updateSelectedItem();
                    break;
                    
                case 'Enter':
                    e.preventDefault();
                    if (selectedIndex >= 0 && dropdownItems[selectedIndex]) {
                        selectSuggestion(currentSuggestions[selectedIndex]);
                    } else {
                        const location = locationInput.value.trim();
                        if (location) {
                            hideDropdown();
                            searchWeather(location);
                        }
                    }
                    break;
                    
                case 'Escape':
                    hideDropdown();
                    locationInput.blur();
                    break;
            }
        }

        function handleInputFocus() {
            const query = locationInput.value.trim();
            if (query.length >= 2) {
                searchCities(query);
            }
        }

        function handleInputBlur() {
            setTimeout(() => {
                if (!dropdown.matches(':hover')) {
                    hideDropdown();
                }
            }, 150);
        }

        async function searchCities(query) {
            try {
                const response = await fetch(
                    `${GEOCODING_API_URL}/search?name=${encodeURIComponent(query)}&count=10&language=en&format=json`
                );
                
                if (!response.ok) {
                    throw new Error(`Geocoding API Error: ${response.status}`);
                }
                
                const data = await response.json();
                const cities = data.results || [];
                showSuggestions(cities);
                
            } catch (error) {
                console.error('Error searching cities:', error);
            }
        }

        function showSuggestions(cities) {
            currentSuggestions = cities;
            
            if (cities.length === 0) {
                hideDropdown();
                return;
            }
            
            dropdown.innerHTML = '';
            
            cities.forEach((city, index) => {
                const item = document.createElement('div');
                item.className = 'dropdown-item';
                
                const countryFlag = getCountryFlag(city.country_code);
                
                item.innerHTML = `
                    <span class="location-icon">${countryFlag}</span>
                    <div class="location-details">
                        <div class="location-name">${city.name}</div>
                        <div class="location-country">${city.admin1 ? `${city.admin1}, ` : ''}${city.country}</div>
                    </div>
                `;
                
                item.addEventListener('click', () => selectSuggestion(city));
                item.addEventListener('mouseenter', () => {
                    selectedIndex = index;
                    updateSelectedItem();
                });
                
                dropdown.appendChild(item);
            });
            
            dropdown.classList.remove('hidden');
        }

        function getCountryFlag(countryCode) {
            const flags = {
                'US': '🇺🇸', 'GB': '🇬🇧', 'CA': '🇨🇦', 'AU': '🇦🇺', 'DE': '🇩🇪',
                'FR': '🇫🇷', 'IT': '🇮🇹', 'ES': '🇪🇸', 'JP': '🇯🇵', 'IN': '🇮🇳',
                'CN': '🇨🇳', 'BR': '🇧🇷', 'RU': '🇷🇺', 'KR': '🇰🇷', 'MX': '🇲🇽',
                'NL': '🇳🇱', 'SE': '🇸🇪', 'NO': '🇳🇴', 'DK': '🇩🇰', 'FI': '🇫🇮',
                'CH': '🇨🇭', 'AT': '🇦🇹', 'BE': '🇧🇪', 'PT': '🇵🇹', 'GR': '🇬🇷',
                'TR': '🇹🇷', 'PL': '🇵🇱', 'CZ': '🇨🇿', 'HU': '🇭🇺', 'RO': '🇷🇴'
            };
            return flags[countryCode] || '🌍';
        }

        function selectSuggestion(city) {
            locationInput.value = `${city.name}, ${city.country}`;
            hideDropdown();
            searchWeatherByCoords(city.latitude, city.longitude, `${city.name}, ${city.admin1 ? city.admin1 + ', ' : ''}${city.country}`);
        }

        function updateSelectedItem() {
            const items = dropdown.querySelectorAll('.dropdown-item');
            
            items.forEach((item, index) => {
                if (index === selectedIndex) {
                    item.style.background = 'rgba(116, 185, 255, 0.3)';
                    item.style.transform = 'translateX(5px)';
                } else {
                    item.style.background = '';
                    item.style.transform = '';
                }
            });
        }

        function hideDropdown() {
            dropdown.classList.add('hidden');
            dropdown.innerHTML = '';
            selectedIndex = -1;
            currentSuggestions = [];
        }

        function showLoading() {
            errorMessage.classList.add('hidden');
            weatherContent.classList.add('hidden');
            loadingMessage.classList.remove('hidden');
        }

        function hideLoading() {
            loadingMessage.classList.add('hidden');
        }

        function showError(message) {
            hideLoading();
            errorMessage.textContent = message;
            errorMessage.classList.remove('hidden');
            weatherContent.classList.add('hidden');
        }

        function showWeather() {
            hideLoading();
            errorMessage.classList.add('hidden');
            weatherContent.classList.remove('hidden');
        }

        async function searchWeather(location) {
            showLoading();
            
            try {
                const geoResponse = await fetch(
                    `${GEOCODING_API_URL}/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`
                );
                
                if (!geoResponse.ok) {
                    throw new Error('Location not found');
                }
                
                const geoData = await geoResponse.json();
                if (!geoData.results || geoData.results.length === 0) {
                    throw new Error('Location not found');
                }
                
                const city = geoData.results[0];
                const locationDisplayName = `${city.name}, ${city.admin1 ? city.admin1 + ', ' : ''}${city.country}`;
                
                await searchWeatherByCoords(city.latitude, city.longitude, locationDisplayName);
                
            } catch (error) {
                console.error('Error fetching weather data:', error);
                showError(`Unable to fetch weather data for "${location}". Please try a different location.`);
            }
        }

        async function searchWeatherByCoords(lat, lon, locationDisplayName) {
            try {
                const weatherParams = new URLSearchParams({
                    latitude: lat.toString(),
                    longitude: lon.toString(),
                    current: [
                        'temperature_2m',
                        'relative_humidity_2m',
                        'apparent_temperature',
                        'is_day',
                        'precipitation',
                        'weather_code',
                        'cloud_cover',
                        'pressure_msl',
                        'surface_pressure',
                        'wind_speed_10m',
                        'wind_direction_10m',
                        'wind_gusts_10m'
                    ].join(','),
                    daily: [
                        'weather_code',
                        'temperature_2m_max',
                        'temperature_2m_min',
                        'apparent_temperature_max',
                        'apparent_temperature_min',
                        'precipitation_sum',
                        'wind_speed_10m_max',
                        'wind_gusts_10m_max'
                    ].join(','),
                    timezone: 'auto',
                    forecast_days: 7
                });
                
                const weatherResponse = await fetch(`${OPEN_METEO_BASE_URL}/forecast?${weatherParams}`);
                
                if (!weatherResponse.ok) {
                    throw new Error(`Weather API Error: ${weatherResponse.status}`);
                }
                
                const weatherData = await weatherResponse.json();
                
                displayWeatherData(weatherData, locationDisplayName);
                
                const weatherCode = weatherData.current.weather_code;
                const weatherInfo = weatherCodes[weatherCode] || weatherCodes[0];
                applyWeatherTheme(weatherInfo.theme, weatherData.current.temperature_2m);
                
                displayForecastData(weatherData.daily);
                showWeather();
                
            } catch (error) {
                console.error('Error fetching weather data:', error);
                showError('Unable to fetch weather data. Please try again.');
            }
        }

        async function getCurrentLocationWeather() {
            if (!navigator.geolocation) {
                showError('Geolocation is not supported by this browser.');
                return;
            }

            showLoading();

            navigator.geolocation.getCurrentPosition(
                async (position) => {
                    const { latitude, longitude } = position.coords;
                    try {
                        const geoResponse = await fetch(
                            `${GEOCODING_API_URL}/search?latitude=${latitude}&longitude=${longitude}&count=1&language=en&format=json`
                        );
                        
                        let locationDisplayName = 'Current Location';
                        if (geoResponse.ok) {
                            const geoData = await geoResponse.json();
                            if (geoData.results && geoData.results.length > 0) {
                                const city = geoData.results[0];
                                locationDisplayName = `${city.name}, ${city.admin1 ? city.admin1 + ', ' : ''}${city.country}`;
                            }
                        }
                        
                        await searchWeatherByCoords(latitude, longitude, locationDisplayName);
                        
                    } catch (error) {
                        console.error('Error getting location weather:', error);
                        showError('Unable to fetch weather for your location.');
                    }
                },
                (error) => {
                    let message = 'Unable to retrieve your location. ';
                    switch(error.code) {
                        case error.PERMISSION_DENIED:
                            message += 'Please allow location access.';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            message += 'Location information is unavailable.';
                            break;
                        case error.TIMEOUT:
                            message += 'Location request timed out.';
                            break;
                        default:
                            message += 'An unknown error occurred.';
                            break;
                    }
                    showError(message);
                }
            );
        }

        function displayWeatherData(data, locationDisplayName) {
            const current = data.current;
            const weatherCode = current.weather_code;
            const weatherInfo = weatherCodes[weatherCode] || weatherCodes[0];
            
            locationName.textContent = locationDisplayName;
            weatherDescription.textContent = weatherInfo.description;
            temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
            feelsLike.textContent = `${Math.round(current.apparent_temperature)}°C`;
            humidity.textContent = `${current.relative_humidity_2m}%`;
            windSpeed.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
            pressure.textContent = `${Math.round(current.pressure_msl)} hPa`;
            
            weatherEmoji.textContent = weatherInfo.emoji;
        }

        function displayForecastData(dailyData) {
            forecastGrid.innerHTML = '';
            
            const days = ['Today', 'Tomorrow', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            
            for (let i = 1; i <= 5; i++) {
                if (i >= dailyData.time.length) break;
                
                const forecastItem = document.createElement('div');
                forecastItem.className = 'forecast-item';
                forecastItem.style.animationDelay = `${(i-1) * 0.1}s`;
                
                const date = new Date(dailyData.time[i]);
                const dayName = days[i] || date.toLocaleDateString('en-US', { weekday: 'short' });
                const weatherCode = dailyData.weather_code[i];
                const weatherInfo = weatherCodes[weatherCode] || weatherCodes[0];
                
                forecastItem.innerHTML = `
                    <div style="font-size: 2em; margin-bottom: 10px;">${weatherInfo.emoji}</div>
                    <div class="forecast-day">${dayName}</div>
                    <div class="forecast-temp">${Math.round(dailyData.temperature_2m_max[i])}°/${Math.round(dailyData.temperature_2m_min[i])}°C</div>
                    <div class="forecast-desc">${weatherInfo.description}</div>
                `;
                
                forecastGrid.appendChild(forecastItem);
            }
        }

        function applyWeatherTheme(theme, temp) {
            const body = document.body;
            
            body.className = '';
            body.classList.add(theme);
            
            const hour = new Date().getHours();
            if (hour < 6 || hour > 18) {
                if (theme !== 'sunny' && theme !== 'clear') {
                    body.classList.remove(theme);
                    body.classList.add('night');
                }
            }
            
            adjustTemperatureColors(temp);
            createWeatherEffects(theme);
        }

        function adjustTemperatureColors(temp) {
            const cards = document.querySelectorAll('.weather-card, .detail-item, .forecast-item');
            
            if (temp > 30) {
                cards.forEach(card => {
                    card.style.backgroundColor = 'rgba(255, 100, 50, 0.15)';
                    card.style.borderColor = 'rgba(255, 150, 100, 0.3)';
                });
            } else if (temp < 0) {
                cards.forEach(card => {
                    card.style.backgroundColor = 'rgba(100, 150, 255, 0.15)';
                    card.style.borderColor = 'rgba(150, 200, 255, 0.3)';
                });
            } else {
                cards.forEach(card => {
                    card.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
                    card.style.borderColor = 'rgba(255, 255, 255, 0.3)';
                });
            }
        }

        function createWeatherEffects(theme) {
            if (!weatherEffects) return;
            
            weatherEffects.innerHTML = '';
            
            switch(theme) {
                case 'rainy':
                    createRainEffect();
                    break;
                case 'snowy':
                    createSnowEffect();
                    break;
                case 'stormy':
                    createStormEffect();
                    break;
                case 'sunny':
                case 'clear':
                    createSunEffect();
                    break;
                case 'cloudy':
                    createCloudEffect();
                    break;
            }
        }

        function createRainEffect() {
            for (let i = 0; i < 50; i++) {
                const drop = document.createElement('div');
                drop.style.cssText = `
                    position: absolute;
                    width: 2px;
                    height: 20px;
                    background: linear-gradient(to bottom, transparent, rgba(255,255,255,0.8));
                    left: ${Math.random() * 100}%;
                    animation: rain-fall ${Math.random() * 0.5 + 0.5}s linear infinite;
                    animation-delay: ${Math.random() * 2}s;
                    top: -20px;
                `;
                weatherEffects.appendChild(drop);
            }
        }

        function createSnowEffect() {
            const snowflakes = ['❄', '❅', '❆'];
            for (let i = 0; i < 30; i++) {
                const flake = document.createElement('div');
                flake.textContent = snowflakes[Math.floor(Math.random() * snowflakes.length)];
                flake.style.cssText = `
                    position: absolute;
                    color: white;
                    user-select: none;
                    pointer-events: none;
                    left: ${Math.random() * 100}%;
                    font-size: ${Math.random() * 10 + 10}px;
                    animation: snow-fall ${Math.random() * 3 + 2}s linear infinite;
                    animation-delay: ${Math.random() * 2}s;
                    top: -30px;
                `;
                weatherEffects.appendChild(flake);
            }
        }

        function createStormEffect() {
            createRainEffect();
            
            const lightning = document.createElement('div');
            lightning.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(255, 255, 255, 0.1);
                animation: lightning 4s infinite;
                pointer-events: none;
            `;
            weatherEffects.appendChild(lightning);
        }

        function createSunEffect() {
            const sunRays = document.createElement('div');
            sunRays.style.cssText = `
                position: absolute;
                top: 10%;
                right: 10%;
                width: 100px;
                height: 100px;
                border-radius: 50%;
                background: radial-gradient(circle, rgba(255,255,0,0.3), transparent);
                animation: sun-rays 8s linear infinite;
                pointer-events: none;
            `;
            weatherEffects.appendChild(sunRays);
        }

        function createCloudEffect() {
            for (let i = 0; i < 3; i++) {
                const cloud = document.createElement('div');
                cloud.style.cssText = `
                    position: absolute;
                    width: ${Math.random() * 100 + 80}px;
                    height: ${Math.random() * 50 + 40}px;
                    background: rgba(255, 255, 255, 0.3);
                    border-radius: 50px;
                    top: ${Math.random() * 30 + 10}%;
                    left: -100px;
                    animation: cloud-move ${Math.random() * 10 + 15}s linear infinite;
                    animation-delay: ${Math.random() * 5}s;
                    pointer-events: none;
                `;
                weatherEffects.appendChild(cloud);
            }
        }