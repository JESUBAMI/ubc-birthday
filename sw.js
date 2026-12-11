// Keeps the dashboard pages on the device so they still open without internet.
// It always tries the internet first, so the secretary never sees an old version when online.
const CACHE = "ubc-dashboard-v2";
const FILES = [
    "secretary-dashboard.html", "dashboard.js", "calendar.js", "api-client.js", "import.js",
    "backend-config.js", "style.css", "image/logo.png", "image/favicon.png"
];

self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE)
            .then(function (cache) { return cache.addAll(FILES); })
            .then(function () { return self.skipWaiting(); })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys()
            .then(function (keys) {
                return Promise.all(keys.filter(function (k) { return k !== CACHE; })
                    .map(function (k) { return caches.delete(k); }));
            })
            .then(function () { return self.clients.claim(); })
    );
});

self.addEventListener("fetch", function (event) {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== "GET" || url.origin !== self.location.origin) return;
    if (!FILES.some(function (f) { return url.pathname === "/" + f; })) return;
    event.respondWith(networkFirst(request));
});

function networkFirst(request) {
    return new Promise(function (resolve) {
        let done = false;
        function finish(response) {
            if (!done) { done = true; resolve(response); }
        }
        function useSaved(fallbackToError) {
            return caches.match(request, { ignoreSearch: true }).then(function (hit) {
                if (hit) finish(hit);
                else if (fallbackToError) finish(Response.error());
            });
        }

        // On a slow or missing connection, use the saved page after 4 seconds.
        const timer = setTimeout(function () { useSaved(false); }, 4000);

        fetch(request).then(function (response) {
            clearTimeout(timer);
            if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
            }
            finish(response);
        }).catch(function () {
            clearTimeout(timer);
            useSaved(true);
        });
    });
}