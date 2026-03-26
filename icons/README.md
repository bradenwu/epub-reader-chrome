# Icons

This directory should contain the extension icons:
- icon16.png (16x16)
- icon48.png (48x48)
- icon128.png (128x128)

## Quick Icon Creation

Option 1: Use any PNG image and resize:
```bash
# On macOS/Linux with ImageMagick
convert your-image.png -resize 16x16 icon16.png
convert your-image.png -resize 48x48 icon48.png
convert your-image.png -resize 128x128 icon128.png
```

Option 2: Use online icon generator:
- https://favicon.io/emoji-favicons/
- Search for "book" emoji and download

Option 3: Create simple colored squares (temporary):
```bash
# Create simple colored icons
convert -size 16x16 xc:#667eea icon16.png
convert -size 48x48 xc:#667eea icon48.png
convert -size 128x128 xc:#667eea icon128.png
```
