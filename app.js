document.addEventListener('DOMContentLoaded', () => {
    const map = L.map('map').setView([36.87, 6.91], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

    let routeControl = L.Routing.control({ waypoints: [], addWaypoints: false }).addTo(map);
    const WEATHER_API = "8112c5ab6818ed985a6670473d2620c9";

    // --- إضافة السهم المتحرك (بشكل آمن) ---
    const arrowIcon = L.divIcon({
        html: '<div style="color: blue; font-size: 24px; transform: rotate(0deg);" id="user-arrow">➤</div>',
        className: 'custom-arrow'
    });
    let userMarker = L.marker([0, 0], { icon: arrowIcon }).addTo(map);

    document.getElementById('searchBtn').addEventListener('click', async () => {
        const q = document.getElementById('beachInput').value;
        const coordsElement = document.getElementById('coords');
        const tempElement = document.getElementById('temp');
        const crowdElement = document.getElementById('crowd');

        if (!q) return;
        if (coordsElement) coordsElement.innerText = "جاري البحث...";

        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}, Algeria`, {
                headers: { 'User-Agent': 'NailFourSeaApp' }
            });
            const data = await res.json();

            if (data.length > 0) {
                const { lat, lon } = data[0];
                const tempRes = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${WEATHER_API}`);
                const weather = await tempRes.json();
                
                if (tempElement) tempElement.innerText = Math.round(weather.main.temp) + "°C";
                if (crowdElement) crowdElement.innerText = weather.main.temp > 25 ? "هادئ 🟢" : "مضطرب 🟡";

                navigator.geolocation.getCurrentPosition((pos) => {
                    routeControl.setWaypoints([
                        L.latLng(pos.coords.latitude, pos.coords.longitude), 
                        L.latLng(lat, lon)
                    ]);
                    if (coordsElement) coordsElement.innerText = "تم تحديد الموقع";
                });
            } else {
                alert("لم نجد هذا الشاطئ.");
            }
        } catch (e) {
            alert("خطأ في الاتصال.");
        }
    });

    // --- تتبع الموقع وتحديث السهم ---
    navigator.geolocation.watchPosition((pos) => {
        const { latitude, longitude, heading } = pos.coords;
        userMarker.setLatLng([latitude, longitude]);
        const arrowDiv = document.getElementById('user-arrow');
        if (arrowDiv && heading) {
            arrowDiv.style.transform = `rotate(${heading}deg)`;
        }
    });

    // التعريب الآمن
    const observer = new MutationObserver(() => {
        const dict = {
            "Head northeast": "اتجه شمال شرق", "Make a sharp left": "انعطف يساراً",
            "Enter the traffic circle": "ادخل الدوار", "take the 1st exit": "خذ المخرج الأول",
            "take the 2nd exit": "خذ المخرج الثاني", "Exit the traffic circle": "اخرج من الدوار",
            "Take the ramp on the right": "خذ المنحدر يميناً", "Merge left onto": "ادمج يساراً نحو"
        };
        document.querySelectorAll('.leaflet-routing-alt span').forEach(span => {
            for (let key in dict) {
                if (span.innerText.includes(key)) span.innerText = span.innerText.replace(key, dict[key]);
            }
        });
    });
    observer.observe(document.body, { childList: true, subtree: true });
});