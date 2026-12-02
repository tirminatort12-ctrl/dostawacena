# Image testing rules
- Accepted MIME types: image/jpeg, image/png, image/webp (backend also accepts PDF and HEIC)
- Backend transcodes images to JPEG and resizes to max 2400px before sending to AI
- Don't send blank or solid-colour images (expect status "error" with error "no_items" — that is valid handled behaviour)
- Use /app/tests/fixtures/test_invoice.png as a realistic Polish invoice
