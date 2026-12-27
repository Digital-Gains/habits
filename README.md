# Koelkast

Samen habits bijhouden: gewicht, stappen en habits per dag, live met je partner. Web-app (ook voor iPhone, via "Zet op beginscherm"); de Android-app laadt deze pagina en voegt herinneringen, een wekker en stappen uit Health Connect toe.

- Gegevens: Firebase Firestore (`couples/{code}`), beveiligd door een geheime koppelcode van 26 tekens.
- `vendor/firebase.js` is een bundel van de Firebase JS SDK (Apache-2.0).
- Demo met voorbeeldgegevens: voeg `?demo` toe aan de URL.
