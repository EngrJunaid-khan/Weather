// API Configuration
const API_KEY = 'your_api_key_here'; // Replace with your OpenWeatherMap API key
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// Global variables
let currentUnit = 'metric';
let lastSearchedCity = 'London';
let currentWeatherData = null;

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const locationBtn = document.getElementById('locationBtn');
const currentWeather = document.getElementById('currentWeather');
const forecastContainer = document.getElementById('forecastContainer');
const loadingCurrent = document.getElementById('loadingCurrent');
const loadingForecast = document.getElementById('loadingForecast');
const errorCurrent = document.getElementById('errorCurrent');
const errorForecast = document.getElementById('errorForecast');
const errorMessage = document.getElementById('errorMessage');
const unitBtns = document.querySelectorAll('.unit-btn');
const apiStatus = document.getElementById('apiStatus');

// Weather data elements
const cityName = document.getElementById('cityName');
const country = document.getElementById('country');
const currentDate = document.getElementById('currentDate');
const currentTemp = document.getElementById('currentTemp');
const feelsLikeTemp = document.getElementById('feelsLikeTemp');
const weatherIcon = document.getElementById('weatherIcon');
const weatherDescription = document.getElementById('weatherDescription');
const windSpeed = document.getElementById('windSpeed');
const humidity = document.getElementById('humidity');
const pressure = document.getElementById('pressure');
const visibility = document.getElementById('visibility');
const sunriseTime = document.getElementById('sunriseTime');
const sunsetTime = document.getElementById('sunsetTime');
const uvIndex = document.getElementById('uvIndex');
const cloudiness = document.getElementById('cloudiness');

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    init();
});

function init() {
    // Set current date
    updateCurrentDate();
    
    // Check if API key is provided
    if (API_KEY === 'your_api_key_here') {
        showError('Please add your OpenWeatherMap API key to the script.js file');
        apiStatus.textContent = 'API Key Required - Get one from OpenWeatherMap';
        apiStatus.style.color = '#ef4444';
        return;
    }
    
    // Load default city weather
    getWeatherData(lastSearchedCity);
    
    // Event listeners
    searchBtn.addEventListener('click', handleSearch);
    locationBtn.addEventListener('click', handleLocation);
    
    cityInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') handleSearch();
    });
    
    unitBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            unitBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentUnit = this.getAttribute('data-unit');
            
            // Refresh data with new units
            if (currentWeatherData) {
                displayWeatherData(currentWeatherData);
            } else {
                getWeatherData(lastSearchedCity);
            }
        });
    });
    
    // Update API status
    apiStatus.textContent = 'Using OpenWeatherMap API - Live Data';
    apiStatus.style.color = '#4ade80';
}

// Handle city search
function handleSearch() {
    const city = cityInput.value.trim();
    if (city) {
        lastSearchedCity = city;
        getWeatherData(city);
        cityInput.value = '';
    }
}

// Handle current location
function handleLocation() {
    if (navigator.geolocation) {
        showLoading();
        navigator.geolocation.getCurrentPosition(
            position => {
                const { latitude, longitude } = position.coords;
                getWeatherByCoords(latitude, longitude);
            },
            error => {
                hideLoading();
                showError('Unable to retrieve your location. Please enter a city name manually.');
                console.error('Geolocation error:', error);
            }
        );
    } else {
        showError('Geolocation is not supported by your browser. Please enter a city name manually.');
    }
}

// Get weather data by city name
async function getWeatherData(city) {
    showLoading();
    
    try {
        // Get current weather
        const currentResponse = await fetch(
            `${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=${currentUnit}`
        );
        
        if (!currentResponse.ok) {
            throw new Error(`City not found: ${city}`);
        }
        
        const currentData = await currentResponse.json();
        
        // Get forecast data
        const forecastResponse = await fetch(
            `${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=${currentUnit}`
        );
        
        if (!forecastResponse.ok) {
            throw new Error('Unable to fetch forecast data');
        }
        
        const forecastData = await forecastResponse.json();
        
        // Process and display data
        const processedData = processWeatherData(currentData, forecastData);
        currentWeatherData = processedData;
        displayWeatherData(processedData);
        hideLoading();
        
    } catch (error) {
        console.error('Error fetching weather data:', error);
        showError(error.message);
        hideLoading();
    }
}

// Get weather data by coordinates
async function getWeatherByCoords(lat, lon) {
    showLoading();
    
    try {
        // Get current weather
        const currentResponse = await fetch(
            `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`
        );
        
        if (!currentResponse.ok) {
            throw new Error('Unable to fetch weather data for your location');
        }
        
        const currentData = await currentResponse.json();
        
        // Get forecast data
        const forecastResponse = await fetch(
            `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${currentUnit}`
        );
        
        if (!forecastResponse.ok) {
            throw new Error('Unable to fetch forecast data for your location');
        }
        
        const forecastData = await forecastResponse.json();
        
        // Process and display data
        const processedData = processWeatherData(currentData, forecastData);
        currentWeatherData = processedData;
        displayWeatherData(processedData);
        hideLoading();
        
    } catch (error) {
        console.error('Error fetching weather data:', error);
        showError(error.message);
        hideLoading();
    }
}

// Process weather data from API
function processWeatherData(currentData, forecastData) {
    return {
        city: currentData.name,
        country: currentData.sys.country,
        current: {
            temp: currentData.main.temp,
            feelsLike: currentData.main.feels_like,
            description: currentData.weather[0].description,
            main: currentData.weather[0].main,
            icon: currentData.weather[0].icon,
            humidity: currentData.main.humidity,
            windSpeed: currentData.wind.speed,
            pressure: currentData.main.pressure,
            visibility: currentData.visibility / 1000, // Convert to km
            sunrise: formatTime(currentData.sys.sunrise, currentData.timezone),
            sunset: formatTime(currentData.sys.sunset, currentData.timezone),
            cloudiness: currentData.clouds.all,
            uvIndex: 'N/A' // UV index requires separate API call
        },
        forecast: processForecastData(forecastData)
    };
}

// Process forecast data
function processForecastData(forecastData) {
    const dailyForecasts = [];
    const processedDays = new Set();
    
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dateString = date.toDateString();
        
        // Only take one forecast per day (around noon)
        if (!processedDays.has(dateString) && date.getHours() >= 12) {
            processedDays.add(dateString);
            
            dailyForecasts.push({
                date: formatDate(date),
                day: date.toLocaleDateString('en-US', { weekday: 'short' }),
                maxTemp: item.main.temp_max,
                minTemp: item.main.temp_min,
                description: item.weather[0].description,
                icon: item.weather[0].icon,
                humidity: item.main.humidity,
                windSpeed: item.wind.speed
            });
        }
    });
    
    // Return only 5 days
    return dailyForecasts.slice(0, 5);
}

// Display weather data
function displayWeatherData(data) {
    // Update current weather
    cityName.textContent = data.city;
    country.textContent = data.country;
    currentTemp.textContent = Math.round(data.current.temp);
    feelsLikeTemp.textContent = Math.round(data.current.feelsLike);
    weatherDescription.textContent = data.current.description;
    windSpeed.textContent = `${data.current.windSpeed} ${currentUnit === 'metric' ? 'm/s' : 'mph'}`;
    humidity.textContent = `${data.current.humidity}%`;
    pressure.textContent = `${data.current.pressure} hPa`;
    visibility.textContent = `${data.current.visibility} km`;
    sunriseTime.textContent = data.current.sunrise;
    sunsetTime.textContent = data.current.sunset;
    cloudiness.textContent = `${data.current.cloudiness}%`;
    uvIndex.textContent = data.current.uvIndex;
    
    // Set weather icon
    weatherIcon.src = `https://openweathermap.org/img/wn/${data.current.icon}@2x.png`;
    weatherIcon.alt = data.current.description;
    
    // Update forecast
    updateForecast(data.forecast);
    
    // Update body class for weather-based styling
    updateWeatherBackground(data.current.main);
    
    // Show weather data
    currentWeather.style.display = 'block';
    forecastContainer.style.display = 'grid';
    errorCurrent.style.display = 'none';
    errorForecast.style.display = 'none';
}

// Update forecast data
function updateForecast(forecastData) {
    forecastContainer.innerHTML = '';
    
    forecastData.forEach(day => {
        const forecastElement = document.createElement('div');
        forecastElement.className = 'forecast-day';
        forecastElement.innerHTML = `
            <p class="forecast-date">${day.day}</p>
            <img src="https://openweathermap.org/img/wn/${day.icon}.png" alt="${day.description}" class="forecast-icon">
            <p class="forecast-description">${day.description}</p>
            <div class="forecast-temps">
                <span class="max-temp">${Math.round(day.maxTemp)}°</span>
                <span class="min-temp">${Math.round(day.minTemp)}°</span>
            </div>
            <div class="forecast-details">
                <div>💨 ${day.windSpeed} ${currentUnit === 'metric' ? 'm/s' : 'mph'}</div>
                <div>💧 ${day.humidity}%</div>
            </div>
        `;
        
        forecastContainer.appendChild(forecastElement);
    });
}

// Update weather background based on conditions
function updateWeatherBackground(weatherMain) {
    // Remove existing weather classes
    document.body.classList.remove(
        'clear', 'clouds', 'rain', 'snow', 'thunderstorm', 'drizzle', 'mist', 'fog', 'haze'
    );
    
    // Add new weather class
    if (weatherMain) {
        document.body.classList.add(weatherMain.toLowerCase());
    }
}

// Format time from timestamp
function formatTime(timestamp, timezone) {
    const date = new Date((timestamp + timezone) * 1000);
    return date.toUTCString().split(' ')[4].slice(0, 5);
}

// Format date
function formatDate(date) {
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric'
    });
}

// Update current date
function updateCurrentDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    currentDate.textContent = now.toLocaleDateString('en-US', options);
}

// Show loading state
function showLoading() {
    loadingCurrent.style.display = 'block';
    loadingForecast.style.display = 'block';
    currentWeather.style.display = 'none';
    forecastContainer.style.display = 'none';
    errorCurrent.style.display = 'none';
    errorForecast.style.display = 'none';
}

// Hide loading state
function hideLoading() {
    loadingCurrent.style.display = 'none';
    loadingForecast.style.display = 'none';
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorCurrent.style.display = 'block';
    errorForecast.style.display = 'block';
    currentWeather.style.display = 'none';
    forecastContainer.style.display = 'none';
    loadingCurrent.style.display = 'none';
    loadingForecast.style.display = 'none';
}

// Retry last search
function retryLastSearch() {
    getWeatherData(lastSearchedCity);
}