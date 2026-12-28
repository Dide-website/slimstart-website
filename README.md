# SlimStart — startwebsite

Een statische, responsive schoolplanner en leerplek voor SlimStart. Gemaakt met HTML, CSS en JavaScript; er zijn geen externe diensten of buildstappen nodig.

## Lokaal bekijken

Open `index.html` rechtstreeks in een moderne browser. Voor lokaal serveren kan bijvoorbeeld `python -m http.server 8000` vanuit deze map worden gestart; open daarna `http://localhost:8000`.

## Structuur

- `index.html` — semantische pagina-inhoud
- `leren.html` — leerpagina met negen vakken, klasgerichte SlimStart-lessen per vak, met eigen woordjes en oefenvragen
- `styles.css` — ontwerp, responsive layouts en toegankelijkheidsinstellingen
- `main.js` — planner, dagelijkse tip en mobiele navigatie
- `learn.js` — bediening van niveau-, klas-, vak-, methode-, hoofdstuk- en oefenvormkeuze
- `method-library.js` — voorbeeldlijst met schoolmethodes per vak
- `assets/` — plek voor toekomstige lokale media

Alle lesstof is eigen SlimStart-inhoud. De site werkt lokaal in een browser en gebruikt geen betaalde diensten.


