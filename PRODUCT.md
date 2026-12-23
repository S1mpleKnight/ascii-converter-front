# Product

## Platform

web

## Users

A person at a desktop or laptop who has an image and wants a text version of it. They upload a file, adjust width, height, and background, then copy or download the ASCII result.

Assumption: the first audience is the project owner working locally, plus anyone they later share the page with. This was inferred from the planning interview because the start command arrived before a separate product interview.

## Purpose

Turn a raster image into a monochrome ASCII picture. The page is the first client of the Spring Boot API in the neighboring `ascii-image-converter` repository.

## Current page

- Upload JPEG, PNG, GIF, BMP, TIFF, static WebP, HEIC, AVIF, or SVG.
- Width defaults to 100 characters and can be set from 20 to 400.
- Height is optional. Empty keeps the automatic proportional height. A set height cannot be smaller than that proportional value and cannot exceed 400.
- Background defaults to dark, with light characters. The other choice is a light background.
- Algorithm defaults to brightness. The two choices are brightness and Braille.
- The ramp stays visible for brightness. Braille hides it.
- Submit image conversion as a job, wait until the API finishes, then show the ASCII result.
- Copy the ASCII text, download a `.txt` file, or download an image of the sheet.
- TXT download stays in the browser from the ASCII already on the page.
- Image download uses the finished convert job. The original file is not uploaded again. The page submits an export job, waits until the API finishes, then downloads the image file.
- Default image format matches the uploaded file when that format can be written. The user can pick JPEG, PNG, GIF, BMP, TIFF, or static WebP.
- Interface languages: English and Russian. Default language is English.
- API error titles and details come from the backend. The page translates only its own labels.

## Constraints

- The original image is not stored.
- HEIC and AVIF are accepted when the server decoder is available. SVG is rasterized on the server. HEIC and AVIF are not export formats.
- Local development: frontend on its own Vite port, backend at `http://localhost:8080`.
- Stack: Vite, React, TypeScript, i18next, react-i18next.

## Out of scope for now

Color ASCII, saved history, accounts, HEIC/AVIF export.
