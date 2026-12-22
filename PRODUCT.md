# Product

## Platform

web

## Users

A person at a desktop or laptop who has an image and wants a text version of it. They upload a file, adjust width, height, and background, then copy or download the ASCII result.

Assumption: the first audience is the project owner working locally, plus anyone they later share the page with. This was inferred from the planning interview because the start command arrived before a separate product interview.

## Purpose

Turn a raster image into a monochrome ASCII picture. The page is the first client of the Spring Boot API in the neighboring `ascii-image-converter` repository.

## First release

- Upload JPEG, PNG, GIF, BMP, TIFF, or static WebP.
- Width defaults to 100 characters and can be set from 20 to 400.
- Height is optional. Empty keeps the automatic proportional height. A set height cannot be smaller than that proportional value and cannot exceed 400.
- Background defaults to dark, with light characters. The other choice is a light background.
- Show the ASCII result, then copy it or download a `.txt` file.
- Interface languages: English and Russian. Default language is English.
- API error titles and details come from the backend. The page translates only its own labels.

## Constraints

- The original image is not stored.
- HEIC, AVIF, and SVG are rejected by the API with a clear error.
- Local development: frontend on its own Vite port, backend at `http://localhost:8080`.
- Stack: Vite, React, TypeScript, i18next, react-i18next.

## Out of scope for the first release

Color ASCII, PNG export, saved history, accounts.
