# Quick Add Event

A single-page app that turns a plain-language event description (English or Spanish) into a Google Calendar "add event" link.

Type something like:

```
CONSULTA 28/04/26 - 19:15hs. en Clinica Setiembre
Dentist appointment at 3pm on the 18th
reunion mañana a las 15hs en la oficina
```

It parses a title, date, time, and location, shows an editable preview, and generates a `calendar.google.com/calendar/render` link that opens Google Calendar with the fields pre-filled.

## Stack

React + Vite. No backend — parsing happens entirely client-side in [`src/lib/eventParser.js`](src/lib/eventParser.js).

## Development

```
npm install
npm run dev
```

## Build

```
npm run build
```
