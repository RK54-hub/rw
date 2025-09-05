// --- Route Search Feature ---
const fromInput = document.getElementById('from-input');
const toInput = document.getElementById('to-input');
const routeBtn = document.getElementById('route-btn');
const routeInfo = document.getElementById('route-info');
const distanceSpan = document.getElementById('distance');
const durationSpan = document.getElementById('duration');
let routeLine = null;
let fromMarker = null;
let toMarker = null;

function geocodeLocation(query) {
	return fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`)
		.then(res => res.json())
		.then(data => {
			if (data && data.length > 0) {
				return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
			} else {
				throw new Error('Location not found: ' + query);
			}
		});
}

routeBtn.addEventListener('click', function() {
	const fromQuery = fromInput.value.trim();
	const toQuery = toInput.value.trim();
	if (!fromQuery || !toQuery) {
		info.textContent = 'Please enter both FROM and TO locations.';
		return;
	}
	info.textContent = 'Finding route...';
	Promise.all([
		geocodeLocation(fromQuery),
		geocodeLocation(toQuery)
	]).then(([fromCoords, toCoords]) => {
		// Remove old markers/route
		if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
		if (fromMarker) { map.removeLayer(fromMarker); fromMarker = null; }
		if (toMarker) { map.removeLayer(toMarker); toMarker = null; }

		fromMarker = L.marker(fromCoords, {title: 'From'}).addTo(map);
		toMarker = L.marker(toCoords, {title: 'To'}).addTo(map);

		// Request route from OSRM
		const url = `https://router.project-osrm.org/route/v1/driving/${fromCoords[1]},${fromCoords[0]};${toCoords[1]},${toCoords[0]}?overview=full&geometries=geojson`;
		fetch(url)
			.then(res => res.json())
			.then(data => {
				if (data.routes && data.routes.length > 0) {
					const route = data.routes[0];
					const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
					routeLine = L.polyline(coords, {color: 'blue', weight: 5, opacity: 0.8}).addTo(map);
					map.fitBounds(routeLine.getBounds(), {padding: [40, 40]});
					// Show distance and duration
					const distKm = (route.distance / 1000).toFixed(2);
					const durationMin = Math.round(route.duration / 60);
					distanceSpan.textContent = `Distance: ${distKm} km`;
					durationSpan.textContent = `Time: ${durationMin} min`;
					routeInfo.style.display = 'flex';
					info.textContent = 'Route found!';
				} else {
					info.textContent = 'No route found.';
					routeInfo.style.display = 'none';
				}
			})
			.catch(() => {
				info.textContent = 'Error fetching route.';
				routeInfo.style.display = 'none';
			});
	}).catch(err => {
		info.textContent = err.message;
		routeInfo.style.display = 'none';
	});
});

		// Initialize map
		var map = L.map('map').setView([20.5937, 78.9629], 5); // Centered on India

		// Add OpenStreetMap tiles
		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			maxZoom: 19,
			attribution: '© OpenStreetMap contributors'
		}).addTo(map);

		// Marker for user location
		var marker = null;
		

		// Info box
		var info = document.getElementById('info');

		// Function to update marker and map
		function updatePosition(lat, lng, accuracy) {
			if (marker) {
				marker.setLatLng([lat, lng]);
			} else {
				marker = L.marker([lat, lng], {title: 'Your Location'}).addTo(map);
			}
			if (accuracyCircle) {
				accuracyCircle.setLatLng([lat, lng]);
				accuracyCircle.setRadius(accuracy);
			} else {
				accuracyCircle = L.circle([lat, lng], {radius: accuracy, color: '#136aec', fillColor: '#136aec', fillOpacity: 0.15}).addTo(map);
			}
			map.setView([lat, lng], 16);
			info.textContent = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}, Accuracy: ${Math.round(accuracy)}m`;
		}


		// Improved Geolocation tracking
		function handlePosition(pos) {
			var lat = pos.coords.latitude;
			var lng = pos.coords.longitude;
			var accuracy = pos.coords.accuracy;
			updatePosition(lat, lng, accuracy);
		}

		function handleError(err) {
			let message = '';
			switch (err.code) {
				case err.PERMISSION_DENIED:
					message = 'Location permission denied. Please allow location access.';
					break;
				case err.POSITION_UNAVAILABLE:
					message = 'Location information is unavailable.';
					break;
				case err.TIMEOUT:
					message = 'Location request timed out. Try again.';
					break;
				default:
					message = 'An unknown error occurred.';
			}
			info.textContent = 'Geolocation error: ' + message;
		}

		if (navigator.geolocation) {
			// Try to get current position first for faster initial fix
			navigator.geolocation.getCurrentPosition(handlePosition, handleError, {
				enableHighAccuracy: true,
				timeout: 15000,
				maximumAge: 0
			});
			// Then watch for updates
			navigator.geolocation.watchPosition(handlePosition, handleError, {
				enableHighAccuracy: true,
				timeout: 15000,
				maximumAge: 0
			});
		} else {
			info.textContent = 'Geolocation is not supported by your browser.';
		}


		

		

		// --- Search and Fix Location Features ---
		let searchMarker = null;
		const searchBtn = document.getElementById('search-btn');
		const locationInput = document.getElementById('location-input');
		const fixLocationBtn = document.getElementById('fix-location-btn');

		// Search location and mark it
		searchBtn.addEventListener('click', function() {
			const query = locationInput.value.trim();
			if (!query) {
				info.textContent = 'Please enter a location to search.';
				return;
			}
			info.textContent = 'Searching for "' + query + '"...';
			fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`)
				.then(res => res.json())
				.then(data => {
					if (data && data.length > 0) {
						const lat = parseFloat(data[0].lat);
						const lon = parseFloat(data[0].lon);
						if (searchMarker) {
							searchMarker.setLatLng([lat, lon]);
						} else {
							searchMarker = L.marker([lat, lon], {title: query, icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png', iconAnchor: [12, 41]})}).addTo(map);
						}
						searchMarker.bindPopup('Searched Location: ' + query).openPopup();
						map.setView([lat, lon], 16);
						info.textContent = `Found: ${query} (Lat: ${lat.toFixed(5)}, Lng: ${lon.toFixed(5)})`;
					} else {
						info.textContent = 'Location not found.';
					}
				})
				.catch(() => {
					info.textContent = 'Error searching for location.';
				});
		});

		// Fix to user's current location
		fixLocationBtn.addEventListener('click', function() {
			if (marker) {
				map.setView(marker.getLatLng(), 16);
				marker.openPopup && marker.openPopup();
				info.textContent = 'Centered on your current location.';
			} else {
				info.textContent = 'Current location not available yet.';
			}
		});

// --- Share My Location Dialog Feature ---
const shareStatusBar = document.getElementById('share-status-bar');
const shareLocationBtn = document.getElementById('share-location-btn');
const shareLocationDialog = document.getElementById('share-location-dialog');
const connectDeviceBtn = document.getElementById('connect-device-btn');
const shareLocationNameInput = document.getElementById('share-location-name');
const closeShareDialogBtn = document.getElementById('close-share-dialog-btn');

if (shareLocationBtn && shareLocationDialog && connectDeviceBtn && closeShareDialogBtn) {
    shareLocationBtn.addEventListener('click', function() {
        shareLocationDialog.style.display = 'flex';
    });

    closeShareDialogBtn.addEventListener('click', function() {
        shareLocationDialog.style.display = 'none';
    });

    connectDeviceBtn.addEventListener('click', function() {
		shareLocationDialog.style.display = 'none';
		const locationName = shareLocationNameInput ? shareLocationNameInput.value.trim() : '';
		if (shareStatusBar) {
			shareStatusBar.style.display = 'block';
			shareStatusBar.textContent = 'Status: Connecting...';
		}
		if (navigator.geolocation) {
			navigator.geolocation.getCurrentPosition(function(pos) {
				const lat = pos.coords.latitude;
				const lng = pos.coords.longitude;
				// Show on map (Leaflet)
				const markerTitle = locationName || 'Shared Location';
				L.marker([lat, lng], {title: markerTitle}).addTo(map)
					.bindPopup(`${markerTitle}<br>Lat: ${lat.toFixed(5)}<br>Lng: ${lng.toFixed(5)}`).openPopup();
				if (typeof info !== 'undefined') {
					info.textContent = `Shared location: ${markerTitle} (Lat ${lat.toFixed(5)}, Lng ${lng.toFixed(5)})`;
				}
				if (shareStatusBar) {
					shareStatusBar.textContent = 'Status: Location shared!';
				}
				// Optionally, send this location to your server here
			}, function(err) {
				if (typeof info !== 'undefined') {
					info.textContent = 'Error getting location: ' + err.message;
				}
				if (shareStatusBar) {
					shareStatusBar.textContent = 'Status: Error sharing location.';
				}
			});
		} else {
			if (typeof info !== 'undefined') {
				info.textContent = 'Geolocation is not supported by your browser.';
			}
			if (shareStatusBar) {
				shareStatusBar.textContent = 'Status: Geolocation not supported.';
			}
		}
    });
}

// --- Server Data Dialog Feature ---
const serverDataBtn = document.getElementById('server-data-btn');
const serverDataDialog = document.getElementById('server-data-dialog');
const serverPasswordInput = document.getElementById('server-password');
const serverDataSubmitBtn = document.getElementById('server-data-submit-btn');
const serverDataCancelBtn = document.getElementById('server-data-cancel-btn');
const serverDataResult = document.getElementById('server-data-result');

if (serverDataBtn && serverDataDialog && serverPasswordInput && serverDataSubmitBtn && serverDataCancelBtn && serverDataResult) {
    serverDataBtn.addEventListener('click', function() {
        serverDataDialog.style.display = 'flex';
        serverPasswordInput.value = '';
        serverDataResult.innerHTML = '';
    });

    serverDataCancelBtn.addEventListener('click', function() {
        serverDataDialog.style.display = 'none';
        serverDataResult.innerHTML = '';
    });

    serverDataSubmitBtn.addEventListener('click', function() {
        const password = serverPasswordInput.value.trim();
        serverDataResult.innerHTML = '<span style="color:#888;">Loading...</span>';
        fetch('http://localhost:3000/view-locations', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ password })
        })
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                serverDataResult.innerHTML = '<span style="color:red;">' + data.error + '</span>';
            } else if (data.locations && data.locations.length > 0) {
                let html = '<table style="width:100%;border-collapse:collapse;">';
                html += '<tr style="background:#f5f5f5;"><th>Name</th><th>Mobile</th><th>Latitude</th><th>Longitude</th><th>Time</th></tr>';
                data.locations.forEach(loc => {
                    html += `<tr><td>${loc.name}</td><td>${loc.mobile}</td><td>${loc.lat}</td><td>${loc.lng}</td><td>${loc.time}</td></tr>`;
                });
                html += '</table>';
                serverDataResult.innerHTML = html;
            } else {
                serverDataResult.innerHTML = '<span style="color:#888;">No location data found.</span>';
            }
        })
        .catch(() => {
            serverDataResult.innerHTML = '<span style="color:red;">Server error.</span>';
        });
    });
}

// --- Live Location Sharing and Tracking ---
let liveShareInterval = null;
let liveFetchInterval = null;
let allUserMarkers = {};

let myMobile = null;
let myName = null;
let myLiveMarker = null;

function startLiveLocationSharing(name, mobile) {
    myMobile = mobile;
    myName = name;
    if (liveShareInterval) clearInterval(liveShareInterval);
    liveShareInterval = setInterval(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(function(pos) {
                const lat = pos.coords.latitude;
                const lng = pos.coords.longitude;
                fetch('http://172.18.176.1:3000/share-location', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ name, mobile, lat, lng })
                });
            });
        }
    }, 5000); // every 5 seconds
}

function stopLiveLocationSharing() {
    if (liveShareInterval) clearInterval(liveShareInterval);
}

function startLiveMapUpdates() {
    if (liveFetchInterval) clearInterval(liveFetchInterval);
    liveFetchInterval = setInterval(() => {
        fetch('http://172.18.176.1:3000/view-locations', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ password: 'local' })
        })
        .then(res => res.json())
        .then(data => {
            if (data.locations) {
                // Remove old markers
                for (let key in allUserMarkers) {
                    map.removeLayer(allUserMarkers[key]);
                }
                allUserMarkers = {};
                // Add new markers
                data.locations.forEach(loc => {
                    let markerLabel = loc.name;
                    let marker;
                    if (myMobile && loc.mobile === myMobile) {
                        markerLabel = 'You';
                        marker = L.marker([loc.lat, loc.lng], {title: markerLabel, icon: L.icon({iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-red.png', iconAnchor: [12, 41]})});
                        marker.bindPopup(`<b>You</b><br>Lat: ${loc.lat}<br>Lng: ${loc.lng}<br>Time: ${loc.time}`);
                        myLiveMarker = marker;
                    } else {
                        marker = L.marker([loc.lat, loc.lng], {title: markerLabel});
                        marker.bindPopup(`<b>${loc.name}</b><br>Lat: ${loc.lat}<br>Lng: ${loc.lng}<br>Time: ${loc.time}`);
                    }
                    marker.addTo(map);
                    allUserMarkers[loc.mobile] = marker;
                });
            }
        });
    }, 5000); // every 5 seconds
}

function stopLiveMapUpdates() {
    if (liveFetchInterval) clearInterval(liveFetchInterval);
    for (let key in allUserMarkers) {
        map.removeLayer(allUserMarkers[key]);
    }
    allUserMarkers = {};
}

// Example: Call startLiveLocationSharing(name, mobile) when user clicks 'Connect'
// and call startLiveMapUpdates() when the map should show all users.
